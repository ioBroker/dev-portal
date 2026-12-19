import {
	Alert,
	AlertTitle,
	Box,
	Button,
	LinearProgress,
	Link,
	Paper,
	SxProps,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	Tooltip,
} from "@mui/material";
import axios from "axios";
import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router";
import { coerce } from "semver";
import { AuthConsentDialog } from "../../../components/AuthConsentDialog";
import {
	GitHubIcon,
	IoBrokerIcon,
	LatestIcon,
	NpmIcon,
} from "../../../components/Icons";
import { useAdapterContext } from "../../../contexts/AdapterContext";
import {
	Language,
	TFunction,
	useLanguage,
	useTranslation,
} from "../../../contexts/LanguageContext";
import { useUserToken } from "../../../contexts/UserContext";
import { GitHubComm } from "../../../lib/gitHub";
import { getLatest, getOpenRepositoriesPRs } from "../../../lib/ioBroker";
import { getPackage as getPackageMetaData } from "../../../lib/npm";
import { RepositoriesAction } from "./UpdateRepositoriesDialog";

type ReleaseAction = "release" | RepositoriesAction;

type ReleaseIcon = "github" | "npm" | "beta" | "stable";

interface ReleaseInfo {
	icons: ReleaseIcon[];
	version: string;
	/** ISO time of the release (or of the newest commit); it is formatted in the chosen language when shown */
	time?: string;
	commit?: string;
	action?: ReleaseAction;
	prUrl?: string;
}

function formatDate(time: string, language: Language, short: boolean) {
	return new Date(time).toLocaleString(
		language,
		short
			? { day: "2-digit", month: "2-digit", year: "2-digit" }
			: {
					day: "2-digit",
					month: "2-digit",
					year: "numeric",
					hour: "2-digit",
					minute: "2-digit",
					second: "2-digit",
				},
	);
}

/** Why the extended GitHub access is needed for an action, and what will be done with it */
function getConsent(t: TFunction, action: ReleaseAction, name: string) {
	switch (action) {
		case "release":
			return {
				reason: t("create a new release"),
				actions: [
					t("download your repository"),
					t(
						"execute the release script which will update some files",
					),
					t("upload all changes performed by the release script"),
					t("tag the new release"),
					t(
						"let GitHub actions create a new npm and GitHub release (if configured)",
					),
				],
			};
		case "to-latest":
			return {
				reason: t(
					"add ioBroker.%s to the beta/latest repository",
					name,
				),
				actions: [
					t(
						"fork ioBroker.repositories to the user or organization you choose (if not yet done)",
					),
					t("create a new branch"),
					t("update %s", "sources-dist.json"),
					t("create a pull request for those changes"),
				],
			};
		case "to-stable":
			return {
				reason: t("update ioBroker.%s in the stable repository", name),
				actions: [
					t(
						"fork ioBroker.repositories to the user or organization you choose (if not yet done)",
					),
					t("create a new branch"),
					t("update %s", "sources-dist-stable.json"),
					t("create a pull request for those changes"),
				],
			};
	}
}

const sxIcon: SxProps = {
	paddingRight: "2px",
};

function Icons(props: { icons: ReleaseIcon[] }) {
	const { icons } = props;
	const t = useTranslation();
	return (
		<>
			{icons.map((icon) => {
				switch (icon) {
					case "github":
						return (
							<Tooltip
								title={t("Current state on GitHub")}
								key={icon}
							>
								<GitHubIcon sx={sxIcon} />
							</Tooltip>
						);
					case "npm":
						return (
							<Tooltip
								title={t("Latest version on npm")}
								key={icon}
							>
								<NpmIcon sx={sxIcon} />
							</Tooltip>
						);
					case "beta":
						return (
							<Tooltip
								title={t("In ioBroker beta/latest repository")}
								key={icon}
							>
								<LatestIcon sx={sxIcon} />
							</Tooltip>
						);
					case "stable":
						return (
							<Tooltip
								title={t("In ioBroker stable repository")}
								key={icon}
							>
								<IoBrokerIcon sx={sxIcon} />
							</Tooltip>
						);
					default:
						return undefined;
				}
			})}
		</>
	);
}

const sxIcons: SxProps = {
	width: "1%",
	whiteSpace: "nowrap",
};

const sxButton: SxProps = {
	whiteSpace: "nowrap",
};

