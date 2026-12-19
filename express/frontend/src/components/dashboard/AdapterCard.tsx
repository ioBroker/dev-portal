import {
	Avatar,
	Badge,
	Dialog,
	DialogTitle,
	IconButton,
	List,
	ListItem,
	ListItemAvatar,
	ListItemText,
	Tooltip,
} from "@mui/material";
import { forwardRef, useEffect, useState } from "react";
import { Rating as IoBrokerRating } from "../../../../backend/src/global/iobroker";
import { ProjectInfo } from "../../../../backend/src/global/sentry";
import { useAdapterContext } from "../../contexts/AdapterContext";
import {
	AdapterListType,
	useAdapterList,
} from "../../contexts/AdapterListContext";
import {
	TFunction,
	useLanguage,
	useTranslation,
} from "../../contexts/LanguageContext";
import { useUserContext } from "../../contexts/UserContext";
import { GitHubComm } from "../../lib/gitHub";
import {
	getAdapterBadges,
	getAllRatings,
	getLatest,
	getSentryProjectInfos,
	getSentryStats,
	getWeblateAdapterComponents,
	hasDiscoverySupport,
} from "../../lib/ioBroker";
import { getPackage } from "../../lib/npm";
import { CardButton } from "../CardButton";
import {
	AdapterCheckIcon,
	DiscoveryIcon,
	GitHubIcon,
	IoBrokerIcon,
	NpmIcon,
	SentryIcon,
	WeblateIcon,
} from "../Icons";
import { DashboardCard } from "./DashboardCard";

const uc = encodeURIComponent;

export function AdapterCard({ type }: { type: AdapterListType }) {
	const {
		add,
		remove,
		adapters: { favorites },
	} = useAdapterList();
	const { name, repoName, info, repo } = useAdapterContext();
	const { language, t } = useLanguage();

	const [rating, setRating] = useState<IoBrokerRating>();
	const [inRepository, setInRepository] = useState(false);
	const text =
		info?.desc?.[language] ||
		info?.desc?.en ||
		(repo ? repo.description || t("No description available") : "...");
	const isFavorite = !!favorites?.some(
		(f) => f.owner === repoName.owner && f.name === repoName.name,
	);

	useEffect(() => {
		getAllRatings()
			.then((ratings) => setRating(ratings[name]?.rating))
			.catch(console.error);
		getLatest()
			.then((latest) => setInRepository(!!latest[name]))
			.catch(console.error);
	}, [name]);
	return (
		<DashboardCard
			title={`ioBroker.${name}`}
			to={`/adapter/${repoName.owner}/${repoName.name}`}
			img={info?.extIcon}
			icon={<IoBrokerIcon />}
			liked={isFavorite}
			onLikeChanged={(liked) => {
				if (liked) {
					add(
						"favorites",
						`${repoName.owner}/${repoName.name}`,
					).catch(console.error);
				} else {
					remove("favorites", repoName).catch(console.error);
				}
			}}
			badges={getAdapterBadges(name, inRepository)}
			rating={rating}
			text={text}
			onClose={
				type === "watches"
					? () => {
							remove(type, repoName).catch(console.error);
						}
					: undefined
			}
			buttons={[
				<AdapterGitHubButton />,
				<AdapterCheckButton />,
				<AdapterDiscoveryButton />,
				<AdapterSentryButton />,
				<AdapterWeblateButton />,
			]}
		/>
	);
}

function getOpenCountText(t: TFunction, pullRequests: number, issues: number) {
	const prText =
		pullRequests === 0
			? t("no open PRs")
			: pullRequests === 1
				? t("1 open PR")
				: t("%s open PRs", pullRequests);
	const issueText =
		issues === 0
			? t("no open issues")
			: issues === 1
				? t("1 open issue")
				: t("%s open issues", issues);
	return `${prText} / ${issueText}`;
}

