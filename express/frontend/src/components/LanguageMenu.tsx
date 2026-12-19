import CheckIcon from "@mui/icons-material/Check";
import TranslateIcon from "@mui/icons-material/Translate";
import {
	IconButton,
	ListItemIcon,
	ListItemText,
	Menu,
	MenuItem,
	Tooltip,
} from "@mui/material";
import { useState } from "react";
import { Language, LANGUAGES, useLanguage } from "../contexts/LanguageContext";

export function LanguageMenu() {
	const { language, setLanguage, t } = useLanguage();
	const [anchor, setAnchor] = useState<HTMLElement | null>(null);

	return (
		<>
			<Tooltip title={t("Language")}>
				<IconButton
					color="inherit"
					aria-label={t("Language")}
					aria-haspopup="menu"
					aria-controls={anchor ? "language-menu" : undefined}
					onClick={(e) => setAnchor(e.currentTarget)}
				>
					<TranslateIcon />
				</IconButton>
			</Tooltip>
			<Menu
				id="language-menu"
				anchorEl={anchor}
				open={!!anchor}
				onClose={() => setAnchor(null)}
			>
				{(Object.keys(LANGUAGES) as Language[]).map((code) => (
					<MenuItem
						key={code}
						lang={code}
						selected={code === language}
						onClick={() => {
							setLanguage(code);
							setAnchor(null);
						}}
					>
						<ListItemIcon>
							{code === language && (
								<CheckIcon fontSize="small" />
							)}
						</ListItemIcon>
						<ListItemText>{LANGUAGES[code]}</ListItemText>
					</MenuItem>
				))}
			</Menu>
		</>
	);
}
