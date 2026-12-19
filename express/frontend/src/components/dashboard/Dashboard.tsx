import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import {
	Accordion,
	AccordionDetails,
	AccordionSummary,
	Chip,
	Typography,
} from "@mui/material";
import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import {
	AdapterContextProvider,
	AdapterRepoName,
} from "../../contexts/AdapterContext";
import {
	AdapterListType,
	AddableAdapterListType,
	useAdapterList,
} from "../../contexts/AdapterListContext";
import { useLanguage } from "../../contexts/LanguageContext";
import { useUserContext } from "../../contexts/UserContext";
import { CardButton } from "../CardButton";
import { CreateAdapterIcon, GitHubIcon } from "../Icons";
import { AdapterCard } from "./AdapterCard";
import { AddWatchDialog } from "./AddWatchDialog";
import { CardGrid } from "./CardGrid";
import { DashboardCard, DashboardCardProps } from "./DashboardCard";
import { LoginButton } from "./LoginButton";
import {
	BlogEntry,
	getResourcesCards,
	getSocialCards,
	getToolsCards,
} from "./static";

// the English names are the keys (also of the collapsed categories in the local storage), they are translated when shown
const FAVORITE_ADAPTERS_CATEGORY = "Favorite Adapters";
const MY_ADAPTERS_CATEGORY = "My Adapters";
const WATCHED_ADAPTERS_CATEGORY = "Watched Adapters";
const COLLAPSED_CATEGORIES_KEY = "dashboard.categories.collapsed";

type DashboardCategories = Record<
	string,
	DashboardCardProps[] | AdapterRepoName[]
>;

export function Dashboard() {
	const { user } = useUserContext();
	const { adapters, add } = useAdapterList();
	const { language, t } = useLanguage();

	const [latestBlog, setLatestBlog] = useState<BlogEntry>();
	const [collapsed, setCollapsed] = useState<ReadonlyArray<string>>(() => {
		try {
			return JSON.parse(
				localStorage.getItem(COLLAPSED_CATEGORIES_KEY) || "[]",
			);
		} catch (e) {
			console.error(e);
			return [];
		}
	});
	const [openAddDialog, setOpenAddDialog] =
		useState<AddableAdapterListType>();

	const handleAccordion = (title: string) => {
		setCollapsed((old) => {
			const result = [...old];
			const index = result.indexOf(title);
			if (index < 0) {
				result.push(title);
			} else {
				result.splice(index, 1);
			}
			localStorage.setItem(
				COLLAPSED_CATEGORIES_KEY,
				JSON.stringify(result),
			);
			return result;
		});
	};

	const categories = useMemo(() => {
		const categories: DashboardCategories = {
			Resources: getResourcesCards(t, language, latestBlog),
			Social: getSocialCards(t),
			Tools: getToolsCards(t, !!user),
		};
		if (!user) {
			categories[MY_ADAPTERS_CATEGORY] = [
				{
					title: t("Login Required"),
					icon: <GitHubIcon />,
					text: t("You must be logged in to see your adapters."),
					buttons: [<LoginButton />],
				},
			];
			return categories;
		}

		if (adapters.favorites?.length) {
			categories[FAVORITE_ADAPTERS_CATEGORY] = adapters.favorites;
		}
		if (adapters.own?.length) {
			categories[MY_ADAPTERS_CATEGORY] = adapters.own;
		} else {
			categories[MY_ADAPTERS_CATEGORY] = [
				{
					title: t("No adapters found"),
					icon: <CreateAdapterIcon />,
					text: t(
						"You can create your first ioBroker adapter by answering questions in the Adapter Creator.",
					),
					buttons: [
						<CardButton
							text={t("Open Adapter Creator")}
							to="/create-adapter"
						/>,
					],
				},
			];
		}
		categories[WATCHED_ADAPTERS_CATEGORY] = adapters.watches ?? [];
		return categories;
	}, [user, adapters, t, language, latestBlog]);

	useEffect(() => {
		const loadLatestBlog = async () => {
			const url =
				"https://raw.githubusercontent.com/ioBroker/ioBroker.docs/master/engine/front-end/public/blog.json";
			const { data: blog } = await axios.get<{
				pages: Record<string, BlogEntry>;
			}>(url);
			const page = Object.values(blog.pages)[0];
			if (page) {
				setLatestBlog(page);
			}
		};
		loadLatestBlog().catch(console.error);
	}, []);

	return (
		<>
			{user && (
				<AddWatchDialog
					type={openAddDialog}
					open={!!openAddDialog}
					onClose={(repo) => {
						setOpenAddDialog(undefined);
						if (repo && openAddDialog) {
							add(openAddDialog, repo);
						}
					}}
				/>
			)}
			{Object.keys(categories).map((title) => {
				const cards = categories[title];
				const type: AdapterListType =
					title === WATCHED_ADAPTERS_CATEGORY
						? "watches"
						: title === FAVORITE_ADAPTERS_CATEGORY
							? "favorites"
							: "own";
				const isAdapterList = cards.some((card) => !("title" in card));
				return (
					<Accordion
						key={title}
						expanded={!collapsed.includes(title)}
						onChange={() => handleAccordion(title)}
						disableGutters
						elevation={0}
						slotProps={{ heading: { component: "h2" } }}
						sx={(theme) => ({
							mb: 2,
							border: "1px solid",
							borderColor: theme.palette.divider,
							borderRadius: "12px",
							backgroundImage: "none",
							"&:first-of-type, &:last-of-type": {
								borderRadius: "12px",
							},
							"&::before": { display: "none" },
						})}
					>
						<AccordionSummary
							expandIcon={<ExpandMoreIcon />}
							aria-controls={`${title}-content`}
							id={`${title}-header`}
							sx={{ px: 2, minHeight: 56 }}
						>
							<Typography
								component="span"
								sx={{ fontSize: "1.1rem", fontWeight: 600 }}
							>
								{t(title)}
							</Typography>
							{isAdapterList && (
								<Chip
									label={cards.length}
									size="small"
									sx={{ ml: 1, height: 22, fontWeight: 600 }}
								/>
							)}
						</AccordionSummary>
						<AccordionDetails sx={{ px: 2, pt: 0, pb: 2 }}>
							<CardGrid
								onAdd={
									type === "watches"
										? () => setOpenAddDialog(type)
										: undefined
								}
								addText={t("Watch an adapter")}
							>
								{cards.map((card) =>
									"title" in card ? (
										<DashboardCard
											key={card.title}
											{...card}
										/>
									) : (
										<AdapterContextProvider
											repoName={card}
											key={card.name}
										>
											<AdapterCard type={type} />
										</AdapterContextProvider>
									),
								)}
							</CardGrid>
						</AccordionDetails>
					</Accordion>
				);
			})}
		</>
	);
}
