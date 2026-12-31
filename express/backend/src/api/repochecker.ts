import { CheckRequest, CheckResult, handler } from "@iobroker/repochecker";
import { randomUUID } from "crypto";
import { Request, Router } from "express";
import Cookies from "universal-cookie";
import cookiesMiddleware from "universal-cookie-express";
import { COOKIE_NAME_PORTAL_TOKEN } from "../auth";
import { CheckJobCreated, CheckJobState } from "../global/repochecker";
import { getGitHubLogin } from "./user";

const router = Router();

// Each check performs many HTTP requests, so only a few may run at once;
// additional checks wait in a bounded queue until a slot becomes free.
// TODO: Raise to 3 once repochecker isolates credentials per check. It
// currently keeps a module-level Axios instance (used by downloadURL and
// getFilesList) and log redaction state, so parallel checks could use or log
// another user's GitHub token.
// See https://github.com/ioBroker/ioBroker.repochecker/issues/1193
export const MAX_PARALLEL_CHECKS = 1;
export const MAX_QUEUED_CHECKS = 10;
let runningChecks = 0;
const waitingChecks: (() => void)[] = [];

// Finished jobs are kept for a while, so a lost poll response can be repeated.
export const FINISHED_JOB_TTL_MS = 10 * 60 * 1000;

interface CheckJob {
	id: string;
	ghToken: string;
	url: string;
	branch?: string;
	state: CheckJobState;
}

// Jobs are only kept in memory, so they are lost when the server restarts.
const jobs = new Map<string, CheckJob>();

// Only one check per user (GitHub token) may be running or queued at a time.
const activeTokens = new Map<string, CheckJob>();

function isQueueFull() {
	return (
		runningChecks >= MAX_PARALLEL_CHECKS &&
		waitingChecks.length >= MAX_QUEUED_CHECKS
	);
}

async function withCheckSlot<T>(
	fn: () => Promise<T>,
	onAdmitted: () => void,
): Promise<T> {
	let waitForSlot: Promise<void> | undefined;
	if (runningChecks >= MAX_PARALLEL_CHECKS) {
		waitForSlot = new Promise<void>((resolve) => waitingChecks.push(resolve));
	} else {
		runningChecks++;
	}
	onAdmitted();
	if (waitForSlot) {
		await waitForSlot;
	}
	try {
		return await fn();
	} finally {
		const next = waitingChecks.shift();
		if (next) {
			// hand the slot over directly to the next waiting check
			next();
		} else {
			runningChecks--;
		}
	}
}

let lastCheckId = 0;

function seconds(fromMs: number, toMs = Date.now()) {
	return `${((toMs - fromMs) / 1000).toFixed(1)}s`;
}

function count(items: unknown, word: string) {
	const n = Array.isArray(items) ? items.length : "?";
	return `${n} ${word}${n === 1 ? "" : "s"}`;
}

// Only used for logging, so a failed lookup must not fail the check.
async function getLoginForLog(req: Request) {
	try {
		return (await getGitHubLogin(req)) || "unknown";
	} catch {
		return "unknown";
	}
}

function describeResult(result: CheckResult) {
	try {
		const body = JSON.parse(result.body);
		return `status ${result.statusCode} (${count(body.errors, "error")}, ${count(body.warnings, "warning")})`;
	} catch {
		return `status ${result.statusCode}`;
	}
}

function runRepochecker(request: CheckRequest): Promise<CheckResult> {
	return new Promise((resolve, reject) => {
		handler(request, null, (error, result) => {
			if (error || !result) {
				reject(error || new Error("Repochecker returned no result"));
			} else {
				resolve(result);
			}
		});
	});
}

