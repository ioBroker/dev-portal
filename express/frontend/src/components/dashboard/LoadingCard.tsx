import { Card, CircularProgress } from "@mui/material";
import { raisedCardStyle } from "./DashboardCard";

export function LoadingCard() {
	return (
		<Card
			elevation={0}
			sx={(theme) => ({
				...raisedCardStyle(theme),
				height: "100%",
				minHeight: 140,
				display: "flex",
				alignItems: "center",
				justifyContent: "center",
			})}
		>
			<CircularProgress size={32} />
		</Card>
	);
}
