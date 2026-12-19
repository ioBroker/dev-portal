import {
	Button,
	Dialog,
	DialogActions,
	DialogContent,
	DialogContentText,
	DialogTitle,
} from "@mui/material";
import { useTranslation } from "../contexts/LanguageContext";

export interface AuthConsentDialogProps {
	/** What the extended access is needed for, already translated: "To %s we need ..." */
	reason: string;
	actions: string[];
	open: boolean;
	onContinue: () => void;
	onCancel: () => void;
}

export function AuthConsentDialog(props: AuthConsentDialogProps) {
	const { reason, actions, open, onContinue, onCancel } = props;
	const t = useTranslation();
	return (
		<Dialog open={open} onClose={onCancel}>
			<DialogTitle>
				{t("Allow extended access to your GitHub account?")}
			</DialogTitle>
			<DialogContent>
				<DialogContentText>
					{t(
						"To %s we need extended permissions for your GitHub account.",
						reason,
					)}
					<br />
					{t("We will do the following:")}
					<ul>
						{actions.map((action) => (
							<li key={action}>{action}</li>
						))}
					</ul>
					{t(
						"No interaction with your repositories will ever be made without this prompt showing up.",
					)}
					<br />
					{t(
						'If you click "Agree", you will be forwarded to GitHub for authentication. The received authentication token is never transmitted to anybody but GitHub and will not be stored by this website.',
					)}
				</DialogContentText>
			</DialogContent>
			<DialogActions>
				<Button onClick={onCancel} color="primary">
					{t("Disagree")}
				</Button>
				<Button onClick={onContinue} color="primary" autoFocus>
					{t("Agree")}
				</Button>
			</DialogActions>
		</Dialog>
	);
}
