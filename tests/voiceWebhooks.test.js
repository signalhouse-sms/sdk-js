import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { Webhooks } from "../src/domains/voice/Webhooks.js";
import { SignalHouseSDK } from "../src/SignalHouseSDK.js";
import { verifyWebhookSignature } from "../src/webhooks/verifySignature.js";

const ID = "11111111-1111-4111-8111-111111111111";

/** Build a request-capturing client that reuses the real SDK helpers. */
function captureClient() {
	const calls = [];
	const sdk = new SignalHouseSDK({ apiKey: "test", baseUrl: "https://example.invalid" });
	const client = async (path, request) => { calls.push({ path, request }); return { success: true, data: {} }; };
	client._require = sdk._require.bind(sdk);
	client._getQueryString = sdk._getQueryString.bind(sdk);
	return { client, calls };
}

test("is reachable as sdk.voice.webhooks", () => {
	const sdk = new SignalHouseSDK({ apiKey: "x", baseUrl: "https://example.invalid" });
	assert.equal(typeof sdk.voice.webhooks.createEndpoint, "function");
	assert.equal(typeof sdk.voice.webhooks.listDeliveries, "function");
});

test("voice webhook endpoints map to the webhooks routes", async () => {
	const { client, calls } = captureClient();
	const webhooks = new Webhooks(client, false);
	const endpoint = { name: "Call log", url: "https://hooks.example.com/voice", eventTypes: ["call.completed", "call.missed"] };
	await webhooks.createEndpoint({ endpointData: endpoint });
	await webhooks.listEndpoints();
	await webhooks.getEndpoint({ id: ID });
	await webhooks.updateEndpoint({ id: ID, endpointData: { enabled: false } });
	await webhooks.rotateEndpointSecret({ id: ID });
	await webhooks.deleteEndpoint({ id: ID });
	assert.deepEqual(calls.map((c) => [c.request.method, c.path]), [
		["POST", "/voice/api/v1/webhooks/endpoints"],
		["GET", "/voice/api/v1/webhooks/endpoints"],
		["GET", `/voice/api/v1/webhooks/endpoints/${ID}`],
		["PUT", `/voice/api/v1/webhooks/endpoints/${ID}`],
		["POST", `/voice/api/v1/webhooks/endpoints/${ID}/rotate-secret`],
		["DELETE", `/voice/api/v1/webhooks/endpoints/${ID}`],
	]);
	assert.deepEqual(calls[0].request.body, endpoint);
	assert.deepEqual(calls[3].request.body, { enabled: false });
	assert.deepEqual(calls[4].request.body, {});
});

test("voice webhook deliveries send their filters as snake_case query parameters", async () => {
	const { client, calls } = captureClient();
	const webhooks = new Webhooks(client, false);
	await webhooks.listDeliveries();
	await webhooks.listDeliveries({ filters: { endpointId: ID, eventId: "evt-1", page: 2, limit: 50 } });
	assert.deepEqual(calls.map((c) => c.path), [
		"/voice/api/v1/webhooks/deliveries",
		`/voice/api/v1/webhooks/deliveries?endpoint_id=${ID}&event_id=evt-1&page=2&limit=50`,
	]);
});

test("voice webhook endpoints require their parameters", async () => {
	const { client } = captureClient();
	const webhooks = new Webhooks(client, false);
	await assert.rejects(webhooks.createEndpoint({}), /endpointData/);
	await assert.rejects(webhooks.getEndpoint({}), /id/);
	await assert.rejects(webhooks.updateEndpoint({ id: ID }), /endpointData/);
	await assert.rejects(webhooks.rotateEndpointSecret({}), /id/);
});

test("verifyWebhookSignature accepts a voice delivery signed the way the Voice service signs", () => {
	const secret = "whsec_voice";
	const rawBody = JSON.stringify({ meta: { event_id: "evt-1", event_type: "call.completed", occurred_at: "2026-12-06T10:00:00.000Z", attempt: 1 }, data: { call_id: "row-1" } });
	const timestamp = String(Date.now());
	const signature = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
	const headers = {
		"X-SignalHouse-Timestamp": timestamp,
		"X-SignalHouse-Signature": signature,
		"X-SignalHouse-Signature-V1": `t=${timestamp},v1=${signature}`,
	};
	assert.deepEqual(verifyWebhookSignature({ rawBody, headers, secret }), { valid: true });
});
