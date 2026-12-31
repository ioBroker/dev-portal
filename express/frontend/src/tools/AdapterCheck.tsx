import WarningIcon from "@mui/icons-material/Announcement";
import ErrorIcon from "@mui/icons-material/Cancel";
import CheckIcon from "@mui/icons-material/DoneOutlined";
import {
	Autocomplete,
	Button,
	CircularProgress,
	Divider,
	Grid,
	InputAdornment,
	Link,
	Paper,
	SxProps,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableRow,
	TextField,
	Theme,
	Typography,
} from "@mui/material";
import { OverridableComponent } from "@mui/material/OverridableComponent";
import { useEffect, useState } from "react";
import Chart from "react-google-charts";
import { useSearchParams } from "react-router";
import { useTranslation } from "../contexts/LanguageContext";
import { useUserToken } from "../contexts/UserContext";
import { GitHubComm } from "../lib/gitHub";
import { checkAdapter, CheckResult, getMyAdapterRepos } from "../lib/ioBroker";

export const iconStyles = {
	check: {
		color: "#00b200",
	},
	warning: {
		color: "#bf9100",
	},
	error: {
		color: "#bf0000",
	},
};

const sxDivider: SxProps = {
	marginTop: 1,
	marginBottom: 1,
};

export const sxTableIcon: SxProps<Theme> = {
	maxWidth: (theme) => theme.spacing(4),
};

type MessageType = keyof typeof iconStyles;

export class Message {
	public readonly text: string;

	constructor(
		public readonly type: MessageType,
		result: CheckResult | Error,
	) {
		if (result instanceof Error) {
			// JSON.stringify() would only return "{}"
			this.text = result.message;
		} else {
			this.text =
				typeof result === "string" ? result : JSON.stringify(result);
		}
	}
}

export function MessageIcon({ type }: { type: MessageType }) {
	let Icon: OverridableComponent<any>;
	switch (type) {
		case "check":
			Icon = CheckIcon;
			break;
		case "warning":
			Icon = WarningIcon;
			break;
		case "error":
			Icon = ErrorIcon;
			break;
		default:
			Icon = Typography;
			break;
	}

	return <Icon sx={{ color: iconStyles[type].color }} />;
}

export function MessageText({ message }: { message: string }) {
	// convert Markdown links to HTML links
	const linkRegex =
		/\[((?:[^[\]]|\[[^[\]]*\])*)\]\(([^()\s]+(?:\([^()]*\)[^()]*)*)\)/g;
	const parts = [];
	let lastIndex = 0;
	let match;
	while ((match = linkRegex.exec(message)) !== null) {
		if (match.index > lastIndex) {
			parts.push(message.substring(lastIndex, match.index));
		}
		parts.push(
			<Link key={parts.length} href={match[2]} target="_blank">
				{match[1]}
			</Link>,
		);
		lastIndex = match.index + match[0].length;
	}
	if (lastIndex < message.length) {
		parts.push(message.substring(lastIndex));
	}

	return parts;
}