// Runs in the background, so all errors are handled here and it never rejects.
async function runCheckJob(job: CheckJob, req: Request) {
	const { ghToken, url, branch } = job;
	const checkId = ++lastCheckId;
	const requestedAt = Date.now();

	// The GitHub login is only needed for the log, so it is resolved in parallel
	// to the check. Log lines are chained on it, which keeps them in order; all
	// times are taken when the event happens, not when the line is written.
	const what = getLoginForLog(req).then(
		(login) =>
			`#${checkId} by ${login} for ${JSON.stringify(url)}${branch ? ` (branch ${JSON.stringify(branch)})` : ""}`,
	);
	const log = (write: (what: string) => void) => void what.then(write);

	let startedAt = requestedAt;
	try {
		const result = await withCheckSlot(
			() => {
				job.state = { status: "running" };
				startedAt = Date.now();
				const queued = seconds(requestedAt, startedAt);
				log((what) =>
					console.log(
						`Repochecker ${what} started after ${queued} in queue`,
					),
				);
				return runRepochecker({
					queryStringParameters: {
						url,
						branch,
						githubToken: ghToken,
					},
				});
			},
			() => {
				const queueState = `running: ${runningChecks}, queued: ${waitingChecks.length}`;
				log((what) => console.log(`Repochecker ${what} requested (${queueState})`));
			},
		);
		const finishedAt = Date.now();
		log((what) =>
			console.log(
				`Repochecker ${what} finished with ${describeResult(result)}, time needed ${seconds(requestedAt, finishedAt)} (queued ${seconds(requestedAt, startedAt)}, checking ${seconds(startedAt, finishedAt)})`,
			),
		);
		job.state = {
			status: "done",
			statusCode: result.statusCode,
			result: result.body,
		};
	} catch {
		const failedAfter = seconds(requestedAt);
		log((what) =>
			console.error(
				`Repochecker ${what} failed, time needed ${failedAfter}`,
			),
		);
		job.state = {
			status: "done",
			statusCode: 500,
			result: "Repochecker request failed",
		};
	} finally {
		activeTokens.delete(ghToken);
		setTimeout(() => jobs.delete(job.id), FINISHED_JOB_TTL_MS).unref();
	}
}

// A check may take longer than proxies keep a connection open (e.g. 120s at
// Cloudflare), so this only starts it; the result is polled with the job ID.
router.post("/api/repochecker/", cookiesMiddleware(), function (req, res) {
	res.set("Cache-Control", "no-store");
	const cookies = (req as any)["universalCookies"] as Cookies;
	const ghToken: string | undefined = cookies.get(COOKIE_NAME_PORTAL_TOKEN);
	if (!ghToken) {
		res.status(401).send("Not logged in");
		return;
	}
	const url = req.query.url as string;
	const branch = req.query.branch as string | undefined;
	const activeJob = activeTokens.get(ghToken);
	if (activeJob) {
		if (activeJob.url === url && activeJob.branch === branch) {
			// e.g. after a page reload: pick up the check that is already running
			const created: CheckJobCreated = { jobId: activeJob.id };
			res.status(202).json(created);
			return;
		}
		res.status(429).send(
			"A repository check is already running for your account; please try again later",
		);
		return;
	}
	if (isQueueFull()) {
		res.status(429).send(
			"Too many repository checks are waiting; please try again later",
		);
		return;
	}

	// runCheckJob() runs synchronously up to its first await, so the capacity
	// checks above and the queue admission in withCheckSlot() stay atomic.
	const job: CheckJob = {
		id: randomUUID(),
		ghToken,
		url,
		branch,
		state: { status: "queued" },
	};
	jobs.set(job.id, job);
	activeTokens.set(ghToken, job);
	void runCheckJob(job, req);

	const created: CheckJobCreated = { jobId: job.id };
	res.status(202).json(created);
});

router.get("/api/repochecker/:jobId", cookiesMiddleware(), function (req, res) {
	res.set("Cache-Control", "no-store");
	const cookies = (req as any)["universalCookies"] as Cookies;
	const ghToken: string | undefined = cookies.get(COOKIE_NAME_PORTAL_TOKEN);
	if (!ghToken) {
		res.status(401).send("Not logged in");
		return;
	}
	const job = jobs.get(req.params.jobId as string);
	if (!job || job.ghToken !== ghToken) {
		// don't reveal whether the job exists for another user
		res.status(404).send("Repository check not found");
		return;
	}
	res.status(job.state.status === "done" ? 200 : 202).json(job.state);
});

export default router;
