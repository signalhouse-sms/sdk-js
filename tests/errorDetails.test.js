import { test } from "node:test";
import assert from "node:assert/strict";
import { SignalHouseSDK } from "../src/SignalHouseSDK.js";

/**
 * Runs one request through the SDK's real response interceptor with a stubbed axios adapter.
 * @param {number} status - HTTP status to return.
 * @param {*} body - Response body to return.
 * @returns {Promise<Object>} - The SDK response envelope.
 */
async function request(status, body) {
	const sdk = new SignalHouseSDK({ apiKey: "test", baseUrl: "https://example.invalid" });
	const adapter = async (config) => {
		const response = { data: body, status, statusText: "", headers: {}, config, request: {} };
		if (status >= 200 && status < 300) return response;
		const err = new Error(`Request failed with status code ${status}`);
		err.config = config;
		err.response = response;
		err.isAxiosError = true;
		throw err;
	};
	return sdk._createClient(false)("/x", { method: "GET", adapter });
}

test("429 connector cap surfaces details", async () => {
	const body = { error: "Connector cap exceeded", details: { code: "CONNECTOR_CAP_EXCEEDED", cap: "hourly", limit: 100, retryAfterSeconds: 1800 } };
	const res = await request(429, body);
	assert.equal(res.success, false);
	assert.equal(res.status, 429);
	assert.deepEqual(res.error, body);
	assert.equal(res.details.code, "CONNECTOR_CAP_EXCEEDED");
	assert.equal(res.details.retryAfterSeconds, 1800);
});

test("503 cap unavailable surfaces details", async () => {
	const body = { error: "Cap check unavailable", details: { code: "CONNECTOR_CAP_UNAVAILABLE", retryAfterSeconds: 30 } };
	const res = await request(503, body);
	assert.equal(res.status, 503);
	assert.equal(res.details.code, "CONNECTOR_CAP_UNAVAILABLE");
	assert.equal(res.details.retryAfterSeconds, 30);
});

test("error body without details leaves details absent", async () => {
	const res = await request(400, { error: "Bad thing" });
	assert.equal(res.success, false);
	assert.deepEqual(res.error, { error: "Bad thing" });
	assert.equal("details" in res, false);
});

test("binary download error body surfaces details", async () => {
	const json = JSON.stringify({ error: "Session revoked", details: { code: "SESSION_REVOKED" } });
	const res = await request(403, Buffer.from(json));
	assert.equal(res.status, 403);
	assert.equal(res.details.code, "SESSION_REVOKED");
	const ab = new TextEncoder().encode(json).buffer;
	assert.equal((await request(403, ab)).details.code, "SESSION_REVOKED");
	assert.equal((await request(403, new Blob([json]))).details.code, "SESSION_REVOKED");
	assert.equal("details" in (await request(500, Buffer.from("not json"))), false);
});
