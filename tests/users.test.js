import { test } from "node:test";
import assert from "node:assert/strict";
import { Users } from "../src/domains/Users.js";
import { SignalHouseSDK } from "../src/SignalHouseSDK.js";

// Placeholder credential for the request-capturing client.
const TEST_KEY = "test";

/**
 * A request-capturing client that reuses the real SDK query-string builder.
 * @returns {{client: Function, calls: Array<Object>}} - The client and the requests it received.
 */
function captureClient() {
	const calls = [];
	const sdk = new SignalHouseSDK({ apiKey: TEST_KEY, baseUrl: "https://example.invalid" });
	const client = async (path, request) => {
		calls.push({ path, request });
		return { success: true, data: [] };
	};
	client._getQueryString = sdk._getQueryString.bind(sdk);
	client._require = sdk._require.bind(sdk);
	return { client, calls };
}

test("getUsers sends the admin list filters as repeated keys", async () => {
	const { client, calls } = captureClient();
	await new Users(client, true).getUsers({ userType: "user", page: 1, limit: 10, groupIds: ["G0000001", "G0000002"], subgroupIds: ["S0000001"], status: ["active"] });
	assert.equal(calls[0].path, "/user?userType=user&page=1&limit=10&groupIds=G0000001&groupIds=G0000002&subgroupIds=S0000001&status=active");
});

test("admin.getUsers sends the admin list filters too", async () => {
	const { client, calls } = captureClient();
	await new Users(client, true).admin.getUsers({ page: 2, limit: 25, status: "inactive", groupIds: "G0000001" });
	assert.equal(calls[0].path, "/user?page=2&limit=25&groupIds=G0000001&status=inactive");
});

test("admin.getUserFilterOptions reads the bounded filter options", async () => {
	const { client, calls } = captureClient();
	await new Users(client, true).admin.getUserFilterOptions({ search: "acme", limit: 25 });
	assert.equal(calls[0].path, "/user/filter-options?search=acme&limit=25");
	assert.equal(calls[0].request.method, "GET");
});

test("admin.getUserFilterOptions works with no params", async () => {
	const { client, calls } = captureClient();
	await new Users(client, true).admin.getUserFilterOptions();
	assert.equal(calls[0].path, "/user/filter-options");
});
