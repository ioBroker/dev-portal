import axios from "axios";
import {
	AdapterStats,
	AdapterVersions,
} from "../../../backend/src/global/adapter-stats";
import {
	AdapterInfo,
	AdapterRatings,
	AllRatings,
	LatestAdapters,
	StableAdapters,
} from "../../../backend/src/global/iobroker";
import {
	CheckJobCreated,
	CheckJobState,
} from "../../../backend/src/global/repochecker";
import {
	ProjectInfo,
	ProjectStatistics,
} from "../../../backend/src/global/sentry";
import { User as RestUser } from "../../../backend/src/global/user";
import {
	FullRepository,
	GitHubComm,
	MinimalRepository,
	Repository,
} from "./gitHub";
import { AsyncCache, getApiUrl } from "./utils";

const uc = encodeURIComponent;

export type TranslatedText = Record<string, string>;

export const getLatest = AsyncCache.of(async () => {
	const result = await axios.get<LatestAdapters>(
		"https://iobroker.live/repo/sources-dist-latest.json",
	);
	return result.data;
});

export const getStable = AsyncCache.of(async () => {
	const result = await axios.get<StableAdapters>(
		"https://iobroker.live/repo/sources-dist.json",
	);
	return result.data;
});

export const getAllRatings = AsyncCache.of(async () => {
	try {
		const result = await axios.get<AllRatings>(
			"https://rating.iobroker.net/rating?uuid=iobroker.dev",
		);
		return result.data;
	} catch (error) {
		console.error(error);
		return {};
	}
});

export async function getAdapterRatings(name: string): Promise<AdapterRatings> {
	try {
		const result = await axios.get<AdapterRatings>(
			`https://rating.iobroker.net/adapter/${uc(name)}?uuid=iobroker.dev`,
		);
		return result.data;
	} catch (error) {
		console.error(error);
		return {
			rating: {},
			comments: [],
		};
	}
}

export async function getMyAdapterRepos(
	ghToken: string,
): Promise<MinimalRepository[]> {
	const gitHub = GitHubComm.forToken(ghToken);
	const [repos, latest] = await Promise.all([
		gitHub.getUserRepos(),
		getLatest(),
	]);
	return repos.filter((repo) => {
		if (
			!repo.name.startsWith("ioBroker.") ||
			repo.archived ||
			repo.private
		) {
			return false;
		}

		const parts = repo.name.split(".");
		if (parts.length !== 2) {
			return false;
		}
		const adapterName = parts[1];
		const info = latest[adapterName];
		if (repo.fork) {
			if (!info?.meta?.includes(`/${repo.full_name}/`)) {
				// we are not the true source of this adapter
				return false;
			}
		}

		return true;
	});
}

export async function getWatchedAdapterRepos(
	ghToken: string,
): Promise<FullRepository[]> {
	try {
		const { data: user } = await axios.get<RestUser>(getApiUrl("user"));
		const gitHub = GitHubComm.forToken(ghToken);
		return await Promise.all(
			user.watches
				.map((r) => r.split("/", 2))
				.map(([owner, repo]) => gitHub.getRepo(owner, repo).getRepo()),
		);
	} catch (e) {
		console.error(e);
		return [];
	}
}

export async function getOpenRepositoriesPRs(
	ghToken: string,
): Promise<Record<string, Record<string, string>>> {
	const gitHub = GitHubComm.forToken(ghToken);
	const repo = gitHub.getRepo("ioBroker", "ioBroker.repositories");
	const prs = await repo.getPullRequests("open");
	const result: Record<string, Record<string, string>> = {};
	for (const pr of prs) {
		const latestMatch = pr.title.match(/Add (\S+) to latest/);
		if (latestMatch) {
			const adapterName = latestMatch[1];
			if (!result[adapterName]) {
				result[adapterName] = {};
			}
			result[adapterName].latest = pr.html_url;
			continue;
		}
		const stableMatch = pr.title.match(/Update (\S+) to ([\d.]+)/);
		if (stableMatch) {
			const adapterName = stableMatch[1];
			const version = stableMatch[2];
			if (!result[adapterName]) {
				result[adapterName] = {};
			}
			result[adapterName][version] = pr.html_url;
			continue;
		}
	}
	return result;
}

export function getAdapterFromRepoName(repoName: string) {
	return repoName.replace(/^ioBroker\./, "");
}

const adapterInfos = new Map<string, Promise<AdapterInfo | undefined>>();
export async function getAdapterInfo(
	repo: Repository,
	gitHub: GitHubComm,
): Promise<AdapterInfo | undefined> {
	if (!adapterInfos.has(repo.name)) {
		const getInfo = async () => {
			const latest = await getLatest();
			const info = latest[getAdapterFromRepoName(repo.name)];
			if (info) {
				return info;
			}
			try {
				// look first: a repository without io-package.json is no adapter, and fetching it would only give a 404
				const files = await gitHub.getRepo(repo).getRootFileNames();
				if (!files.includes("io-package.json")) {
					return undefined;
				}
				const defaultBranch = repo.default_branch || "master";
				const ioPackage = await axios.get<any>(
					`https://raw.githubusercontent.com/` +
						`${encodeURI(repo.full_name)}/` +
						`${uc(defaultBranch)}/io-package.json`,
				);
				return ioPackage.data.common;
			} catch (error) {
				console.error(error);
			}
		};
		adapterInfos.set(repo.name, getInfo());
	}

	return adapterInfos.get(repo.name);
}

export const getWeblateAdapterComponents = AsyncCache.of(async () => {
	const components: any[] = [];
	let url = "weblate/projects/adapters/components/";
	do {
		const result = await axios.get<any>(getApiUrl(url));
		components.push(...result.data.results);
		url = result.data.next?.replace("/api/", "");
	} while (url);

	return components;
});

