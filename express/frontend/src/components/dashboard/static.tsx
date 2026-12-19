import ArticleIcon from "@mui/icons-material/Article";
import ChecklistIcon from "@mui/icons-material/Checklist";
import ForumIcon from "@mui/icons-material/Forum";
import GroupsIcon from "@mui/icons-material/Groups";
import ManageSearchIcon from "@mui/icons-material/ManageSearch";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import TelegramIcon from "@mui/icons-material/Telegram";
import TipsAndUpdatesIcon from "@mui/icons-material/TipsAndUpdates";
import { Language, TFunction } from "../../contexts/LanguageContext";
import { CardButton } from "../CardButton";
import {
	AdapterCheckIcon,
	AiDevelopmentIcon,
	CreateAdapterIcon,
	GitHubIcon,
	StatisticsIcon,
	WeblateIcon,
} from "../Icons";
import { DashboardCardProps } from "./DashboardCard";
import { LoginButton } from "./LoginButton";

/** The newest entry of the ioBroker blog, as listed in blog.json of ioBroker.docs */
export interface BlogEntry {
	date: string;
	title: Record<string, string>;
	logo: string;
}

function getBlogText(t: TFunction, language: Language, latest?: BlogEntry) {
	const text = t("Get the latest news about ioBroker.");
	if (!latest) {
		return text;
	}
	const title = latest.title[language] || latest.title.en;
	const date = latest.date.replace(/^(\d{4})\.(\d{2})\.(\d{2})$/, "$3.$2.$1");
	return `${text}\n \n${t("Latest entry: %s (%s)", title, date)}`;
}

export function getResourcesCards(
	t: TFunction,
	language: Language,
	latestBlog?: BlogEntry,
): DashboardCardProps[] {
	const blogUrl = `https://www.iobroker.net/#${language}/blog`;
	return [
		{
			title: t("Documentation"),
			icon: <MenuBookIcon />,
			text: t(
				"Read all the important information about ioBroker development.",
			),
			url: "https://www.iobroker.net/#en/documentation/dev/adapterdev.md",
			buttons: [
				<CardButton
					text={t("Open")}
					url="https://www.iobroker.net/#en/documentation/dev/adapterdev.md"
				/>,
			],
		},
		{
			title: t("Blog"),
			icon: <ArticleIcon />,
			...(latestBlog && {
				img: `https://www.iobroker.net/${latestBlog.logo}`,
				imgCover: true,
			}),
			text: getBlogText(t, language, latestBlog),
			url: blogUrl,
			buttons: [
				<CardButton
					text="English"
					url="https://www.iobroker.net/#en/blog"
				/>,
				<CardButton
					text="Deutsch"
					url="https://www.iobroker.net/#de/blog"
				/>,
			],
		},
		{
			title: t("Best Practices"),
			icon: <TipsAndUpdatesIcon />,
			text: t(
				"Development and coding best practices help you to create a great adapter.",
			),
			url: "https://github.com/ioBroker/ioBroker.repositories#development-and-coding-best-practices",
			buttons: [
				<CardButton
					text={t("Open")}
					url="https://github.com/ioBroker/ioBroker.repositories#development-and-coding-best-practices"
				/>,
			],
		},
		{
			title: t("Review Checklist"),
			icon: <ChecklistIcon />,
			text: t(
				"When you complete this checklist, your adapter should meet all requirements to be added to the repository.",
			),
			url: "https://github.com/ioBroker/ioBroker.repositories/blob/master/REVIEW_CHECKLIST.md#adapter-review-checklist",
			buttons: [
				<CardButton
					text={t("Open")}
					url="https://github.com/ioBroker/ioBroker.repositories/blob/master/REVIEW_CHECKLIST.md#adapter-review-checklist"
				/>,
			],
		},
		{
			title: t("Community Initiatives"),
			icon: <GroupsIcon />,
			text: t(
				"Project management board for ioBroker Community Initiatives",
			),
			url: "https://github.com/ioBroker/Community/projects/1",
			buttons: [
				<CardButton
					text={t("Open")}
					url="https://github.com/ioBroker/Community/projects/1"
				/>,
			],
		},
	];
}

