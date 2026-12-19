import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import {
	alpha,
	Box,
	Card,
	darken,
	IconButton,
	lighten,
	Rating,
	Theme,
	Tooltip,
	Typography,
} from "@mui/material";
import {
	type JSX,
	Fragment,
	KeyboardEvent,
	MouseEvent,
	ReactNode,
	useEffect,
	useState,
} from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "../../contexts/LanguageContext";
import { Rating as IoBrokerRating } from "../../../../backend/src/global/iobroker";
import { CloseIcon, FavoriteIcon, NotFavoriteIcon } from "../Icons";

export interface DashboardCardProps {
	title: string;
	/** Picture shown in the icon tile, e.g. the icon of an adapter */
	img?: string;
	/** Let the picture fill the whole icon tile (for photos) instead of fitting into it */
	imgCover?: boolean;
	/** Icon shown in the icon tile when there is no picture */
	icon?: ReactNode;
	/** Background of the icon tile (e.g. a brand color); the icon is then drawn in white */
	color?: string;
	badges?: Record<string, string>;
	rating?: IoBrokerRating;
	text: string;
	buttons?: JSX.Element[];
	to?: string;
	url?: string;
	onClick?: () => void;
	onClose?: () => void;
	liked?: boolean;
	onLikeChanged?: (liked: boolean) => void;
}

/**
 * Tone of a card that lies on a paper colored section, the same as the tiles of the intro page in Admin 8:
 * with the plain paper color the cards would melt into the section.
 */
export function raisedCardStyle(theme: Theme) {
	return {
		backgroundColor:
			theme.palette.mode === "dark"
				? lighten(theme.palette.background.paper, 0.08)
				: darken(theme.palette.background.paper, 0.03),
		border: "1px solid",
		borderColor: theme.palette.divider,
		// the elevation overlay of the dark theme would lighten the card on top of the tone
		backgroundImage: "none",
		borderRadius: "12px",
	};
}

const CORNER_BUTTON_WIDTH = 30;

function CardIcon({
	img,
	imgCover,
	icon,
	color,
}: Pick<DashboardCardProps, "img" | "imgCover" | "icon" | "color">) {
	// a picture that does not load (e.g. a missing adapter icon) falls back to the icon
	const [failed, setFailed] = useState(false);
	useEffect(() => setFailed(false), [img]);

	return (
		<Box
			sx={(theme) => ({
				width: 56,
				height: 56,
				flex: "0 0 auto",
				borderRadius: "14px",
				display: "flex",
				alignItems: "center",
				justifyContent: "center",
				overflow: "hidden",
				color: color ? "#fff" : theme.palette.primary.main,
				backgroundColor:
					color ??
					alpha(
						theme.palette.primary.main,
						theme.palette.mode === "dark" ? 0.16 : 0.1,
					),
				"& svg": { fontSize: 30 },
			})}
		>
			{img && !failed ? (
				<Box
					component="img"
					src={img}
					alt=""
					onError={() => setFailed(true)}
					sx={
						imgCover
							? {
									width: "100%",
									height: "100%",
									objectFit: "cover",
								}
							: { width: 40, height: 40, objectFit: "contain" }
					}
				/>
			) : (
				icon
			)}
		</Box>
	);
}

