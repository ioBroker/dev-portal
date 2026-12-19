import { default as AddIcon } from "@mui/icons-material/Add";
import { default as ChecklistIcon } from "@mui/icons-material/Checklist";
import { default as DeleteIcon } from "@mui/icons-material/Delete";
import { default as FilterIcon } from "@mui/icons-material/FilterAlt";
import {
	Autocomplete,
	Badge,
	Box,
	Button,
	Card,
	CardContent,
	Checkbox,
	Chip,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	FormControlLabel,
	Grid,
	IconButton,
	Menu,
	MenuItem,
	Switch,
	TextField,
	Typography,
} from "@mui/material";
import axios from "axios";
import { Fragment, useEffect, useMemo, useState } from "react";
import Chart from "react-google-charts";
import { useSearchParams } from "react-router";
import { CardGrid } from "../../components/dashboard/CardGrid";
import { useTranslation } from "../../contexts/LanguageContext";
import { useUserToken } from "../../contexts/UserContext";
import { getApiUrl } from "../../lib/utils";

type GraphData = [string, string | number][];
type StatisticsData = {
	name: string;
	data: GraphData;
};

type StatisticsResponse = {
	total: number;
	statistics: Record<string, Record<string, number>>;
};

// the sections, titles and descriptions are translated when shown
const allStats: {
	section: string;
	stats: { name: string; title: string; description: string }[];
}[] = [
	{
		section: "Repository",
		stats: [
			{
				name: "owner",
				title: "GitHub Repository Owner",
				description: "The owner of the GitHub repository",
			},
			{
				name: "publishState",
				title: "Published to",
				description:
					"Where the adapter is published: GitHub (not published), npm (only on npm), latest (ioBroker latest repository) or stable (ioBroker stable repository)",
			},
		],
	},
	{
		section: "io-package.json",
		stats: [
			{
				name: "mode",
				title: "Adapter Mode",
				description: "The mode of the adapter (daemon, schedule, etc.)",
			},
			{
				name: "type",
				title: "Adapter Type",
				description:
					"The type of the adapter (energy, iot-system, etc.)",
			},
			{
				name: "compact",
				title: "Supports Compact Mode",
				description: "Whether the adapter supports compact mode or not",
			},
			{
				name: "connectionType",
				title: "Connection Type",
				description:
					"The connection type of the adapter (cloud, local, etc.)",
			},
			{
				name: "dataSource",
				title: "Data Source",
				description:
					"The data source of the adapter (poll, push, etc.)",
			},
			{
				name: "tier",
				title: "Adapter Tier",
				description: "The tier number of the adapter (1-3)",
			},
			{
				name: "deviceManager",
				title: "Device Manager Support",
				description: "Whether the adapter supports device manager",
			},
			{
				name: "adminUiConfig",
				title: "Admin Config UI",
				description:
					"Technology used for the admin configuration UI (JSON, materialize, etc.)",
			},
			{
				name: "adminUiTab",
				title: "Admin Tab UI",
				description:
					"Technology used for the admin tab UI (JSON, materialize, etc.)",
			},
			{
				name: "depJsController",
				title: "js-controller Dependency",
				description:
					"The version of js-controller the adapter depends on",
			},
			{
				name: "depAdmin",
				title: "Admin Dependency",
				description: "The version of admin the adapter depends on",
			},
		],
	},
	{
		section: "create-adapter",
		stats: [
			{
				name: "language",
				title: "Programming Language",
				description:
					"The programming language used when creating the adapter (JavaScript, TypeScript, etc.)",
			},
			{
				name: "nodeVersion",
				title: "Node.js Version",
				description:
					"The minimal Node.js version the adapter was targeting upon creation",
			},
			{
				name: "creatorVersion",
				title: "Creator Version",
				description: "The version of the create-adapter tool used.",
			},
			{
				name: "target",
				title: "Adapter Target",
				description:
					"How the adapter was created: GitHub (using DevPortal), directory (local execution), zip (downloaded zip file from DevPortal).",
			},
			{
				name: "connectionIndicator",
				title: "Connection Indicator",
				description:
					"Whether the adapter had a connection indicator upon creation",
			},
			{
				name: "dependabot",
				title: "Dependabot Enabled",
				description:
					"Whether Dependabot was enabled for the adapter upon creation",
			},
			{
				name: "releaseScript",
				title: "Use Release Script",
				description:
					"Whether the adapter used the release script upon creation",
			},
			{
				name: "quotes",
				title: "Quotes Style",
				description:
					"The style of quotes used in the code (single, double, etc.)",
			},
			{
				name: "indentation",
				title: "Indentation Style",
				description:
					"The style of indentation used in the code (spaces, tabs, etc.)",
			},
		],
	},
];