export function getSocialCards(t: TFunction): DashboardCardProps[] {
	return [
		{
			title: t("Developer Forum"),
			icon: <ForumIcon />,
			text: t(
				"Get in touch with other developers and discuss features.\nIn other sections of the forum you can request user feedback about your adapter releases.",
			),
			url: "https://forum.iobroker.net/category/8/entwicklung",
			buttons: [
				<CardButton
					text={t("Open")}
					url="https://forum.iobroker.net/category/8/entwicklung"
				/>,
			],
		},
		{
			title: "Telegram",
			icon: <TelegramIcon />,
			color: "#229ED9",
			text: t(
				"Exchange ideas, ask questions and help each other in our Telegram groups for ioBroker development. New to adapter development? Join the beginners group (German).",
			),
			url: "https://t.me/ioBroker_development",
			buttons: [
				<CardButton
					text="English"
					url="https://t.me/+_vpz82YsJgxkMTUy"
				/>,
				<CardButton
					text="Deutsch"
					url="https://t.me/ioBroker_development"
				/>,
				<CardButton
					text={t("Beginners")}
					url="https://t.me/+gsX-e8k4mLtmZjZk"
				/>,
			],
		},
		{
			title: "Discord",
			img: "images/discord.png",
			text: t(
				"Get in touch with other developers and discuss features on our Discord server.",
			),
			url: "https://discord.gg/HwUCwsH",
			buttons: [
				<CardButton
					text={t("Join")}
					url="https://discord.gg/HwUCwsH"
				/>,
			],
		},
	];
}

export function getToolsCards(t: TFunction, isLoggedIn: boolean) {
	const tools: DashboardCardProps[] = [
		{
			title: t("Adapter Creator"),
			icon: <CreateAdapterIcon />,
			text: t(
				"Create a new ioBroker adapter by answering questions. The resulting adapter can be downloaded as a zip file or directly exported to a new GitHub repository.",
			),
			to: "/create-adapter",
			buttons: [<CardButton text={t("Open")} to="/create-adapter" />],
		},
		{
			title: t("AI Development"),
			icon: <AiDevelopmentIcon />,
			text: t(
				"Connect your AI assistant to the ioBroker RAG server, so that it works with the current documentation, templates and rules instead of outdated training data.",
			),
			to: "/ai-development",
			buttons: [<CardButton text={t("Open")} to="/ai-development" />],
		},
		{
			title: t("Adapter Check"),
			icon: <AdapterCheckIcon />,
			text:
				t(
					"Verify your ioBroker adapter to see if it matches the requirements to be added to the repository.",
				) +
				(isLoggedIn
					? ""
					: `\n${t("You must be logged in to use this tool.")}`),
			to: isLoggedIn ? "/adapter-check" : undefined,
			buttons: [
				isLoggedIn ? (
					<CardButton text={t("Open")} to="/adapter-check" />
				) : (
					<LoginButton />
				),
			],
		},
		{
			title: t("Weblate"),
			icon: <WeblateIcon />,
			text: t(
				"Manage the translations of your adapters in all available languages.",
			),
			url: "https://weblate.iobroker.net/projects/adapters/",
			buttons: [
				<CardButton
					text={t("Open")}
					url="https://weblate.iobroker.net/projects/adapters/"
				/>,
			],
		},
		{
			title: t("Type Detector"),
			icon: <ManageSearchIcon />,
			text: t(
				"Type Detector is a library to detect device types based on available states. The test tool allows you to verify and improve the type detection for your adapter.",
			),
			buttons: [
				<CardButton
					text={t("Library")}
					url="https://github.com/ioBroker/ioBroker.type-detector"
				/>,
				<CardButton
					text={t("Test Tool")}
					url="https://iobroker.github.io/type-detector/"
				/>,
			],
		},
	];
	if (isLoggedIn) {
		tools.push(
			{
				title: t("Adapter Requests"),
				icon: <GitHubIcon />,
				text: t(
					"Looking for your next challenge? Check out adapters requested by users.",
				),
				url: "https://github.com/ioBroker/AdapterRequests/issues?q=is%3Aissue+is%3Aopen+sort%3Areactions-%2B1-desc",
				buttons: [
					<CardButton
						text={t("Open")}
						url="https://github.com/ioBroker/AdapterRequests/issues?q=is%3Aissue+is%3Aopen+sort%3Areactions-%2B1-desc"
					/>,
				],
			},
			{
				title: t("Adapter Statistics"),
				icon: <StatisticsIcon />,
				text: t("Get insights into all adapters found on GitHub."),
				to: "/statistics",
				buttons: [<CardButton text={t("Open")} to="/statistics" />],
			},
		);
	}
	return tools;
}
