const assert = require("node:assert/strict");
const { test } = require("node:test");
const repochecker = require("@iobroker/repochecker");
const { COOKIE_NAME_PORTAL_TOKEN } = require("../src/auth");
const user = require("../src/api/user");
const {
	default: router,
	FINISHED_JOB_TTL_MS,
	MAX_PARALLEL_CHECKS,
	MAX_QUEUED_CHECKS,
} = require("../src/api/repochecker");

function routeHandler(method) {
	const { route } = router.stack.find((layer) => layer.route.methods[method]);
	return route.stack[route.stack.length - 1].handle;
}
const startRoute = routeHandler("post");
const pollRoute = routeHandler("get");

const url = "https://github.com/example/ioBroker.test";

// Lookups for tokens starting with "slow-" wait until this is resolved.
let slowLogins = Promise.resolve();

// avoid GitHub requests when resolving the user name for the log
user.getGitHubLogin = async (req) => {
	const token = req.universalCookies.get(COOKIE_NAME_PORTAL_TOKEN);
	if (token.startsWith("slow-")) {
		await slowLogins;
	}
	if (token === "unknown-user-token") {
		throw new Error("lookup failed");
	}
	return `login-of-${token}`;
};

function request(token, { query = {}, params = {} }) {
	return {
		query,
		params,
		universalCookies: {
			get: (name) =>
				name === COOKIE_NAME_PORTAL_TOKEN ? token : undefined,
		},
	};
}

function response() {
	return {
		headers: {},
		set(name, value) {
			this.headers[name] = value;
			return this;
		},
		status(code) {
			this.statusCode = code;
			return this;
		},
		send(body) {
			this.body = body;
			return this;
		},
		json(body) {
			return this.send(body);
		},
	};
}

// Both routes answer synchronously, whatever the state of the check is.
function start(token, query = { url }) {
	const res = response();
	startRoute(request(token, { query }), res);
	assert.equal(res.headers["Cache-Control"], "no-store");
	return res;
}

function poll(token, jobId) {
	const res = response();
	pollRoute(request(token, { params: { jobId } }), res);
	assert.equal(res.headers["Cache-Control"], "no-store");
	return res;
}

function startAccepted(token, query) {
	const res = start(token, query);
	assert.equal(res.statusCode, 202);
	assert.deepEqual(Object.keys(res.body), ["jobId"]);
	return res.body.jobId;
}

function assertPending(token, jobId, status) {
	const res = poll(token, jobId);
	assert.equal(res.statusCode, 202);
	assert.deepEqual(res.body, { status });
}

function assertDone(token, jobId, statusCode, result) {
	const res = poll(token, jobId);
	assert.equal(res.statusCode, 200);
	assert.deepEqual(res.body, { status: "done", statusCode, result });
}

const tick = () => new Promise((resolve) => setImmediate(resolve));

// Collects the started checks, so the tests decide when they are finished.
function mockPendingChecks(t) {
	const pending = [];
	t.mock.method(repochecker, "handler", (request, ctx, callback) => {
		pending.push({ request, callback });
	});
	return pending;
}

// Completes pending checks one by one until none are left.
async function drain(pending) {
	while (pending.length) {
		const { request, callback } = pending.shift();
		callback(null, {
			statusCode: 200,
			body: request.queryStringParameters.githubToken,
		});
		await tick();
	}
}

test("passes the cookie token to repochecker without changing the environment", async (t) => {
	const environment = { ...process.env };
	let parameters;
	t.mock.method(repochecker, "handler", (request, ctx, callback) => {
		parameters = request.queryStringParameters;
		assert.equal(ctx, null);
		callback(null, { statusCode: 201, body: "checked" });
	});

	const jobId = startAccepted("test-token", { url, branch: "main" });
	await tick();
	assert.deepEqual(parameters, {
		url,
		branch: "main",
		githubToken: "test-token",
	});
	assertDone("test-token", jobId, 201, "checked");
	assert.deepEqual({ ...process.env }, environment);
});

test("rejects requests without a login cookie", async (t) => {
	const pending = mockPendingChecks(t);
	for (const token of [undefined, ""]) {
		assert.equal(start(token).statusCode, 401);
	}
	assert.equal(pending.length, 0);

	const jobId = startAccepted("test-token");
	for (const token of [undefined, ""]) {
		assert.equal(poll(token, jobId).statusCode, 401);
	}
	await drain(pending);
});

