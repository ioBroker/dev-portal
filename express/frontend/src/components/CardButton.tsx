import type { JSX } from "react";
import { Button, IconButton } from "@mui/material";
import { Link } from "react-router";

export interface CardButtonProps {
	text?: string;
	icon?: JSX.Element;
	to?: string;
	url?: string;
	onClick?: () => void;
}

export function CardButton<T extends CardButtonProps>(props: T) {
	const { text, icon, to, url, onClick, ...additionalProps } = props;
	const buttonProps: {
		component?: any;
		to?: string;
		href?: string;
		target?: string;
		onClick?: () => void;
	} = {};
	if (to) {
		buttonProps.component = Link;
		buttonProps.to = to;
	} else if (url) {
		buttonProps.href = url;
		buttonProps.target = "_blank";
	} else {
		buttonProps.onClick = onClick;
	}
	return (
		<>
			{text && (
				<Button
					size="small"
					color="primary"
					sx={{ textTransform: "none", fontWeight: 600 }}
					{...buttonProps}
					{...additionalProps}
				>
					{text}
				</Button>
			)}
			{!text && icon && (
				<IconButton
					size="small"
					color="primary"
					{...buttonProps}
					{...additionalProps}
				>
					{icon}
				</IconButton>
			)}
		</>
	);
}