export function AdapterGitHubButton() {
	const [counts, setCounts] = useState<{
		pullRequests: number;
		issues: number;
	}>();
	const { user } = useUserContext();
	const { repo } = useAdapterContext();
	const t = useTranslation();

	useEffect(() => {
		const loadPullRequests = async () => {
			if (!user || !repo) {
				return;
			}
			if (!repo.open_issues) {
				setCounts({ pullRequests: 0, issues: 0 });
				return;
			}

			const gitHub = GitHubComm.forToken(user.token);
			const pullRequests = await gitHub
				.getRepo(repo)
				.getPullRequests("open");
			const prCount = pullRequests.length;
			setCounts({
				pullRequests: prCount,
				issues: repo.open_issues - prCount,
			});
		};
		loadPullRequests().catch(console.error);
	}, [repo, user]);

	const color = counts?.pullRequests ? "error" : "primary";
	const title = counts
		? `${t("GitHub Repository")} (${getOpenCountText(t, counts.pullRequests, counts.issues)})`
		: t("GitHub Repository");

	return (
		<CardButton
			icon={
				<Tooltip title={title}>
					<Badge badgeContent={repo?.open_issues} color={color}>
						<GitHubIcon />
					</Badge>
				</Tooltip>
			}
			url={repo?.html_url}
			disabled={!repo}
		/>
	);
}

export function AdapterNpmButton() {
	const { name } = useAdapterContext();
	const t = useTranslation();
	const [latestVersion, setLatestVersion] = useState<string>();
	useEffect(() => {
		const tryGetPackage = async () => {
			try {
				const npm = await getPackage(`iobroker.${name}`);

				console.info("package", npm);
				setLatestVersion(npm["dist-tags"].latest);
			} catch {
				setLatestVersion(undefined);
			}
		};
		tryGetPackage();
	}, [name]);

	return (
		<Tooltip
			title={
				latestVersion
					? t("npm package (latest version: %s)", latestVersion)
					: t("npm package not found")
			}
		>
			<span>
				<CardButton
					icon={<NpmIcon />}
					url={`https://www.npmjs.com/package/iobroker.${name}`}
					disabled={!latestVersion}
				/>
			</span>
		</Tooltip>
	);
}

export function AdapterCheckButton() {
	const { repo } = useAdapterContext();
	const t = useTranslation();
	return (
		<CardButton
			icon={
				<Tooltip title={t("Start Adapter Check")}>
					<AdapterCheckIcon />
				</Tooltip>
			}
			to={`/adapter-check?repo=${repo?.full_name}`}
			disabled={!repo}
		/>
	);
}

export function AdapterDiscoveryButton() {
	const { name } = useAdapterContext();
	const t = useTranslation();
	const [discoveryLink, setDiscoveryLink] = useState<string>();

	useEffect(() => {
		hasDiscoverySupport(name).then((d) => {
			if (d) {
				setDiscoveryLink(
					`https://github.com/ioBroker/ioBroker.discovery/blob/master/src/lib/adapters/` +
						`${uc(name)}.ts`,
				);
			} else {
				setDiscoveryLink(undefined);
			}
		});
	}, [name]);
	return (
		<Tooltip
			title={
				discoveryLink
					? t("Supported by ioBroker.discovery")
					: t("Not supported by ioBroker.discovery")
			}
		>
			<span>
				<CardButton
					disabled={!discoveryLink}
					icon={<DiscoveryIcon />}
					url={discoveryLink}
				/>
			</span>
		</Tooltip>
	);
}

const SentryErrorBadge = forwardRef(
	(props: { errors: number[]; children: any }, ref: any) => {
		const { errors, children } = props;
		const errorCount = errors[0] || errors[1];
		const color = errors[0] ? "error" : "primary";
		return (
			<Badge badgeContent={errorCount} color={color} {...props} ref={ref}>
				{children}
			</Badge>
		);
	},
);

