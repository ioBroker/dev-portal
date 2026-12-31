import { spawn } from "child_process";
import { rm } from "fs/promises";
import { IncomingMessage } from "http";
import path from "path";
import { env } from "process";
import { v4 } from "uuid";
import WebSocket from "ws";
import { ClientServerMessage, ServerClientMessage } from "../global/websocket";

export const tempDir = path.join(
	path.resolve(env.TEMP_DIR || ".temp/"),
	"ws-apps",
);

// Actions like "npm install" send nothing for a long time; without a regular
// ping, proxies would close the idle connection.
export const PING_INTERVAL_MS = 30 * 1000;

console.log(`Clearing ${tempDir}`);
rm(tempDir, { recursive: true, force: true }).catch(
	(e: any) => e && console.error(e),
);

export abstract class WebSocketConnectionHandler<
	T extends ClientServerMessage,
> {
	protected readonly cookies: Readonly<Record<string, string>>;
	protected readonly id = v4();
	protected readonly rootDir: string;

	constructor(
		protected readonly client: WebSocket,
		protected readonly request: IncomingMessage,
	) {
		this.cookies = (request.headers.cookie || "")
			.split(";")
			.map((c) => c.trim().split("=", 2))
			.reduce<Record<string, string>>(
				(all, [name, value]) => ({ ...all, [name]: value }),
				{},
			);
		this.rootDir = path.join(tempDir, this.id);

		this.logLocal("Client connected, using temp dir", this.rootDir);

		const pingInterval = setInterval(() => {
			if (client.readyState === WebSocket.OPEN) {
				client.ping();
			}
		}, PING_INTERVAL_MS);

		client.on("error", (e) => this.logLocal("Client error", e));
		client.on("close", (code, reason) => {
			clearInterval(pingInterval);
			this.logLocal("Closed", code, reason.toString());
			rm(this.rootDir, { recursive: true, force: true }).catch((e) => {
				e && this.logLocal("Rimraf error", e);
			});
		});
		client.on("message", (data, isBinary) => {
			this.logLocal(
				"Received message",
				isBinary ? data : data.toString(),
			);
			try {
				let message: ClientServerMessage;

				if (isBinary) {
					throw new Error("Binary messages are not supported");
				}
				// since ws 8 text messages arrive as Buffer, not as string
				message = JSON.parse(data.toString()) as ClientServerMessage;
				this.handleMessage(message as T)
					.catch((e) => {
						console.error(e);
						this.log(`${e}`, true);
						this.sendFailureMessage(e);
					})
					.catch((e) =>
						this.logLocal("Fatal message handling exception", e),
					);
			} catch (error) {
				this.log(`Bad message received: ${error}`, true);
				this.sendFailureMessage(error);
				client.close();
			}
		});
	}

	protected abstract handleMessage(message: T): Promise<void>;

	protected abstract sendFailureMessage(e: any): void;

	protected sendMsg(msg: ServerClientMessage) {
		this.client.send(JSON.stringify(msg));
	}

	protected log(msg: string, isError?: boolean) {
		this.logLocal(isError ? "ERROR ->" : "INFO  ->", msg);
		this.sendMsg({ log: msg, isError: !!isError });
	}

	protected logLocal(message?: any, ...optionalParams: any[]) {
		console.log(this.constructor.name, this.id, message, ...optionalParams);
	}

	protected spawnAsync(cmd: string, cwd: string) {
		return new Promise<void>((resolve, reject) => {
			const child = spawn(cmd, [], {
				cwd,
				stdio: "inherit",
				shell: true,
			});
			child
				.on("error", (err) => reject(err))
				.on("exit", (code) =>
					code === 0
						? resolve()
						: reject(new Error(`Process exited with ${code}`)),
				);
		});
	}
}