test("reports a check as queued, running and done", async (t) => {
	const pending = mockPendingChecks(t);
	const running = Array.from({ length: MAX_PARALLEL_CHECKS }, (_, i) =>
		startAccepted(`token-${i}`),
	);
	const queued = startAccepted("queued-token");
	assert.notEqual(queued, running[0]);
	assertPending("token-0", running[0], "running");
	assertPending("queued-token", queued, "queued");

	pending.shift().callback(null, { statusCode: 200, body: "first" });
	await tick();
	assertDone("token-0", running[0], 200, "first");
	assertPending("queued-token", queued, "running");

	await drain(pending);
	// the result can be read again, e.g. if a response was lost
	assertDone("queued-token", queued, 200, "queued-token");
	assertDone("queued-token", queued, 200, "queued-token");
	assertDone("token-0", running[0], 200, "first");
});

test("does not confuse status 202 of the repochecker with a pending check", async (t) => {
	t.mock.method(repochecker, "handler", (request, ctx, callback) => {
		callback(null, { statusCode: 202, body: "checked" });
	});
	const jobId = startAccepted("test-token");
	await tick();
	assertDone("test-token", jobId, 202, "checked");
});

test("removes finished checks after a while", async (t) => {
	t.mock.timers.enable({ apis: ["setTimeout"] });
	const pending = mockPendingChecks(t);
	const jobId = startAccepted("test-token");
	// only the time since the end of the check counts
	t.mock.timers.tick(FINISHED_JOB_TTL_MS * 2);
	assertPending("test-token", jobId, "running");
	await drain(pending);

	t.mock.timers.tick(FINISHED_JOB_TTL_MS - 1);
	assertDone("test-token", jobId, 200, "test-token");
	t.mock.timers.tick(1);
	assert.equal(poll("test-token", jobId).statusCode, 404);
});

test("answers the same for unknown checks and checks of other users", async (t) => {
	const pending = mockPendingChecks(t);
	const jobId = startAccepted("test-token");
	const assertNotFound = (token, id) => {
		const res = poll(token, id);
		assert.equal(res.statusCode, 404);
		assert.equal(res.body, "Repository check not found");
	};
	assertNotFound("test-token", "unknown-id");
	assertNotFound("other-token", jobId);

	await drain(pending);
	assertNotFound("other-token", jobId);
	assertDone("test-token", jobId, 200, "test-token");
});

test("allows only one check per user at a time", async (t) => {
	const pending = mockPendingChecks(t);
	const first = startAccepted("user-token");

	const otherUrl = "https://github.com/example/ioBroker.other";
	assert.equal(start("user-token", { url: otherUrl }).statusCode, 429);
	assert.equal(start("user-token", { url, branch: "dev" }).statusCode, 429);
	assert.equal(pending.length, 1);

	const other = startAccepted("other-token");
	await drain(pending);
	assertDone("user-token", first, 200, "user-token");
	assertDone("other-token", other, 200, "other-token");

	const retry = startAccepted("user-token", { url: otherUrl });
	await drain(pending);
	assertDone("user-token", retry, 200, "user-token");
});

test("returns the active check for the same repository and branch", async (t) => {
	const pending = mockPendingChecks(t);
	const query = { url, branch: "dev" };
	const jobId = startAccepted("user-token", query);
	assert.equal(startAccepted("user-token", { ...query }), jobId);
	assert.equal(pending.length, 1);

	// another user gets an own check, also while it is still in the queue
	const other = startAccepted("other-token", query);
	assert.notEqual(other, jobId);
	assert.equal(startAccepted("other-token", query), other);

	await drain(pending);
	// a finished check is not reused
	assert.notEqual(startAccepted("user-token", query), jobId);
	await drain(pending);
});

test("queues checks beyond the parallel limit", async (t) => {
	const pending = mockPendingChecks(t);
	const tokens = Array.from(
		{ length: MAX_PARALLEL_CHECKS + 2 },
		(_, i) => `token-${i}`,
	);
	const jobIds = tokens.map((token) => startAccepted(token));
	await tick();
	assert.equal(pending.length, MAX_PARALLEL_CHECKS);

	const order = [];
	while (pending.length) {
		assert.ok(pending.length <= MAX_PARALLEL_CHECKS);
		const { request, callback } = pending.shift();
		const { githubToken } = request.queryStringParameters;
		order.push(githubToken);
		callback(null, { statusCode: 200, body: githubToken });
		await tick();
	}
	assert.deepEqual(order, tokens);
	tokens.forEach((token, i) => assertDone(token, jobIds[i], 200, token));
});

