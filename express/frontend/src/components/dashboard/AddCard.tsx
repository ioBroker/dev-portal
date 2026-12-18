import { alpha, ButtonBase, Typography } from "@mui/material";
import { AddCardIcon } from "../Icons";

export function AddCard({
	onClick,
	text = "Add",
}: {
	onClick: () => void;
	text?: string;
}) {
	return (
		<ButtonBase
			onClick={onClick}
			sx={(theme) => ({
				width: "100%",
				height: "100%",
				minHeight: 140,
				display: "flex",
				flexDirection: "column",
				gap: 1,
				borderRadius: "12px",
				border: "1px dashed",
				borderColor: theme.palette.divider,
				color: theme.palette.text.secondary,
				transition: "border-color 0.15s, color 0.15s",
				"&:hover, &.Mui-focusVisible": {
					borderColor: alpha(theme.palette.primary.main, 0.6),
					color: theme.palette.primary.main,
				},
			})}
		>
			<AddCardIcon sx={{ fontSize: 32 }} />
			<Typography sx={{ fontSize: "0.82rem", fontWeight: 600 }}>
				{text}
			</Typography>
		</ButtonBase>
	);
}
