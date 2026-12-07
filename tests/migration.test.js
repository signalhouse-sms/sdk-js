import { test } from "node:test";
import assert from "node:assert/strict";
import { Migration } from "../src/domains/Migration.js";
import { Auth } from "../src/domains/Auth.js";
import { SignalHouseSDK } from "../src/SignalHouseSDK.js";

// Built at run time so no provider-looking credential sits in the source
const ACCOUNT_SID = "AC" + "0".repeat(32);
const API_KEY_SID = "SK" + "0".repeat(32);

/** Build a request-capturing client that reuses the real SDK validation and query strings. */
function captureClient() {
	const calls = [];
	const sdk = new SignalHouseSDK({ apiKey: "test", baseUrl: "https://example.invalid" });
	const client = async (path, request) => { calls.push({ path, request }); return { success: true, data: {} }; };
	client._require = sdk._require.bind(sdk);
	client._getQueryString = sdk._getQueryString.bind(sdk);
	return { client, calls };
}

test("the SDK exposes migration", () => {
	assert.ok(new SignalHouseSDK({ apiKey: "test", baseUrl: "https://example.invalid" }).migration instanceof Migration);
});

test("getProviders reads the provider list", async () => {
	const { client, calls } = captureClient();
	await new Migration(client).getProviders();
	assert.equal(calls[0].path, "/migration/providers");
	assert.equal(calls[0].request.method, "GET");
});

test("createConnection posts the provider, credentials and the label only when given", async () => {
	const { client, calls } = captureClient();
	const migration = new Migration(client);
	const credentials = { accountSid: ACCOUNT_SID, apiKeySid: API_KEY_SID, apiKeySecret: "secret" };

	await migration.createConnection({ provider: "twilio", credentials, label: "Main account" });
	assert.equal(calls[0].path, "/migration/connections");
	assert.equal(calls[0].request.method, "POST");
	assert.deepEqual(calls[0].request.body, { provider: "twilio", credentials, label: "Main account" });

	await migration.createConnection({ provider: "twilio", credentials });
	assert.deepEqual(calls[1].request.body, { provider: "twilio", credentials });

	await assert.rejects(migration.createConnection({ provider: "twilio" }), /credentials/);
	await assert.rejects(migration.createConnection({ credentials }), /provider/);
});

test("getConnections and getConnection send the staff groupId only when given", async () => {
	const { client, calls } = captureClient();
	const migration = new Migration(client);

	await migration.getConnections();
	await migration.getConnections({ groupId: "G0000001" });
	await migration.getConnection({ connectionId: "MGC 1/x" });
	await migration.getConnection({ connectionId: "MGC0000000001", groupId: "G0000001" });

	assert.deepEqual(calls.map((call) => [call.request.method, call.path]), [
		["GET", "/migration/connections"],
		["GET", "/migration/connections?groupId=G0000001"],
		["GET", "/migration/connections/MGC%201%2Fx"],
		["GET", "/migration/connections/MGC0000000001?groupId=G0000001"],
	]);
	await assert.rejects(migration.getConnection({}), /connectionId/);
});

test("deleteConnection and getInventory reach the connection's routes", async () => {
	const { client, calls } = captureClient();
	const migration = new Migration(client);

	await migration.deleteConnection({ connectionId: "MGC0000000001" });
	await migration.getInventory({ connectionId: "MGC0000000001" });

	assert.deepEqual(calls.map((call) => [call.request.method, call.path]), [
		["DELETE", "/migration/connections/MGC0000000001"],
		["GET", "/migration/connections/MGC0000000001/inventory"],
	]);
	await assert.rejects(migration.deleteConnection({}), /connectionId/);
	await assert.rejects(migration.getInventory({}), /connectionId/);
});

test("previewImport posts the plan as the body", async () => {
	const { client, calls } = captureClient();
	const migration = new Migration(client);
	const plan = { subgroupId: "S0000001", brands: [{ sourceId: "BN1", fields: { ein: "123456789" } }], campaigns: [{ sourceId: "MG1", phoneNumbers: ["+15125550100"] }], portNumbers: ["+15125550101"] };

	await migration.previewImport({ connectionId: "MGC0000000001", plan, options: { idempotencyKey: "k1" } });

	assert.equal(calls[0].path, "/migration/connections/MGC0000000001/preview");
	assert.equal(calls[0].request.method, "POST");
	assert.deepEqual(calls[0].request.body, plan);
	assert.equal(calls[0].request.idempotencyKey, "k1");
	await assert.rejects(migration.previewImport({ connectionId: "MGC0000000001" }), /plan/);
});

test("an error's details, such as its code and retry time, reach the caller", async () => {
	const sdk = new SignalHouseSDK({ apiKey: "test", baseUrl: "https://example.invalid" });
	const body = { error: "Too many requests for this import.", details: { code: "MIGRATION_RATE_LIMITED", retryAfterSeconds: 120 } };
	const adapter = async (config) => {
		const error = Object.assign(new Error("Request failed with status code 429"), { config, isAxiosError: true, response: { data: body, status: 429, statusText: "", headers: {}, config, request: {} } });
		throw error;
	};

	const response = await sdk.migration.getInventory({ connectionId: "MGC0000000001", options: /** @type {any} */ ({ adapter }) });

	assert.equal(response.success, false);
	assert.equal(response.status, 429);
	assert.deepEqual(response.details, { code: "MIGRATION_RATE_LIMITED", retryAfterSeconds: 120 });
});

test("auth.register sends the switching answer", async () => {
	const { client, calls } = captureClient();
	await new Auth(client).register({ businessName: "Acme", fullName: "Ada Lovelace", email: "ada@acme.test", password: "supersecret", switchingFrom: "other", switchingFromName: "Telnyx" });
	assert.equal(calls[0].path, "/auth/register");
	assert.equal(calls[0].request.body.switchingFrom, "other");
	assert.equal(calls[0].request.body.switchingFromName, "Telnyx");
});
