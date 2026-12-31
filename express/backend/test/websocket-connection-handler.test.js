const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { mkdtempSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const path = require("node:path");
const { after, test } = require("node:test");
const WebSocket = require("ws");

// the module clears its temp dir when it is loaded
const tempDir = mkdtempSync(path.join(tmpdir(), "dev-portal-test-"));
process.env.TEMP_DIR = tempDir;
after(() => rmSync(tempDir, { recursive: true, force: true }));

const {
	PING_INTERVAL_MS,
	WebSocketConnectionHandler,
} = require("../src/apps/websocket-connection-handler");

test("pings the client regularly until the connection is closed", (t) => {
	t.mock.method(console, "log", () => {});
	t.mock.timers.enable({ apis: ["setInterval"] });
	const client = new EventEmitter();
	client.readyState = WebSocket.OPEN;
	client.ping = t.mock.fn();
	new WebSocketConnectionHandler(client, { headers: {} });
	assert.equal(client.ping.mock.callCount(), 0);

	t.mock.timers.tick(PING_INTERVAL_MS);
	assert.equal(client.ping.mock.callCount(), 1);
	t.mock.timers.tick(PING_INTERVAL_MS);
	assert.equal(client.ping.mock.callCount(), 2);

	client.readyState = WebSocket.CLOSING;
	t.mock.timers.tick(PING_INTERVAL_MS);
	assert.equal(client.ping.mock.callCount(), 2);

	// back to open, so only the cleared interval can prevent further pings
	client.readyState = WebSocket.OPEN;
	client.emit("close", 1000, Buffer.from(""));
	t.mock.timers.tick(PING_INTERVAL_MS * 3);
	assert.equal(client.ping.mock.callCount(), 2);
});
