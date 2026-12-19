import cors from "cors";
import express from "express";
import { IncomingMessage } from "http";
import { Socket } from "net";
import path from "path";
import adapterApi from "./api/adapter";
import blogApi from "./api/blog";
import npmProxy from "./api/npm-proxy";
import repocheckerApi from "./api/repochecker";
import sentryApi from "./api/sentry";
import statisticsApi from "./api/statistics";
import userApi from "./api/user";
import weblateProxy from "./api/weblate-proxy";
import { router as createAdapterRouter } from "./apps/create-adapter";
import { handleUpgrade } from "./apps/websocket-handler";
import auth from "./auth";
import { env } from "./common";
import { startCronJobs } from "./cron";
import { closeDatabaseConnection } from "./db/utils";
import { Version } from "./global/version";
import { GIT_BRANCH, GIT_COMMIT } from "./version";

console.log(
	`Starting portal express application from ${GIT_COMMIT}@${GIT_BRANCH}`,
);

const app = express();
const port = 8080;

if (env.ALLOW_CORS) {
	app.use(cors());
}

const publicPath = env.HTTP_PUBLIC_PATH
	? path.resolve(env.HTTP_PUBLIC_PATH)
	: path.join(__dirname, "public");
app.use(express.static(publicPath));

app.use(auth);

// api
app.use(createAdapterRouter);
app.use(npmProxy);
app.use(weblateProxy);
app.use(adapterApi);
app.use(repocheckerApi);
app.use(statisticsApi);
app.use(userApi);
app.use(sentryApi);
app.use(blogApi);
app.get<any, Version>("/api/version", function (_req, res) {
	res.send({
		branch: GIT_BRANCH,
		commit: GIT_COMMIT,
	});
});
app.get("/api/*splat", function (_req, res) {
	// ensure that unknown API calls don't end up serving the HTML below
	res.status(404).send("API endpoint not found");
});

app.get("/*splat", function (_req, res) {
	res.sendFile(path.join(publicPath, "index.html"));
});

const server = app.listen(port, () => {
	console.log(`Express app listening at http://localhost:${port}`);
});

server.on(
	"upgrade",
	(request: IncomingMessage, socket: Socket, head: Buffer) => {
		handleUpgrade(request, socket, head);
	},
);

startCronJobs();

// Graceful shutdown helper
async function gracefulShutdown(signal: string) {
	console.log(
		`${signal} signal received: closing HTTP server and database connection`,
	);

	// Close the HTTP server with a timeout
	const shutdownTimeout = 30000; // 30 seconds
	await Promise.race([
		new Promise<void>((resolve) => {
			server.close(() => {
				console.log("HTTP server closed");
				resolve();
			});
		}),
		new Promise<void>((resolve) => {
			setTimeout(() => {
				console.log(
					"HTTP server shutdown timeout reached, forcing exit",
				);
				resolve();
			}, shutdownTimeout);
		}),
	]);

	// Close database connection
	await closeDatabaseConnection();

	process.exit(0);
}

// Graceful shutdown handlers
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