export function Releases() {
	const token = useUserToken();
	const { name, repo } = useAdapterContext();
	const location = useLocation();
	const { language, t } = useLanguage();
	const [canPush, setCanPush] = useState<boolean>();
	const [rows, setRows] = useState<ReleaseInfo[]>();
	const [hasReleaseScript, setHasReleaseScript] = useState<boolean>();
	const [consentOpen, setConsentOpen] = useState(false);
	const [releaseAction, setReleaseAction] = useState<ReleaseAction>();
	const [releaseVersion, setReleaseVersion] = useState<string>();

	useEffect(() => {
		const tryGetPackageMetaData = async () => {
			try {
				return await getPackageMetaData(`iobroker.${name}`);
			} catch {
				return undefined;
			}
		};
		const loadReleases = async () => {
			const gitHub = GitHubComm.forToken(token);
			const repoComm = gitHub.getRepo(repo!);
			const [npm, fullRepo, tags, latest, defaultHead, openPRs] =
				await Promise.all([
					tryGetPackageMetaData(),
					repoComm.getRepo(),
					repoComm.getTags(),
					getLatest(),
					repoComm.getRef(`heads/${repo!.default_branch}`),
					getOpenRepositoriesPRs(token),
				]);
			setCanPush(fullRepo.permissions?.push);
			const releases: ReleaseInfo[] = [];
			if (npm) {
				const adapter = latest[name];
				const adapterStableSemver = coerce(adapter?.stable);
				const latestNpm = npm["dist-tags"].latest;
				const adapterOpenPRs = openPRs[name] || {};
				for (const version of Object.keys(npm.versions).reverse()) {
					const semver = coerce(version);
					const release: ReleaseInfo = { version, icons: [] };
					const time = npm.time[version];
					if (time) {
						release.time = time;
					}
					const tag = tags.find((t) => t.name === `v${version}`);
					if (tag) {
						release.commit = tag.commit.sha;
					}
					if (adapter?.stable === version) {
						release.icons.push("stable");
					}
					if (adapter?.version === version) {
						release.icons.push("beta");
					}
					if (version === latestNpm) {
						release.icons.push("npm");
						if (!adapter) {
							if (adapterOpenPRs.latest) {
								release.prUrl = adapterOpenPRs.latest;
							} else {
								release.action = "to-latest";
							}
						}
					}
					if (
						adapter &&
						(!adapterStableSemver ||
							semver?.compare(adapterStableSemver) === 1)
					) {
						if (adapterOpenPRs[version]) {
							release.prUrl = adapterOpenPRs[version];
						} else {
							release.action = "to-stable";
						}
					}
					releases.push(release);
				}
			}

			const masterRelease = releases.find(
				(r) => r.commit === defaultHead.object.sha,
			);
			if (masterRelease) {
				masterRelease.icons.push("github");
			} else {
				const commit = await repoComm.getCommit(defaultHead.object.sha);
				const release: ReleaseInfo = {
					version: `(${repo!.default_branch})`,
					icons: ["github"],
					commit: defaultHead.object.sha,
					action: "release",
					time: commit.committer.date,
				};
				releases.unshift(release);
			}

			setRows(releases);
		};
		setCanPush(undefined);
		setRows(undefined);
		loadReleases().catch((e) => {
			console.error(e);
			setRows([]);
		});
	}, [name, token, repo, location.pathname]);

	useEffect(() => {
		const checkPackageInfo = async () => {
			const { data: pkg } = await axios.get<any>(
				`https://raw.githubusercontent.com/${repo!.full_name}/${repo!.default_branch}/package.json`,
			);
			setHasReleaseScript(!!pkg.scripts?.release);
		};
		setHasReleaseScript(undefined);
		checkPackageInfo().catch(console.error);
	}, [repo]);

	const consent = releaseAction
		? getConsent(t, releaseAction, name)
		: undefined;

	const handleConsent = (ok: boolean) => {
		setConsentOpen(false);
		if (ok) {
			let redirect = encodeURIComponent(
				`${location.pathname}/~${releaseAction}`,
			);
			if (releaseVersion) {
				redirect += `/${releaseVersion}`;
			}
			window.location.href = `/login?redirect=${redirect}&scope=repo`;
		} else {
			setReleaseAction(undefined);
		}
	};
	const setReleaseInfo = (action: ReleaseAction, version?: string) => {
		setReleaseVersion(version);
		setReleaseAction(action);
		setConsentOpen(true);
	};
	const handleCreateRelease = () => setReleaseInfo("release");
	const handleToLatest = () => setReleaseInfo("to-latest");
	const handleToStable = (version: string) =>
		setReleaseInfo("to-stable", version);

	const DataRow = (props: { row: ReleaseInfo }) => {
		const { row } = props;
		return (
			<TableRow>
				<TableCell sx={sxIcons}>
					<Icons icons={row.icons} />
				</TableCell>
				<TableCell>{row.version}</TableCell>
				<TableCell>
					<Box
						component="span"
						sx={{ display: { xs: "none", md: "inline" } }}
					>
						{row.time && formatDate(row.time, language, false)}
					</Box>
					<Box component="span" sx={{ display: { md: "none" } }}>
						{row.time && formatDate(row.time, language, true)}
					</Box>
				</TableCell>
				<TableCell>
					{row.commit && (
						<Link
							href={`https://github.com/${repo!.full_name}/commit/${row.commit}`}
							target="_blank"
						>
							{row.commit.substring(0, 7)}
						</Link>
					)}
					{!row.commit && (
						<Tooltip title={t("No git tag found for this release")}>
							<span>{t("n/a")}</span>
						</Tooltip>
					)}
				</TableCell>
				{canPush && (
					<TableCell>
						{row.action === "release" && (
							<Button
								variant="contained"
								color="primary"
								size="small"
								disabled={!hasReleaseScript}
								startIcon={<NpmIcon />}
								onClick={handleCreateRelease}
							>
								{t("Create new release")}
							</Button>
						)}
						{row.action === "to-stable" && (
							<Button
								variant="contained"
								color="primary"
								size="small"
								startIcon={<IoBrokerIcon />}
								onClick={() => handleToStable(row.version)}
							>
								{t("Set as stable")}
							</Button>
						)}
						{row.action === "to-latest" && (
							<Button
								variant="contained"
								color="primary"
								size="small"
								startIcon={<LatestIcon />}
								onClick={handleToLatest}
							>
								{t("Add to latest")}
							</Button>
						)}
						{row.prUrl && (
							<Button
								variant="outlined"
								color="primary"
								size="small"
								href={row.prUrl}
								target="_blank"
								startIcon={<GitHubIcon />}
							>
								{t("View PR")}
							</Button>
						)}
					</TableCell>
				)}
			</TableRow>
		);
	};
	return (
		<Paper>
			<AuthConsentDialog
				reason={consent?.reason ?? ""}
				actions={consent?.actions ?? []}
				open={consentOpen && !!consent}
				onCancel={() => handleConsent(false)}
				onContinue={() => handleConsent(true)}
			/>
			<Outlet />
			{canPush && rows?.length === 0 && (
				<Alert
					severity="error"
					action={
						<Button
							color="inherit"
							size="small"
							disabled={!hasReleaseScript}
							sx={sxButton}
							onClick={handleCreateRelease}
						>
							{t("Create initial release")}
						</Button>
					}
				>
					<AlertTitle>{t("Not on npm")}</AlertTitle>
					{t("This adapter was not yet published on npm.")}
				</Alert>
			)}
			{canPush && hasReleaseScript === false && (
				<Alert
					severity="warning"
					action={
						<Button
							color="inherit"
							size="small"
							sx={sxButton}
							href="https://github.com/AlCalzone/release-script#installation"
							target="_blank"
						>
							{t("Learn more")}
						</Button>
					}
				>
					<AlertTitle>{t("No release script")}</AlertTitle>
					{t(
						"This adapter is not configured to use the release script. You won't be able to create new releases from this page.",
					)}
				</Alert>
			)}
			{canPush === false && (
				<Alert severity="info">
					<AlertTitle>{t("No push permissions")}</AlertTitle>
					{t(
						"You don't have push permissions for this adapter. Therefore you won't be able to create new releases or update ioBroker.repositories.",
					)}
				</Alert>
			)}
			{rows?.length !== 0 && (
				<TableContainer>
					<Table size="small" stickyHeader>
						<TableHead>
							<TableRow>
								<TableCell sx={sxIcons}></TableCell>
								<TableCell>{t("Release")}</TableCell>
								<TableCell>{t("Date")}</TableCell>
								<TableCell>{t("Commit")}</TableCell>
								{canPush && (
									<TableCell>{t("Action")}</TableCell>
								)}
							</TableRow>
						</TableHead>
						<TableBody>
							{!rows ? (
								<TableRow>
									<TableCell colSpan={5}>
										<LinearProgress />
									</TableCell>
								</TableRow>
							) : (
								rows.map((row, i) => (
									<DataRow row={row} key={i} />
								))
							)}
						</TableBody>
					</Table>
				</TableContainer>
			)}
		</Paper>
	);
}