const defaultStats = [
	"owner",
	"mode",
	"type",
	"adminUiConfig",
	"language",
	"nodeVersion",
];

export function RepoStatistics() {
	const t = useTranslation();
	const [searchParams, setSearchParams] = useSearchParams();
	const [statistics, setStatistics] = useState<
		Record<string, StatisticsData[]>
	>({ Loading: [] });
	const [total, setTotal] = useState<number>();
	const [chooseStatsOpen, setChooseStatsOpen] = useState(false);
	const [filtersOpen, setFiltersOpen] = useState(false);
	const [includeUnknown, setIncludeUnknown] = useState(false);

	// ensure user is logged in
	useUserToken();

	const selectedFilters = useMemo(
		() => [...searchParams.entries()].filter(([k]) => k !== "stats"),
		[searchParams],
	);

	useEffect(() => {
		const loadStatistics = async () => {
			setStatistics({ Loading: [] });
			const selectedStats = getStatsFromSearchParams(searchParams).filter(
				// stats that are used as filter can't be shown
				(stat) => !searchParams.has(stat),
			);
			const params = new URLSearchParams(searchParams);
			params.set("stats", selectedStats.join(","));
			const { data } = await axios.get<StatisticsResponse>(
				getApiUrl(`statistics?${params}`),
			);
			setTotal(data.total);
			const statistics = Object.entries(data.statistics).map(
				([title, stat]) => {
					const valueCounts = Object.entries(stat).map(
						([value, count]) =>
							[value, count] satisfies [string, number],
					);
					valueCounts.sort((a, b) => b[1] - a[1]);
					const data: GraphData = [
						["Value", "Count"],
						...valueCounts,
					];
					return { title, data };
				},
			);
			setStatistics({
				...allStats
					.filter(({ stats }) =>
						stats.some((stat) => selectedStats.includes(stat.name)),
					)
					.reduce(
						(acc, { section, stats }) => {
							const add = stats
								.filter(({ name }) =>
									selectedStats.includes(name),
								)
								.map(({ name }) => ({
									name,
									data: addUnknown(
										statistics.find((s) => s.title === name)
											?.data ?? [],
										includeUnknown ? data.total : undefined,
									),
								}))
								.filter(({ data }) => data.length);
							if (add.length > 0) {
								acc[section] = add;
							}
							return acc;
						},
						{} as Record<string, StatisticsData[]>,
					),
			});
		};
		loadStatistics().catch(console.error);
	}, [searchParams, includeUnknown]);

	return (
		<>
			<Box
				sx={{
					display: "flex",
				}}
			>
				<Typography
					variant="h4"
					sx={{
						marginBottom: 1,
						flex: 1,
					}}
				>
					{t("Repository Statistics")}
				</Typography>
				<IconButton
					onClick={() => setFiltersOpen(true)}
					aria-label={t("Filter Statistics to Display")}
				>
					<Badge
						badgeContent={
							[...searchParams.entries()].filter(
								([k]) => k !== "stats",
							).length
						}
						color="primary"
					>
						<FilterIcon />
					</Badge>
				</IconButton>
				{filtersOpen && (
					<FilterDialog onClose={() => setFiltersOpen(false)} open />
				)}
				<IconButton
					onClick={() => setChooseStatsOpen(true)}
					aria-label={t("Select Statistics to Display")}
				>
					<Badge
						badgeContent={
							getStatsFromSearchParams(searchParams).length
						}
						color="primary"
					>
						<ChecklistIcon />
					</Badge>
				</IconButton>
				{chooseStatsOpen && (
					<ChooseStatsDialog
						onClose={() => setChooseStatsOpen(false)}
						open
					/>
				)}
			</Box>
			<Box>
				{selectedFilters.map(([key, value]) => (
					<Chip
						key={key}
						label={`${t(getStatTitle(key))}: ${value}`}
						sx={{ marginRight: 1, marginBottom: 1 }}
						icon={<FilterIcon />}
						onDelete={() => {
							const params = new URLSearchParams(searchParams);
							params.delete(key);
							setSearchParams(params);
						}}
					/>
				))}
			</Box>
			<Box sx={{ marginBottom: 1 }}>
				{total !== undefined && (
					<Typography>
						{selectedFilters.length
							? t("Found: %s GitHub repositories", total)
							: t("Total: %s GitHub repositories", total)}
					</Typography>
				)}
			</Box>
			<FormControlLabel
				control={
					<Switch
						checked={includeUnknown}
						onChange={(e) => setIncludeUnknown(e.target.checked)}
					/>
				}
				label={t("Include unknown")}
			/>
			{Object.entries(statistics).map(([section, stats]) => (
				<Fragment key={section}>
					<Typography
						variant="h6"
						sx={{
							marginBottom: 1,
						}}
					>
						{t(section)}
					</Typography>
					<CardGrid>
						{stats.map(({ name, data }) => (
							<StatisticsCard
								key={name}
								name={name}
								data={data}
							/>
						))}
					</CardGrid>
				</Fragment>
			))}
		</>
	);
}

