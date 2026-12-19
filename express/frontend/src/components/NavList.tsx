import type { JSX } from "react";
import {
	CircularProgress,
	Divider,
	ListItem,
	ListItemIcon,
	ListItemText,
	Tooltip,
} from "@mui/material";
import { Link as RouterLink, useLocation } from "react-router";
import {
	AdapterContextProvider,
	AdapterRepoName,
	useAdapterContext,
} from "../contexts/AdapterContext";
import { useAdapterList } from "../contexts/AdapterListContext";
import { useDrawerContext } from "../contexts/DrawerContext";
import { useTranslation } from "../contexts/LanguageContext";
import { useUserContext } from "../contexts/UserContext";
import {
	AdapterCheckIcon,
	AiDevelopmentIcon,
	CreateAdapterIcon,
	DashboardIcon,
	StatisticsIcon,
} from "./Icons";

function NavListItem({
	link,
	title,
	icon,
}: {
	link: string;
	title: string;
	icon: JSX.Element;
}) {
	const { isOpen } = useDrawerContext();
	const location = useLocation();
	const selected =
		link.length > 1
			? !!location.pathname && location.pathname.startsWith(link)
			: location.pathname === link;
	return (
		<ListItem
			component={RouterLink}
			to={link}
			sx={{
				color: "inherit",
				backgroundColor: (theme) =>
					selected ? theme.palette.action.selected : undefined,
				"&:hover": (theme) => ({
					backgroundColor: theme.palette.action.hover,
				}),
			}}
		>
			<ListItemIcon sx={{ alignItems: "center" }}>
				<Tooltip title={isOpen ? "" : title}>{icon}</Tooltip>
			</ListItemIcon>
			{/* the modern themes have narrower icons, so the text would peek out of the closed drawer */}
			<ListItemText
				primary={title}
				sx={{
					opacity: isOpen ? 1 : 0,
					transition: "opacity 0.15s",
					whiteSpace: "nowrap",
				}}
			/>
		</ListItem>
	);
}

export function NavList() {
	const { user } = useUserContext();
	const t = useTranslation();
	const {
		adapters: { own, watches, favorites },
	} = useAdapterList();
	return (
		<>
			<NavListItem
				link="/"
				title={t("Dashboard")}
				icon={<DashboardIcon />}
			/>

			<Divider />

			<NavListItem
				link="/create-adapter"
				title={t("Adapter Creator")}
				icon={<CreateAdapterIcon />}
			/>
			<NavListItem
				link="/ai-development"
				title={t("AI Development")}
				icon={<AiDevelopmentIcon />}
			/>
			{user && (
				<>
					<NavListItem
						link="/adapter-check"
						title={t("Adapter Check")}
						icon={<AdapterCheckIcon />}
					/>
					<NavListItem
						link="/statistics"
						title={t("Adapter Statistics")}
						icon={<StatisticsIcon />}
					/>
				</>
			)}

			<Divider />

			<AdapterNavListItems adapters={favorites} />
			<AdapterNavListItems adapters={own} />
			<AdapterNavListItems adapters={watches} />
		</>
	);
}

function AdapterNavListItems({ adapters }: { adapters?: AdapterRepoName[] }) {
	return (
		<>
			{adapters?.map((repo) => (
				<AdapterContextProvider key={repo.name} repoName={repo}>
					<AdapterNavListItem />
				</AdapterContextProvider>
			))}
			{!!adapters?.length && <Divider />}
		</>
	);
}

function AdapterNavListItem() {
	const { name, repoName, info } = useAdapterContext();
	return (
		<NavListItem
			link={`/adapter/${repoName.owner}/${repoName.name}`}
			title={`ioBroker.${name}`}
			icon={
				info ? (
					<img
						src={info.extIcon}
						style={{ height: "2em" }}
						alt={name}
					/>
				) : (
					<CircularProgress size="2em" />
				)
			}
		/>
	);
}
