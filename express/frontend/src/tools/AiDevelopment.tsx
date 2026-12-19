import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import {
	Alert,
	Box,
	Button,
	IconButton,
	Link,
	Paper,
	Stack,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableRow,
	Tooltip,
	Typography,
} from "@mui/material";
import { type ReactNode, useState } from "react";
import { interpolate, useTranslation } from "../contexts/LanguageContext";

const RAG_URL = "https://rag.iobroker.net/mcp";
const GUIDE_URL = "https://iobroker.github.io/ai-knowledge/";
const KNOWLEDGE_URL = "https://github.com/ioBroker/ai-knowledge";

// stays English in every language of the interface: it goes into the repository of the adapter
const AGENTS_SNIPPET = `Before you write or change ioBroker adapter code, search the ioBroker RAG
(MCP server ${RAG_URL}) for the API, the templates and the
rules of the repository checker. When you verified something the documentation
does not say, offer a pull request to ${KNOWLEDGE_URL}.`;

// the texts are translated when shown
const TOOLS = [
	{
		name: "search_adapter_development",
		text: "Only what adapter developers need: the developer documentation, the templates of the Adapter Creator, ioBroker.example, @iobroker/testing, the rules of the repository checker and reviewed community knowledge.",
	},
	{
		name: "search_iobroker_docs",
		text: "Everything: the documentation of ioBroker and of the adapters, and the source code. For questions about using ioBroker, scripts, objects and states.",
	},
	{
		name: "propose_knowledge",
		text: "Proposes a new entry for the knowledge base. Needs a write token from the maintainers.",
	},
];

/** A block of code or text with a button that copies it */
function CodeBlock({ code }: { code: string }) {
	const t = useTranslation();
	const [copied, setCopied] = useState(false);
	const copy = () => {
		navigator.clipboard
			.writeText(code)
			.then(() => {
				setCopied(true);
				setTimeout(() => setCopied(false), 2000);
			})
			.catch(console.error);
	};
	return (
		<Box
			sx={{
				position: "relative",
				my: 1,
				borderRadius: 1,
				backgroundColor: (theme) => theme.palette.action.hover,
			}}
		>
			<Box
				component="pre"
				sx={{
					m: 0,
					p: 1.5,
					pr: 6,
					// wrap long commands on small screens instead of scrolling; the copy button copies them whole
					whiteSpace: "pre-wrap",
					overflowWrap: "anywhere",
					fontFamily: "monospace",
					fontSize: "0.875rem",
				}}
			>
				{code}
			</Box>
			<Tooltip title={copied ? t("Copied") : t("Copy")}>
				<IconButton
					size="small"
					onClick={copy}
					aria-label={t("Copy")}
					sx={{ position: "absolute", top: 6, right: 6 }}
				>
					<ContentCopyIcon fontSize="small" />
				</IconButton>
			</Tooltip>
		</Box>
	);
}

function Section({ title, children }: { title: string; children: ReactNode }) {
	return (
		<Paper sx={{ p: { xs: 2, sm: 3 } }}>
			<Typography variant="h5" gutterBottom>
				{title}
			</Typography>
			{children}
		</Paper>
	);
}

function ExternalLink({
	href,
	children,
}: {
	href: string;
	children: ReactNode;
}) {
	return (
		<Link href={href} target="_blank" rel="noopener noreferrer">
			{children}
		</Link>
	);
}

function Code({ children }: { children: ReactNode }) {
	return (
		<Box
			component="code"
			sx={{
				px: 0.5,
				borderRadius: 0.5,
				fontFamily: "monospace",
				backgroundColor: (theme) => theme.palette.action.hover,
			}}
		>
			{children}
		</Box>
	);
}