const UNKNOWN_VALUE = "<unknown>";

function addUnknown(data: GraphData, totalCount?: number): GraphData {
	if (totalCount === undefined) {
		return data;
	}
	const knownCount = data
		.slice(1)
		.reduce(
			(acc, [, count]) => acc + (typeof count === "number" ? count : 0),
			0,
		);
	const unknownCount = totalCount - knownCount;
	if (unknownCount <= 0) {
		return data;
	}
	return [...data, [UNKNOWN_VALUE, unknownCount]];
}

function StatisticsCard({ name, data }: { name: string; data: GraphData }) {
	const t = useTranslation();
	const stat = useMemo(() => getStat(name), [name]);
	// the header row is shown in the tooltips of the chart
	const translatedData: GraphData = [
		[t("Value"), t("Count")],
		...data
			.slice(1)
			.map(
				([value, count]) =>
					[
						value === UNKNOWN_VALUE ? t(UNKNOWN_VALUE) : value,
						count,
					] satisfies GraphData[number],
			),
	];
	return (
		<Card
			key={name}
			sx={{
				height: "100%",
				display: "flex",
				flexDirection: "column",
			}}
			raised={true}
		>
			<Box>
				<Chart
					width="100%"
					height="200px"
					chartType="PieChart"
					data={translatedData}
					options={{
						is3D: true,
						backgroundColor: "transparent",
						sliceVisibilityThreshold: 0.01,
						chartArea: {
							top: 8,
							left: 8,
							right: 8,
							bottom: 8,
						},
					}}
				/>
			</Box>
			<CardContent
				sx={{
					flexGrow: 1,
				}}
			>
				<Typography gutterBottom variant="h6" component="h2">
					{stat && t(stat.title)}
				</Typography>
				<Typography>{stat && t(stat.description)}</Typography>
			</CardContent>
		</Card>
	);
}

function ChooseStatsDialog({
	open,
	onClose,
}: {
	open: boolean;
	onClose: () => void;
}) {
	const t = useTranslation();
	const [searchParams, setSearchParams] = useSearchParams();

	const [selectedStats, setSelectedStats] = useState(() =>
		getStatsFromSearchParams(searchParams),
	);

	const onStatChange = (stat: string, checked: boolean) => {
		if (checked) {
			setSelectedStats((prev) => [...prev, stat]);
		} else {
			setSelectedStats((prev) => prev.filter((s) => s !== stat));
		}
	};

	const onOk = () => {
		const params = new URLSearchParams(searchParams);
		params.set("stats", selectedStats.join(","));
		setSearchParams(params);
		onClose();
	};

	return (
		<Dialog
			open={!!open}
			onClose={() => onClose()}
			aria-labelledby="dialog-title"
			fullWidth
			maxWidth="md"
		>
			<DialogTitle id="dialog-title">
				{t("Select Statistics to Display")}
			</DialogTitle>
			<DialogContent>
				<Grid container spacing={2}>
					{allStats.map(({ section, stats }) => (
						<Grid
							size={{
								xs: 12,
								md: 4,
							}}
							key={section}
						>
							<Typography variant="h6">{t(section)}</Typography>
							{stats.map(({ name, title }) => (
								<Box key={name}>
									<FormControlLabel
										control={
											<Checkbox
												checked={selectedStats.includes(
													name,
												)}
												onChange={(_, checked) =>
													onStatChange(name, checked)
												}
											/>
										}
										label={t(title)}
									/>
								</Box>
							))}
						</Grid>
					))}
				</Grid>
			</DialogContent>
			<DialogActions>
				<Button onClick={() => onClose()} color="primary">
					{t("Cancel")}
				</Button>
				<Button onClick={onOk} color="primary">
					{t("OK")}
				</Button>
			</DialogActions>
		</Dialog>
	);
}

function getStatsFromSearchParams(searchParams: URLSearchParams): string[] {
	return searchParams.get("stats")?.split(",") ?? defaultStats;
}

function getStatTitle(key: string): string {
	return getStat(key)?.title ?? key;
}

function getStat(key: string) {
	for (const stat of allStats.flatMap((s) => s.stats)) {
		if (stat.name === key) {
			return stat;
		}
	}
}

