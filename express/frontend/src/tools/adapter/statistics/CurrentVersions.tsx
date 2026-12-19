import Chart from "react-google-charts";
import { Box, CircularProgress, Typography } from "@mui/material";
import { useAdapterContext } from "../../../contexts/AdapterContext";
import { useTranslation } from "../../../contexts/LanguageContext";
import { useEffect, useState } from "react";
import { getCurrentVersions } from "../../../lib/ioBroker";

type GraphData = [string, string | number][];

export function CurrentVersions() {
	const { name } = useAdapterContext();
	const t = useTranslation();
	const [versions, setVersions] = useState<[string, number][]>();

	useEffect(() => {
		setVersions(undefined);
		const loadHistory = async () => {
			const stats = await getCurrentVersions(name);
			setVersions(Object.entries(stats.versions).reverse());
		};
		loadHistory().catch((e) => {
			console.error(e);
			setVersions(undefined);
		});
	}, [name]);

	// the header row is shown in the tooltips of the chart
	const graphData: GraphData | undefined = versions && [
		[t("Version"), t("Count")],
		...versions,
	];

	return (
		<Box>
			<Typography variant="h6" gutterBottom>
				{t("Currently installed versions")}
			</Typography>
			<Chart
				width="100%"
				height="300px"
				chartType="PieChart"
				loader={<CircularProgress size="200px" />}
				data={graphData}
				options={{
					is3D: true,
					backgroundColor: "transparent",
					sliceVisibilityThreshold: 0.05,
					/*colors: [
					iconStyles.error.color,
					iconStyles.warning.color,
					iconStyles.check.color,
				],*/
				}}
			/>
		</Box>
	);
}
