import { test } from "node:test";
import assert from "node:assert/strict";
import { Billing } from "../src/domains/Billing.js";
import { SignalHouseSDK } from "../src/SignalHouseSDK.js";

/** Build a billing domain on a request-capturing client that reuses the real SDK validation. */
function captureBilling({ enableAdmin = true } = {}) {
	const calls = [];
	const sdk = new SignalHouseSDK({ apiKey: "test", baseUrl: "https://example.invalid" });
	const client = async (path, request) => { calls.push({ path, request }); return { success: true, data: {} }; };
	client._require = sdk._require.bind(sdk);
	return { billing: new Billing(client, enableAdmin), calls };
}

test("admin.addFreeSegments posts the segments on the encoded group id", async () => {
	const { billing, calls } = captureBilling();
	await billing.admin.addFreeSegments({ groupId: "G/1", messageType: "SMS", segments: 10000, reason: "Service issue", note: "Outage", options: { token: "session" } });
	assert.equal(calls[0].path, "/billing/wallet/free-segments/G%2F1");
	assert.equal(calls[0].request.method, "POST");
	assert.equal(calls[0].request.token, "session");
	assert.deepEqual(calls[0].request.body, { messageType: "SMS", segments: 10000, reason: "Service issue", note: "Outage" });
	await assert.rejects(billing.admin.addFreeSegments({ groupId: "G0000001", messageType: "SMS", segments: 1 }));
	assert.equal(calls.length, 1);
});

test("admin.getFreeSegments reads the group, and neither method exists without enableAdmin", async () => {
	const { billing, calls } = captureBilling();
	await billing.admin.getFreeSegments({ groupId: "G0000001" });
	assert.equal(calls[0].path, "/billing/wallet/free-segments/G0000001");
	assert.equal(calls[0].request.method, "GET");
	assert.equal(captureBilling({ enableAdmin: false }).billing.admin, undefined);
});
