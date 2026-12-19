import ArticleIcon from "@mui/icons-material/Article";
import ChecklistIcon from "@mui/icons-material/Checklist";
import ForumIcon from "@mui/icons-material/Forum";
import GroupsIcon from "@mui/icons-material/Groups";
import ManageSearchIcon from "@mui/icons-material/ManageSearch";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import TelegramIcon from "@mui/icons-material/Telegram";
import TipsAndUpdatesIcon from "@mui/icons-material/TipsAndUpdates";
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

export const resourcesCards: DashboardCardProps[] = [
	{
		title: "Documentation",
		icon: <MenuBookIcon />,
		text: "Read all the important information about ioBroker development.",
		url: "https://www.iobroker.net/#en/documentation/dev/adapterdev.md",
		buttons: [
			<CardButton
				text="Open"
				url="https://www.iobroker.net/#en/documentation/dev/adapterdev.md"
			/>,
		],
	},
	{
		title: "Blog",
		icon: <ArticleIcon />,
		text: "Get the latest news about ioBroker.",
		url: "https://www.iobroker.net/#en/blog",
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
		title: "Best Practices",
		icon: <TipsAndUpdatesIcon />,
		text: "Development and coding best practices help you to create a great adapter.",
		url: "https://github.com/ioBroker/ioBroker.repositories#development-and-coding-best-practices",
		buttons: [
			<CardButton
				text="Open"
				url="https://github.com/ioBroker/ioBroker.repositories#development-and-coding-best-practices"
			/>,
		],
	},
	{
		title: "Review Checklist",
		icon: <ChecklistIcon />,
		text: "When you complete this checklist, your adapter should meet all requirements to be added to the repository.",
		url: "https://github.com/ioBroker/ioBroker.repositories/blob/master/REVIEW_CHECKLIST.md#adapter-review-checklist",
		buttons: [
			<CardButton
				text="Open"
				url="https://github.com/ioBroker/ioBroker.repositories/blob/master/REVIEW_CHECKLIST.md#adapter-review-checklist"
			/>,
		],
	},
	{
		title: "Community Initiatives",
		icon: <GroupsIcon />,
		text: "Project management board for ioBroker Community Initiatives",
		url: "https://github.com/ioBroker/Community/projects/1",
		buttons: [
			<CardButton
				text="Open"
				url="https://github.com/ioBroker/Community/projects/1"
			/>,
		],
	},
];

export const socialCards: DashboardCardProps[] = [
	{
		title: "Developer Forum",
		icon: <ForumIcon />,
		text: "Get in touch with other developers and discuss features.\nIn other sections of the forum you can request user feedback about your adapter releases.",
		url: "https://forum.iobroker.net/category/8/entwicklung",
		buttons: [
			<CardButton
				text="Open"
				url="https://forum.iobroker.net/category/8/entwicklung"
			/>,
		],
	},
	{
		title: "Telegram",
		icon: <TelegramIcon />,
		color: "#229ED9",
		text: "Exchange ideas, ask questions and help each other in our Telegram groups for ioBroker development. New to adapter development? Join the beginners group (German).",
		url: "https://t.me/ioBroker_development",
		buttons: [
			<CardButton text="English" url="https://t.me/+_vpz82YsJgxkMTUy" />,
			<CardButton
				text="Deutsch"
				url="https://t.me/ioBroker_development"
			/>,
			<CardButton
				text="Beginners"
				url="https://t.me/+gsX-e8k4mLtmZjZk"
			/>,
		],
	},
	{
		title: "Discord",
		img: "images/discord.png",
		text: "Get in touch with other developers and discuss features on our Discord server.",
		url: "https://discord.gg/HwUCwsH",
		buttons: [<CardButton text="Join" url="https://discord.gg/HwUCwsH" />],
	},
];

export function getToolsCards(isLoggedIn: boolean) {
	const tools: DashboardCardProps[] = [
		{
			title: "Adapter Creator",
			icon: <CreateAdapterIcon />,
			text: "Create a new ioBroker adapter by answering questions. The resulting adapter can be downloaded as a zip file or directly exported to a new GitHub repository.",
			to: "/create-adapter",
			buttons: [<CardButton text="Open" to="/create-adapter" />],
		},
		{
			title: "AI Development",
			icon: <AiDevelopmentIcon />,
			text: "Connect your AI assistant to the ioBroker RAG server, so that it works with the current documentation, templates and rules instead of outdated training data.",
			to: "/ai-development",
			buttons: [<CardButton text="Open" to="/ai-development" />],
		},
		{
			title: "Adapter Check",
			icon: <AdapterCheckIcon />,
			text:
				"Verify your ioBroker adapter to see if it matches the requirements to be added to the repository." +
				(isLoggedIn ? "" : "\nYou must be logged in to use this tool."),
			to: isLoggedIn ? "/adapter-check" : undefined,
			buttons: [
				isLoggedIn ? (
					<CardButton text="Open" to="/adapter-check" />
				) : (
					<LoginButton />
				),
			],
		},
		{
			title: "Weblate",
			icon: <WeblateIcon />,
			text: "Manage the translations of your adapters in all available languages.",
			url: "https://weblate.iobroker.net/projects/adapters/",
			buttons: [
				<CardButton
					text="Open"
					url="https://weblate.iobroker.net/projects/adapters/"
				/>,
			],
		},
		{
			title: "Type Detector",
			icon: <ManageSearchIcon />,
			text: "Type Detector is a library to detect device types based on available states. The test tool allows you to verify and improve the type detection for your adapter.",
			buttons: [
				<CardButton
					text="Library"
					url="https://github.com/ioBroker/ioBroker.type-detector"
				/>,
				<CardButton
					text="Test Tool"
					url="https://iobroker.github.io/type-detector/"
				/>,
			],
		},
	];
	if (isLoggedIn) {
		tools.push(
			{
				title: "Adapter Requests",
				icon: <GitHubIcon />,
				text: "Looking for your next challenge? Check out adapters requested by users.",
				url: "https://github.com/ioBroker/AdapterRequests/issues?q=is%3Aissue+is%3Aopen+sort%3Areactions-%2B1-desc",
				buttons: [
					<CardButton
						text="Open"
						url="https://github.com/ioBroker/AdapterRequests/issues?q=is%3Aissue+is%3Aopen+sort%3Areactions-%2B1-desc"
					/>,
				],
			},
			{
				title: "Adapter Statistics",
				icon: <StatisticsIcon />,
				text: "Get insights into all adapters found on GitHub.",
				to: "/statistics",
				buttons: [<CardButton text="Open" to="/statistics" />],
			},
		);
	}
	return tools;
}
