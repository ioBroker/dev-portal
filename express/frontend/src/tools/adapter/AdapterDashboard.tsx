import StarIcon from "@mui/icons-material/Star";
import { Paper } from "@mui/material";
import { useEffect, useState } from "react";
import { CardButton } from "../../components/CardButton";
import {
	AdapterCheckButton,
	AdapterDiscoveryButton,
	AdapterGitHubButton,
	AdapterNpmButton,
	AdapterSentryButton,
	AdapterWeblateButton,
} from "../../components/dashboard/AdapterCard";
import { CardGrid } from "../../components/dashboard/CardGrid";
import {
	DashboardCard,
	DashboardCardProps,
} from "../../components/dashboard/DashboardCard";
import { LatestIcon, StatisticsIcon } from "../../components/Icons";
import { Rating } from "../../../../backend/src/global/iobroker";
import { useAdapterContext } from "../../contexts/AdapterContext";
import { useTranslation } from "../../contexts/LanguageContext";
import {
	getAllRatings,
	getCurrentVersions,
	getLatest,
} from "../../lib/ioBroker";

export function AdapterDashboard() {
	const { name } = useAdapterContext();
	const t = useTranslation();
	const [info, setInfo] = useState<{
		hasStatistics: boolean;
		rating?: Rating;
	}>();

	useEffect(() => {
		setInfo(undefined);
		const loadInfo = async () => {
			const [latest, ratings, versions] = await Promise.all([
				getLatest(),
				getAllRatings(),
				getCurrentVersions(name).catch(() => null),
			]);
			setInfo({
				hasStatistics: !!(latest[name] || versions?.total),
				rating: ratings[name]?.rating,
			});
		};
		loadInfo().catch(console.error);
	}, [name]);

	const cards: DashboardCardProps[] = [];
	if (info) {
		cards.push({
			title: t("Releases"),
			icon: <LatestIcon />,
			text: t("Manage releases of your adapter."),
			badges: {
				"npm version": `https://img.shields.io/npm/v/iobroker.${name}.svg`,
				"Stable version": `https://iobroker.live/badges/${name}-stable.svg`,
			},
			to: "releases",
			buttons: [<CardButton text={t("Manage")} to="releases" />],
		});
		if (info.hasStatistics) {
			cards.push({
				title: t("Statistics"),
				icon: <StatisticsIcon />,
				text: t(
					"Learn more about the usage and distribution of your adapter.",
				),
				to: "statistics",
				buttons: [<CardButton text={t("Show")} to="statistics" />],
			});
		}
		if (info.rating) {
			cards.push({
				title: t("Ratings"),
				icon: <StarIcon />,
				text: t("Have a look at how users are rating your adapter."),
				rating: info.rating,
				to: "ratings",
				buttons: [<CardButton text={t("Show")} to="ratings" />],
			});
		}
	}

	return (
		<>
			<Paper
				sx={{ p: 1, mb: 2, gap: 1, display: "flex", flexWrap: "wrap" }}
				elevation={7}
			>
				<AdapterGitHubButton />
				<AdapterNpmButton />
				<AdapterCheckButton />
				<AdapterDiscoveryButton />
				<AdapterSentryButton />
				<AdapterWeblateButton />
			</Paper>
			<CardGrid>
				{cards.map((card) => (
					<DashboardCard key={card.title} {...card} />
				))}
			</CardGrid>
		</>
	);
}