export function AdapterSentryButton() {
	const { name } = useAdapterContext();
	const t = useTranslation();
	const [projects, setProjects] = useState<ProjectInfo[]>([]);
	const [errorCount, setErrorCount] = useState<number[]>();
	const [errorCounts, setErrorCounts] = useState<number[][]>([]);
	const [open, setOpen] = useState(false);

	useEffect(() => {
		const loadProjects = async () => {
			const allProjects = await getSentryProjectInfos();
			const projects = allProjects.filter((p) => p.adapterName === name);
			setProjects(projects);
			if (projects.length === 0) {
				return;
			}
			const stats24h = await getSentryStats(
				projects.map((p) => p.id),
				"24h",
			);
			const stats30d = await getSentryStats(
				projects.map((p) => p.id),
				"30d",
			);
			const errors = [
				stats24h.map(
					(stat) =>
						stat.stats?.reduce((old, num) => old + num[1], 0) ?? 0,
				),
				stats30d.map(
					(stat) =>
						stat.stats?.reduce((old, num) => old + num[1], 0) ?? 0,
				),
			];
			setErrorCounts(errors);

			const totalErrors = errors.map((e) =>
				e.reduce((old, err) => old + err, 0),
			);
			setErrorCount(totalErrors);
		};
		loadProjects().catch(console.error);
	}, [name]);

	const tooltip = !errorCount
		? t("Sentry available for this adapter")
		: errorCount[0]
			? t("Sentry (%s errors in the last 24 hours)", errorCount[0])
			: t("Sentry (%s errors in the last 30 days)", errorCount[1]);

	if (projects.length === 0) {
		return (
			<Tooltip title={t("Sentry not used by this adapter")}>
				<span>
					<CardButton disabled icon={<SentryIcon />} />
				</span>
			</Tooltip>
		);
	} else if (projects.length === 1) {
		return (
			<CardButton
				icon={
					<Tooltip title={tooltip}>
						<SentryErrorBadge errors={errorCount || []}>
							<SentryIcon />
						</SentryErrorBadge>
					</Tooltip>
				}
				url={`https://sentry.iobroker.net/organizations/iobroker/issues/?project=${projects[0].id}`}
			/>
		);
	} else {
		const openProject = (project: ProjectInfo) => {
			window.open(
				`https://sentry.iobroker.net/organizations/iobroker/issues/?project=${project.id}`,
				"_blank",
			);
		};

		return (
			<>
				<IconButton
					size="small"
					color="primary"
					onClick={() => setOpen(true)}
				>
					<Tooltip title={tooltip}>
						<SentryErrorBadge errors={errorCount || []}>
							<SentryIcon />
						</SentryErrorBadge>
					</Tooltip>
				</IconButton>
				<Dialog
					onClose={() => setOpen(false)}
					aria-labelledby="sentry-dialog-title"
					open={open}
				>
					<DialogTitle id="sentry-dialog-title">
						{t("Choose Sentry project")}
					</DialogTitle>
					<List>
						{projects.map((project, index) => (
							<ListItem
								onClick={() => openProject(project)}
								key={index}
							>
								<ListItemAvatar>
									<SentryErrorBadge
										errors={
											errorCounts.length > 0
												? [
														errorCounts[0][index],
														errorCounts[1][index],
													]
												: []
										}
									>
										<Avatar>
											<SentryIcon />
										</Avatar>
									</SentryErrorBadge>
								</ListItemAvatar>
								<ListItemText primary={project.slug} />
							</ListItem>
						))}
					</List>
				</Dialog>
			</>
		);
	}
}

export function AdapterWeblateButton() {
	const { name } = useAdapterContext();
	const t = useTranslation();
	const [weblateLink, setWeblateLink] = useState<string>();

	useEffect(() => {
		getWeblateAdapterComponents()
			.then((components) => {
				const component = components.find((c: any) => c.name === name);
				if (component) {
					setWeblateLink(
						`https://weblate.iobroker.net/projects/adapters/${uc(
							component.slug,
						)}/`,
					);
				} else {
					setWeblateLink(undefined);
				}
			})
			.catch(console.error);
	}, [name]);

	return (
		<Tooltip
			title={
				weblateLink
					? t("Translations available on Weblate")
					: t("Translations not available on Weblate")
			}
		>
			<span>
				<CardButton
					disabled={!weblateLink}
					icon={<WeblateIcon />}
					url={weblateLink ?? undefined}
				/>
			</span>
		</Tooltip>
	);
}