export function AiDevelopment() {
	const t = useTranslation();
	return (
		<Stack spacing={3} sx={{ maxWidth: 1000 }}>
			<Box>
				<Typography variant="h4" gutterBottom>
					{t("AI Development")}
				</Typography>
				<Typography>
					{t(
						"Language models know ioBroker only from their training data, and that is often outdated: old APIs, adapters that are no longer maintained, settings that moved. The ioBroker RAG server searches the current sources instead and hands your AI assistant the matching passages, each with the file it comes from.",
					)}
				</Typography>
			</Box>

			<Section title={t("The ioBroker RAG server")}>
				<Typography>
					{t(
						"Connect it to your assistant as an MCP server. It is public and read-only: no account, no key.",
					)}
				</Typography>
				<CodeBlock code={RAG_URL} />
				<Typography sx={{ mb: 2 }}>
					{interpolate(
						t(
							"It searches the documentation of ioBroker and of the adapters, the source code of core libraries such as js-controller and adapter-core, the templates of the Adapter Creator, ioBroker.example and the reviewed knowledge base %s. The index is rebuilt every day.",
						),
						<ExternalLink href={KNOWLEDGE_URL}>
							ioBroker/ai-knowledge
						</ExternalLink>,
					)}
				</Typography>
				<Alert severity="info">
					{t(
						"Your questions are sent to rag.iobroker.net: do not put passwords, tokens or personal data into them. The server does not see your installation, so its results are background knowledge, not the state of your system.",
					)}
				</Alert>
			</Section>

			<Section title={t("Connect your assistant")}>
				<Typography variant="h6">Claude Code</Typography>
				<CodeBlock
					code={`claude mcp add --transport http --scope user iobroker-docs ${RAG_URL}`}
				/>
				<Typography sx={{ mb: 2 }}>
					{interpolate(
						t(
							"With %s the server is available in all your projects. Type %s in Claude Code to check the connection.",
						),
						<Code>--scope user</Code>,
						<Code>/mcp</Code>,
					)}
				</Typography>

				<Typography variant="h6">Gemini CLI</Typography>
				<CodeBlock
					code={`gemini mcp add --transport http --scope user iobroker-docs ${RAG_URL}`}
				/>
				<Typography sx={{ mb: 2 }}>
					{interpolate(
						t("Start %s and type %s to see the tools."),
						<Code>gemini</Code>,
						<Code>/mcp</Code>,
					)}
				</Typography>

				<Typography variant="h6">{t("Other assistants")}</Typography>
				<Typography sx={{ mb: 2 }}>
					{t(
						"Every MCP client that supports remote servers over Streamable HTTP can use the URL above: look for “remote MCP server” or “custom connector” in its settings. The guide shows every step for claude.ai and Claude Desktop, ChatGPT and the APIs of Claude, OpenAI and Gemini.",
					)}
				</Typography>
				<Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
					{[
						["English", GUIDE_URL],
						["Deutsch", `${GUIDE_URL}de/`],
						["Русский", `${GUIDE_URL}ru/`],
					].map(([label, url]) => (
						<Button
							key={label}
							variant="outlined"
							size="small"
							endIcon={<OpenInNewIcon />}
							href={url}
							target="_blank"
							rel="noopener noreferrer"
						>
							{label}
						</Button>
					))}
				</Stack>
			</Section>

			<Section title={t("What it offers")}>
				<Typography sx={{ mb: 2 }}>
					{t(
						"Your assistant picks the tool itself. You only connect the server.",
					)}
				</Typography>
				<Box sx={{ overflowX: "auto" }}>
					<Table size="small">
						<TableHead>
							<TableRow>
								<TableCell>{t("Tool")}</TableCell>
								<TableCell>{t("What it searches")}</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{TOOLS.map((tool) => (
								<TableRow key={tool.name}>
									<TableCell sx={{ whiteSpace: "nowrap" }}>
										<Code>{tool.name}</Code>
									</TableCell>
									<TableCell>{t(tool.text)}</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</Box>
			</Section>

			<Section title={t("Make your coding agent search first")}>
				<Typography>
					{interpolate(
						t(
							"Put this into the %s or %s of your adapter repository. Adapters from the Adapter Creator already have both files.",
						),
						<Code>AGENTS.md</Code>,
						<Code>CLAUDE.md</Code>,
					)}
				</Typography>
				<CodeBlock code={AGENTS_SNIPPET} />
			</Section>

			<Section title={t("Tips")}>
				<Box component="ul" sx={{ m: 0, pl: 3 }}>
					<li>
						{t(
							"If the assistant answers from memory, tell it: “Search the ioBroker docs first.”",
						)}
					</li>
					<li>
						{t(
							"Name versions when they matter, for example “js-controller 7” or “Admin 7”.",
						)}
					</li>
					<li>
						{t(
							"Ask for the source: “Name the file you took this from.” Then you can check it.",
						)}
					</li>
					<li>
						{t(
							"Paste the exact error message from the log, without passwords, IP addresses and host names.",
						)}
					</li>
				</Box>
			</Section>

			<Section title={t("Share what you learned")}>
				<Typography sx={{ mb: 2 }}>
					{t(
						"Found out something the documentation does not say, for example a changed rule of the repository checker or a problem with a GitHub Actions runner? Add it to the knowledge base by pull request. An AI checks every claim against the sources, a maintainer merges, and the next daily rebuild makes it searchable.",
					)}
				</Typography>
				<Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
					<Button
						variant="outlined"
						size="small"
						endIcon={<OpenInNewIcon />}
						href={KNOWLEDGE_URL}
						target="_blank"
						rel="noopener noreferrer"
					>
						{t("Knowledge base")}
					</Button>
					<Button
						variant="outlined"
						size="small"
						endIcon={<OpenInNewIcon />}
						href={`${KNOWLEDGE_URL}/blob/main/AGENTS.md`}
						target="_blank"
						rel="noopener noreferrer"
					>
						{t("How to contribute")}
					</Button>
				</Stack>
			</Section>
		</Stack>
	);
}