export async function getCurrentVersions(adapterName: string) {
	const result = await axios.get<AdapterVersions>(
		getApiUrl(`adapter/${uc(adapterName)}/stats/now`),
	);
	return result.data;
}

export async function getStatisticsHistory(
	adapterName: string,
	start?: Date,
	end?: Date,
) {
	const url = new URL(
		getApiUrl(`adapter/${uc(adapterName)}/stats/history`),
		document.location.origin,
	);
	if (start) {
		url.searchParams.set("start", start.toISOString());
	}

	if (end) {
		url.searchParams.set("end", end.toISOString());
	}

	const result = await axios.get<AdapterStats>(url.toString());
	return result.data;
}

/**
 * The adapters that ioBroker.discovery finds, from the file list of its npm package:
 * one request for all adapters instead of one (mostly failing with 404) per adapter.
 */
const getDiscoveryAdapters = AsyncCache.of(async () => {
	const api = "https://data.jsdelivr.com/v1/packages/npm/iobroker.discovery";
	try {
		// the file list is only available for an exact version
		const { data: resolved } = await axios.get<{ version: string }>(
			`${api}/resolved?specifier=latest`,
		);
		const { data } = await axios.get<{ files: { name: string }[] }>(
			`${api}@${uc(resolved.version)}?structure=flat`,
		);
		const names = new Set<string>();
		for (const { name } of data.files) {
			const match = name.match(/^\/build\/lib\/adapters\/([^/]+)\.js$/);
			if (match) {
				names.add(match[1]);
			}
		}
		return names;
	} catch (error) {
		console.error(error);
		return new Set<string>();
	}
});

export async function hasDiscoverySupport(
	adapterName: string,
): Promise<boolean> {
	return (await getDiscoveryAdapters()).has(adapterName);
}

/**
 * The badges of an adapter. The stable badge only for adapters in the ioBroker repository:
 * for any other one iobroker.live answers with 404.
 */
export function getAdapterBadges(
	adapterName: string,
	inRepository: boolean,
): Record<string, string> {
	const badges: Record<string, string> = {
		"npm version": `https://img.shields.io/npm/v/iobroker.${uc(adapterName)}.svg`,
	};
	if (inRepository) {
		badges["Stable version"] =
			`https://iobroker.live/badges/${uc(adapterName)}-stable.svg`;
	}
	return badges;
}

export const getSentryProjectInfos = AsyncCache.of(async () => {
	try {
		const result = await axios.get<ProjectInfo[]>(
			getApiUrl("sentry/projects/"),
		);
		return result.data;
	} catch (error) {
		console.error(error);
		return [];
	}
});

export async function getSentryStats(ids: string[], statsPeriod?: string) {
	const period = uc(statsPeriod || "24h");
	const query = ids.map((id) => `id:${id}`).join(" ");
	const result = await axios.get<ProjectStatistics[]>(
		getApiUrl(`sentry/stats/?query=${uc(query)}&statsPeriod=${period}`),
	);
	return result.data;
}

export type CheckResult = string | Record<string, any>;

export interface CheckResults {
	version: string;
	result: string;
	checks: CheckResult[];
	warnings: CheckResult[];
	errors: CheckResult[];
}

const CHECK_POLL_INTERVAL_MS = 2000;
const CHECK_POLL_TIMEOUT_MS = 15 * 1000;
const CHECK_MAX_DURATION_MS = 30 * 60 * 1000;
const CHECK_MAX_FAILED_POLLS = 5;

/** Network errors, timeouts and errors of a proxy, which may be gone with the next request. */
function isTemporaryError(error: unknown) {
	if (!axios.isAxiosError(error)) {
		return false;
	}
	const status = error.response?.status;
	return (
		!status ||
		(status >= 502 && status <= 504) ||
		(status >= 520 && status <= 529)
	);
}

/**
 * Starts the check and polls for its result: a check can take longer than
 * proxies keep a connection open.
 */
export async function checkAdapter(
	repoName: string,
	branchName?: string,
): Promise<CheckResults> {
	const url = new URL(getApiUrl("repochecker/"), window.location.origin);
	url.searchParams.set("url", `https://github.com/${repoName}`);
	if (branchName) {
		url.searchParams.set("branch", branchName);
	}
	const { data: job } = await axios.post<CheckJobCreated>(url.toString());

	const jobUrl = getApiUrl(`repochecker/${uc(job.jobId)}`);
	const giveUpAt = Date.now() + CHECK_MAX_DURATION_MS;
	let failedPolls = 0;
	while (Date.now() < giveUpAt) {
		await new Promise((resolve) =>
			setTimeout(resolve, CHECK_POLL_INTERVAL_MS),
		);

		let state: CheckJobState;
		try {
			const response = await axios.get<CheckJobState>(jobUrl, {
				timeout: CHECK_POLL_TIMEOUT_MS,
			});
			state = response.data;
			failedPolls = 0;
		} catch (error) {
			if (axios.isAxiosError(error) && error.response?.status === 404) {
				throw new Error(
					"The adapter check was lost, e.g. because the server was restarted. Please start it again.",
				);
			}
			if (
				!isTemporaryError(error) ||
				++failedPolls > CHECK_MAX_FAILED_POLLS
			) {
				throw error;
			}
			continue;
		}

		if (state.status === "done") {
			if (state.statusCode < 200 || state.statusCode >= 300) {
				throw new Error(
					`The adapter check failed with status ${state.statusCode}: ${state.result}`,
				);
			}
			return JSON.parse(state.result);
		}
	}
	throw new Error(
		"The adapter check did not finish in time. Please try again later.",
	);
}
