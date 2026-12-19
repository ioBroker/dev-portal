import {
	Divider,
	LinearProgress,
	List,
	ListItem,
	ListItemAvatar,
	ListItemText,
	Paper,
	Rating,
	SxProps,
	Theme,
	Tooltip,
	Typography,
} from "@mui/material";
import { Fragment, useEffect, useState } from "react";
import {
	Rating as IoBrokerRating,
	RatingComment,
} from "../../../../backend/src/global/iobroker";
import { useAdapterContext } from "../../contexts/AdapterContext";
import { useLanguage, useTranslation } from "../../contexts/LanguageContext";
import { getAdapterRatings, getAllRatings } from "../../lib/ioBroker";

const sxList: SxProps<Theme> = {
	width: "100%",
};
const sxAvatar: SxProps<Theme> = {
	paddingRight: 2,
};

function GlobalRating(props: { title: string; rating: IoBrokerRating }) {
	const { title, rating } = props;
	const t = useTranslation();
	return (
		<ListItem>
			<ListItemAvatar>
				<Tooltip title={t("Rating: %s", rating.r)}>
					<Typography sx={sxAvatar}>
						<Rating
							size="large"
							value={rating.r}
							precision={0.1}
							readOnly
						/>
					</Typography>
				</Tooltip>
			</ListItemAvatar>
			<ListItemText
				primary={<Typography variant="h5">{title}</Typography>}
				secondary={
					rating.c === 1 ? t("1 rating") : t("%s ratings", rating.c)
				}
			/>
		</ListItem>
	);
}

export function AdapterRatings() {
	const { name } = useAdapterContext();
	const { language, t } = useLanguage();
	const [overallRating, setOverallRating] = useState<IoBrokerRating>();
	const [currentRating, setCurrentRating] = useState<
		IoBrokerRating & { version: string }
	>();
	const [comments, setComments] = useState<RatingComment[]>();

	useEffect(() => {
		const loadRatings = async () => {
			try {
				const [allRatings, adapterRatings] = await Promise.all([
					getAllRatings(),
					getAdapterRatings(name),
				]);
				const myRatings = allRatings[name];
				if (myRatings) {
					setOverallRating(myRatings.rating);
					const version = Object.keys(myRatings).find(
						(k) => k !== "rating",
					);
					if (version) {
						setCurrentRating({ ...myRatings[version], version });
					}
				}

				setComments(adapterRatings.comments.reverse());
			} catch (error) {
				setComments([]);
				throw error;
			}
		};
		loadRatings().catch(console.error);
	}, [name]);

	return (
		<>
			<Paper
				sx={{ marginBottom: 1 }}
				hidden={!currentRating && !overallRating}
			>
				<List sx={sxList}>
					{currentRating && (
						<>
							<GlobalRating
								title={t("Version %s", currentRating.version)}
								rating={currentRating}
							/>
							<Divider variant="middle" component="li" />
						</>
					)}
					{overallRating && (
						<GlobalRating
							title={t("Overall")}
							rating={overallRating}
						/>
					)}
				</List>
			</Paper>
			<Paper hidden={comments?.length === 0}>
				<List sx={sxList}>
					{!comments && (
						<ListItem>
							<ListItemText primary={<LinearProgress />} />
						</ListItem>
					)}
					{comments &&
						comments.map((c, i) => (
							<Fragment key={c.ts}>
								{!!i && (
									<Divider variant="middle" component="li" />
								)}
								<ListItem alignItems="flex-start">
									<ListItemAvatar>
										<Typography>
											<Rating
												sx={sxAvatar}
												value={c.rating}
												readOnly
											/>
										</Typography>
									</ListItemAvatar>
									<ListItemText
										primary={c.comment}
										secondary={`${new Date(
											c.ts,
										).toLocaleString(language)} / v${
											c.version
										}`}
									/>
								</ListItem>
							</Fragment>
						))}
				</List>
			</Paper>
		</>
	);
}
