import { Dialog, DialogActions } from "@mui/material";
import { ReactNode } from "react";
import { useNavigate } from "react-router";

export function BaseReleaseDialog({
	busy,
	renderButtons,
	children,
}: {
	busy?: boolean;
	renderButtons: (onClose: () => void) => ReactNode;
	children: ReactNode;
}) {
	const navigate = useNavigate();
	const onClose = () => {
		navigate("..");
	};

	return (
		<Dialog
			open
			onClose={(_event, reason) => {
				// while busy, the dialog must not be closed with the escape key
				if (!(busy && reason === "escapeKeyDown")) {
					onClose();
				}
			}}
			scroll="paper"
			maxWidth="md"
			fullWidth
		>
			{children}
			<DialogActions>{renderButtons(onClose)}</DialogActions>
		</Dialog>
	);
}