test("rejects checks when the queue is full", async (t) => {
	const pending = mockPendingChecks(t);
	// fill all running slots and the queue, each from a different user
	const jobIds = Array.from(
		{ length: MAX_PARALLEL_CHECKS + MAX_QUEUED_CHECKS },
		(_, i) => startAccepted(`token-${i}`),
	);
	assert.equal(pending.length, MAX_PARALLEL_CHECKS);

	assert.equal(start("one-too-many").statusCode, 429);
	// a check that is already in the queue can still be picked up
	const last = jobIds.length - 1;
	assert.equal(startAccepted(`token-${last}`), jobIds[last]);

	await drain(pending);
	jobIds.forEach((jobId, i) =>
		assertDone(`token-${i}`, jobId, 200, `token-${i}`),
	);
});

function logLines(mock) {
	return mock.mock.calls.map((call) => call.arguments.join(" "));
}

test("logs start and end of a check with user, repository and time needed", async (t) => {
	const log = t.mock.method(console, "log", () => {});
	t.mock.method(repochecker, "handler", (request, ctx, callback) => {
		callback(null, {
			statusCode: 200,
			body: JSON.stringify({ errors: [1, 2], warnings: [1] }),
		});
	});
	startAccepted("test-token", { url, branch: "dev" });
	await tick();

	const lines = logLines(log);
	assert.equal(lines.length, 3);
	assert.match(
		lines[0],
		/#\d+ by login-of-test-token for "https:\/\/github.com\/example\/ioBroker.test" \(branch "dev"\) requested/,
	);
	assert.match(lines[1], /started after \d+\.\ds in queue/);
	assert.match(
		lines[2],
		/finished with status 200 \(2 errors, 1 warning\), time needed \d+\.\ds \(queued \d+\.\ds, checking \d+\.\ds\)/,
	);
});

test("a failed login lookup does not fail the check", async (t) => {
	const log = t.mock.method(console, "log", () => {});
	const pending = mockPendingChecks(t);
	const jobId = startAccepted("unknown-user-token");
	await drain(pending);
	assertDone("unknown-user-token", jobId, 200, "unknown-user-token");
	assert.match(logLines(log)[0], /#\d+ by unknown for .* requested/);
});

test("slow login lookups do not let requests bypass the queue limit", async (t) => {
	const log = t.mock.method(console, "log", () => {});
	const pending = mockPendingChecks(t);
	let releaseLogins;
	slowLogins = new Promise((resolve) => (releaseLogins = resolve));

	const total = MAX_PARALLEL_CHECKS + MAX_QUEUED_CHECKS;
	const jobIds = Array.from({ length: total }, (_, i) =>
		startAccepted(`slow-${i}`),
	);
	// the last request is rejected right away, while all lookups are pending
	assert.equal(start(`slow-${total}`).statusCode, 429);

	releaseLogins();
	await tick();
	assert.equal(pending.length, MAX_PARALLEL_CHECKS);
	const requested = logLines(log).filter((line) => line.includes(" requested "));
	assert.equal(requested.length, total);
	for (let i = 0; i < total; i++) {
		assert.ok(
			requested[i].includes(
				`by login-of-slow-${i} for "${url}" requested (running: ${Math.min(i + 1, MAX_PARALLEL_CHECKS)}, queued: ${Math.max(0, i + 1 - MAX_PARALLEL_CHECKS)})`,
			),
		);
	}
	await drain(pending);
	jobIds.forEach((jobId, i) =>
		assertDone(`slow-${i}`, jobId, 200, `slow-${i}`),
	);
});

test("does not expose errors or tokens in responses or logs", async (t) => {
	t.mock.method(console, "log", () => {});
	const log = t.mock.method(console, "error", () => {});
	const error = new Error("test-token");
	const handler = t.mock.method(repochecker, "handler");
	// the same user can start the next check, so a failure releases the token
	for (const implementation of [
		(request, ctx, callback) => callback(error),
		(request, ctx, callback) => callback(null),
		() => {
			throw error;
		},
	]) {
		handler.mock.mockImplementation(implementation);
		const jobId = startAccepted("test-token");
		await tick();
		assertDone("test-token", jobId, 500, "Repochecker request failed");
	}
	assert.equal(handler.mock.callCount(), 3);
	assert.equal(log.mock.calls.length, 3);
	for (const line of logLines(log)) {
		assert.match(
			line,
			/^Repochecker #\d+ by login-of-test-token for .* failed, time needed \d+\.\ds$/,
		);
	}
});