export function AdapterCheck() {
	const token = useUserToken();
	const t = useTranslation();
	const [searchParams] = useSearchParams();
	const [repoNames, setRepoNames] = useState<string[]>([]);
	const [repoName, setRepoName] = useState("");
	const [branchNames, setBranchNames] = useState<string[]>([]);
	const [branchName, setBranchName] = useState("");
	const [busy, setBusy] = useState(false);
	const [messages, setMessages] = useState<Message[]>([]);
	useEffect(() => {
		const loadData = async () => {
			const repos = await getMyAdapterRepos(token);
			setRepoNames(repos.map((r) => r.full_name));
		};
		loadData().catch(console.error);
	}, [token]);

	const repo = searchParams.get("repo");
	useEffect(() => {
		if (repo) {
			setRepoName(repo);
		}
	}, [repo]);

	useEffect(() => {
		setBranchName("");
		setBranchNames([]);
		let cancelled = false;
		const loadBranches = async () => {
			const [owner, repo] = repoName.split("/");
			if (!owner || !repo) {
				return;
			}

			const gitHub = GitHubComm.forToken(token);
			const branches = await gitHub.getRepo(owner, repo).getBranches();
			if (!cancelled) {
				setBranchNames(
					branches
						.map((b) => b.name)
						.filter((b) => !b.startsWith("dependabot/")),
				);
			}
		};
		loadBranches().catch(console.error);

		return () => {
			cancelled = true;
		};
	}, [repoName, token]);

	const handleStartClick = async () => {
		setMessages([]);
		setBusy(true);
		try {
			const results = await checkAdapter(repoName, branchName);
			const messages = results.errors.map((c) => new Message("error", c));
			messages.push(
				...results.warnings.map((c) => new Message("warning", c)),
			);
			messages.push(
				...results.checks.map((c) => new Message("check", c)),
			);
			setMessages(messages);
		} catch (error: any) {
			setMessages([new Message("error", error)]);
		}
		setBusy(false);
	};

	const graphData = [
		[t("Result"), t("Count")],
		[t("Errors"), messages.filter((m) => m.type === "error").length],
		[t("Warnings"), messages.filter((m) => m.type === "warning").length],
		[t("OK"), messages.filter((m) => m.type === "check").length],
	];

	return (
		<>
			<Typography
				variant="h4"
				sx={{
					marginBottom: 1,
				}}
			>
				{t("Adapter Check")}
			</Typography>

			<Grid container spacing={1} sx={{ alignItems: "center" }}>
				<Grid>
					<Autocomplete
						freeSolo
						disabled={busy}
						options={repoNames}
						getOptionLabel={(option) => option}
						sx={{ width: 500 }}
						inputValue={repoName}
						onInputChange={(_e, value) => setRepoName(value)}
						renderInput={(params) => (
							<TextField
								{...params}
								label="Adapter"
								variant="outlined"
								slotProps={{
									...params.slotProps,
									input: {
										...params.slotProps.input,
										startAdornment: (
											<InputAdornment position="start">
												https://github.com/
											</InputAdornment>
										),
									},
								}}
							/>
						)}
					/>
				</Grid>
				<Grid>
					<Autocomplete
						freeSolo
						disabled={busy || !repoName}
						options={branchNames}
						getOptionLabel={(option) => option}
						sx={{ width: 170 }}
						inputValue={branchName}
						onInputChange={(_e, value) => setBranchName(value)}
						renderInput={(params) => (
							<TextField
								{...params}
								label={t("Branch (optional)")}
								variant="outlined"
							/>
						)}
					/>
				</Grid>
				<Grid>
					<Button
						variant="contained"
						color="primary"
						disabled={!repoName || busy}
						onClick={handleStartClick}
					>
						{t("Start Check")}
					</Button>
				</Grid>
			</Grid>

			{busy && (
				<>
					<Divider sx={sxDivider} />
					<Typography variant="h5">
						<CircularProgress /> {t("Checking %s...", repoName)}
					</Typography>
				</>
			)}

			{messages.length > 0 && (
				<>
					<Divider sx={sxDivider} />
					<Paper sx={{ marginBottom: 1 }}>
						<Chart
							width="400px"
							height="200px"
							chartType="PieChart"
							loader={<CircularProgress size="200px" />}
							data={graphData}
							options={{
								is3D: true,
								backgroundColor: "transparent",
								colors: [
									iconStyles.error.color,
									iconStyles.warning.color,
									iconStyles.check.color,
								],
							}}
						/>
					</Paper>
					<TableContainer component={Paper}>
						<Table size="small">
							<TableBody>
								{messages.map((message, i) => (
									<TableRow key={i}>
										<TableCell scope="row" sx={sxTableIcon}>
											<MessageIcon type={message.type} />
										</TableCell>
										<TableCell>
											<MessageText
												message={message.text}
											/>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</TableContainer>
				</>
			)}
		</>
	);
}
