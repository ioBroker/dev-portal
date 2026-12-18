import { Box } from "@mui/material";
import { ReactNode } from "react";
import { AddCard } from "./AddCard";
import { LoadingCard } from "./LoadingCard";

export interface CardGridProps {
	onAdd?: () => void;
	addText?: string;
	children: ReactNode[];
}

/** As many columns as fit, each at least 260px wide, all cards of a row equally high */
export function CardGrid({ children, onAdd, addText }: CardGridProps) {
	return (
		<Box
			sx={{
				display: "grid",
				gridTemplateColumns:
					"repeat(auto-fill, minmax(min(260px, 100%), 1fr))",
				gap: 2,
			}}
		>
			{children}
			{onAdd && <AddCard onClick={onAdd} text={addText} />}
			{children.length === 0 && !onAdd && <LoadingCard />}
		</Box>
	);
}