export function DashboardCard({
	title,
	img,
	imgCover,
	icon,
	color,
	badges,
	rating,
	text,
	buttons,
	to,
	url,
	onClick,
	onClose,
	liked,
	onLikeChanged,
}: DashboardCardProps) {
	const navigate = useNavigate();
	const t = useTranslation();
	const handleCardClick = to
		? () => navigate(to)
		: url
			? () => window.open(url, "_blank")
			: onClick;
	const cornerButtons = (liked !== undefined ? 1 : 0) + (onClose ? 1 : 0);
	// the buttons in the corner (and the launch arrow) must not cover the title
	const titlePadding = `${Math.max(cornerButtons * CORNER_BUTTON_WIDTH, handleCardClick ? 20 : 0)}px`;
	const stop = (e: MouseEvent) => e.stopPropagation();

	return (
		<Card
			elevation={0}
			onClick={handleCardClick}
			role={handleCardClick ? "link" : undefined}
			tabIndex={handleCardClick ? 0 : undefined}
			onKeyDown={
				handleCardClick
					? (e: KeyboardEvent) => {
							if (
								e.key === "Enter" &&
								e.target === e.currentTarget
							) {
								handleCardClick();
							}
						}
					: undefined
			}
			sx={(theme) => ({
				...raisedCardStyle(theme),
				height: "100%",
				display: "flex",
				flexDirection: "column",
				gap: 1.5,
				p: 2,
				position: "relative",
				transition: "border-color 0.15s, background-color 0.15s",
				"@media (prefers-reduced-motion: reduce)": {
					transition: "none",
				},
				...(handleCardClick && {
					cursor: "pointer",
					"&:hover, &:focus-visible": {
						borderColor: alpha(theme.palette.primary.main, 0.6),
						outline: "none",
					},
					"&:hover .card-launch, &:focus-visible .card-launch": {
						opacity: 1,
					},
				}),
			})}
		>
			<Box
				sx={{
					position: "absolute",
					top: 8,
					right: 8,
					display: "flex",
					alignItems: "center",
				}}
				onClick={stop}
			>
				{liked !== undefined && (
					<Tooltip
						title={
							liked
								? t("Remove from favorites")
								: t("Add to favorites")
						}
					>
						<IconButton
							size="small"
							onClick={() => onLikeChanged?.(!liked)}
						>
							{liked ? (
								<FavoriteIcon color="error" fontSize="small" />
							) : (
								<NotFavoriteIcon fontSize="small" />
							)}
						</IconButton>
					</Tooltip>
				)}
				{onClose && (
					<Tooltip title={t("Remove")}>
						<IconButton size="small" onClick={onClose}>
							<CloseIcon fontSize="small" />
						</IconButton>
					</Tooltip>
				)}
				{!cornerButtons && handleCardClick && (
					<Box
						className="card-launch"
						sx={(theme) => ({
							display: "flex",
							p: "4px",
							opacity: 0,
							color: theme.palette.text.secondary,
							transition: "opacity 0.15s",
							"@media (prefers-reduced-motion: reduce)": {
								transition: "none",
							},
							"& svg": { fontSize: 17 },
						})}
					>
						{url && !to ? <OpenInNewIcon /> : <ChevronRightIcon />}
					</Box>
				)}
			</Box>

			<Box
				sx={{ display: "flex", alignItems: "flex-start", gap: "14px" }}
			>
				{(img || icon) && (
					<CardIcon
						img={img}
						imgCover={imgCover}
						icon={icon}
						color={color}
					/>
				)}
				<Box
					sx={{
						minWidth: 0,
						flex: 1,
						display: "flex",
						flexDirection: "column",
						gap: "6px",
						pr: titlePadding,
					}}
				>
					<Typography
						component="h3"
						sx={{
							fontSize: "0.98rem",
							fontWeight: 600,
							lineHeight: 1.25,
							display: "-webkit-box",
							WebkitBoxOrient: "vertical",
							WebkitLineClamp: 2,
							overflow: "hidden",
							overflowWrap: "break-word",
						}}
					>
						{title}
					</Typography>
					{badges && (
						<Box
							sx={{
								display: "flex",
								flexWrap: "wrap",
								gap: "4px",
							}}
						>
							{Object.keys(badges).map((name) => (
								<Box
									key={name}
									component="img"
									src={badges[name]}
									alt={name}
									sx={{ height: 20, display: "block" }}
								/>
							))}
						</Box>
					)}
					{rating && (
						<Box
							sx={{
								display: "flex",
								alignItems: "center",
								gap: 0.5,
								fontSize: "0.78rem",
								color: "text.secondary",
							}}
						>
							<Rating
								size="small"
								value={rating.r}
								precision={0.1}
								readOnly
							/>
							({rating.c})
						</Box>
					)}
				</Box>
			</Box>

			<Box
				sx={{
					flexGrow: 1,
					fontSize: "0.82rem",
					lineHeight: 1.5,
					color: "text.secondary",
					overflowWrap: "anywhere",
				}}
			>
				{text.split("\n").map((t, i) => (
					<Box key={i} component="p" sx={{ m: 0 }}>
						{t.trim() || "\u00a0"}
					</Box>
				))}
			</Box>

			{buttons && buttons.length > 0 && (
				<Box
					onClick={stop}
					sx={{
						display: "flex",
						flexWrap: "wrap",
						alignItems: "center",
						gap: 0.5,
						mx: -1,
						mb: -1,
					}}
				>
					{buttons.map((b, i) => (
						<Fragment key={i}>{b}</Fragment>
					))}
				</Box>
			)}
		</Card>
	);
}