function FilterDialog({
	open,
	onClose,
}: {
	open: boolean;
	onClose: () => void;
}) {
	const t = useTranslation();
	const [searchParams, setSearchParams] = useSearchParams();

	const [filters, setFilters] = useState(() =>
		[...searchParams.entries()]
			.filter(([key]) => key !== "stats")
			.map(([key, value]: [string, string]) => ({
				key,
				value,
			})),
	);

	const onOk = () => {
		const params = new URLSearchParams(
			filters.map((f) => [f.key, f.value]),
		);
		if (searchParams.has("stats")) {
			params.set("stats", searchParams.get("stats")!);
		}
		setSearchParams(params);
		onClose();
	};

	const onAddFilter = (name: string) => {
		setFilters((prev) => [...prev, { key: name, value: "" }]);
	};

	return (
		<Dialog
			open={!!open}
			onClose={() => onClose()}
			aria-labelledby="dialog-title"
			fullWidth
			maxWidth="sm"
		>
			<DialogTitle id="dialog-title">
				{t("Filter Statistics to Display")}
			</DialogTitle>
			<DialogContent>
				{filters.map((filter) => (
					<StatisticsFilter
						key={filter.key}
						name={filter.key}
						value={filter.value}
						onChange={(value) =>
							setFilters((prev) =>
								prev.map((f) =>
									f.key === filter.key ? { ...f, value } : f,
								),
							)
						}
						onDelete={() =>
							setFilters((prev) =>
								prev.filter((f) => f.key !== filter.key),
							)
						}
					/>
				))}
				<Box>
					<AddFilterButton
						onAddFilter={onAddFilter}
						filters={filters}
					/>
				</Box>
			</DialogContent>
			<DialogActions>
				<Button onClick={() => onClose()} color="primary">
					{t("Cancel")}
				</Button>
				<Button
					onClick={onOk}
					color="primary"
					disabled={filters.some(({ value }) => !value)}
				>
					{t("OK")}
				</Button>
			</DialogActions>
		</Dialog>
	);
}

function StatisticsFilter({
	name,
	value,
	onChange,
	onDelete,
}: {
	name: string;
	value: string;
	onChange: (value: string) => void;
	onDelete: () => void;
}) {
	const t = useTranslation();
	const stat = useMemo(() => getStat(name), [name]);

	const [options, setOptions] = useState<string[]>();

	useEffect(() => {
		const loadOptions = async () => {
			const { data } = await axios.get<StatisticsResponse>(
				getApiUrl(`statistics?stats=${name}`),
			);
			const stat = data.statistics[name];
			setOptions(Object.keys(stat ?? {}).sort());
		};
		loadOptions().catch(console.error);
	}, [name]);

	return (
		<Box sx={{ marginBottom: 1, marginTop: 1, display: "flex" }}>
			<Autocomplete
				key={name}
				sx={{ flex: 1 }}
				options={options ?? []}
				value={value || ""}
				onChange={(_, value) => onChange(value ?? "")}
				renderInput={(params) => (
					<TextField
						{...params}
						label={stat && t(stat.title)}
						helperText={stat && t(stat.description)}
						size="small"
					/>
				)}
				loading={!options}
				disableClearable
				autoHighlight
			/>
			<IconButton
				onClick={onDelete}
				aria-label={t("Delete")}
				sx={{
					alignSelf: "start",
				}}
			>
				<DeleteIcon />
			</IconButton>
		</Box>
	);
}

function AddFilterButton({
	onAddFilter,
	filters,
}: {
	onAddFilter: (name: string) => void;
	filters: { key: string; value: string }[];
}) {
	const t = useTranslation();
	const [menuAnchor, setMenuAnchor] = useState<HTMLElement>();

	const onMenuClick = (event: React.MouseEvent<HTMLButtonElement>) => {
		setMenuAnchor(event.currentTarget);
	};

	const onMenuClose = () => {
		setMenuAnchor(undefined);
	};

	return (
		<>
			<Button
				variant="outlined"
				startIcon={<AddIcon />}
				onClick={onMenuClick}
			>
				{t("Filter")}
			</Button>
			<Menu
				anchorEl={menuAnchor}
				open={!!menuAnchor}
				onClose={onMenuClose}
			>
				{allStats.map(({ section, stats }) => (
					<Fragment key={section}>
						<MenuItem
							sx={{
								fontStyle: "italic",
							}}
							disabled
						>
							{t(section)}
						</MenuItem>
						{stats.map(({ name, title }) => (
							<MenuItem
								key={name}
								onClick={() => {
									onMenuClose();
									onAddFilter(name);
								}}
								disabled={filters.some(
									({ key }) => key === name,
								)}
								sx={{ ml: 2 }}
								dense
							>
								{t(title)}
							</MenuItem>
						))}
					</Fragment>
				))}
			</Menu>
		</>
	);
}
