import { test } from "node:test";
import assert from "node:assert/strict";
import { Groups } from "../src/domains/Groups.js";
import { SignalHouseSDK } from "../src/SignalHouseSDK.js";

/**
 * A request-capturing client that reuses the real SDK query-string builder.
 * @returns {{client: Function, calls: Array<Object>}} - The client and the requests it received.
 */
function captureClient() {
	const calls = [];
	const sdk = new SignalHouseSDK({ apiKey: "test", baseUrl: "https://example.invalid" });
	const client = async (path, request) => {
		calls.push({ path, request });
		return { success: true, data: [] };
	};
	client._getQueryString = sdk._getQueryString.bind(sdk);
	client._require = sdk._require.bind(sdk);
	return { client, calls };
}

test("admin.getGroups keeps the plain page and limit read", async () => {
	const { client, calls } = captureClient();
	await new Groups(client, true).admin.getGroups({ page: 1, limit: 500 });
	assert.equal(calls[0].path, "/group?page=1&limit=500");
});

test("admin.getGroups forwards search and includeTotal", async () => {
	const { client, calls } = captureClient();
	await new Groups(client, true).admin.getGroups({ page: 1, limit: 50, search: "apex", includeTotal: true });
	assert.equal(calls[0].path, "/group?page=1&limit=50&search=apex&includeTotal=true");
	assert.equal(calls[0].request.method, "GET");
});

test("admin.getGroups forwards the sort and the filters, repeating each list", async () => {
	const { client, calls } = captureClient();
	await new Groups(client, true).admin.getGroups({ sortBy: "createdAt", sortOrder: "desc", status: ["active", "inactive"], groupIds: ["G1", "G2"], subscriptionTemplateId: "custom", renewalMonth: "2027-01" });
	assert.equal(calls[0].path, "/group?sortBy=createdAt&sortOrder=desc&status=active&status=inactive&groupIds=G1&groupIds=G2&subscriptionTemplateId=custom&renewalMonth=2027-01");
});

test("admin.getGroups forwards the KYC and products filters", async () => {
	const { client, calls } = captureClient();
	await new Groups(client, true).admin.getGroups({ sortBy: "complianceStatus", complianceStatus: ["verified", "pending"], products: "ghl" });
	assert.equal(calls[0].path, "/group?sortBy=complianceStatus&complianceStatus=verified&complianceStatus=pending&products=ghl");
});

test("admin.getGroups forwards includeSummary and a summary sort", async () => {
	const { client, calls } = captureClient();
	await new Groups(client, true).admin.getGroups({ page: 1, limit: 25, includeSummary: true, sortBy: "campaigns" });
	assert.equal(calls[0].path, "/group?page=1&limit=25&sortBy=campaigns&includeSummary=true");
});

test("admin.getGroups sends several search values as repeated keys", async () => {
	const { client, calls } = captureClient();
	await new Groups(client, true).admin.getGroups({ search: ["apex", "groupCompanyName:dental"] });
	assert.equal(calls[0].path, "/group?search=apex&search=groupCompanyName%3Adental");
});

test("admin.getDashboard sends the range and each filter list as repeated keys", async () => {
	const { client, calls } = captureClient();
	await new Groups(client, true).admin.getDashboard({ groupId: "G0000412", startDate: "2026-11-18", endDate: "2026-12-17", brandId: ["B1", "B2"], channel: ["tenDLC", "tollFree"], region: "US" });
	assert.equal(calls[0].path, "/group/dashboard?groupId=G0000412&startDate=2026-11-18&endDate=2026-12-17&brandId=B1&brandId=B2&channel=tenDLC&channel=tollFree&region=US");
	assert.equal(calls[0].request.method, "GET");
});

test("admin.getDashboard requires groupId", async () => {
	const { client } = captureClient();
	await assert.rejects(() => new Groups(client, true).admin.getDashboard({ startDate: "2026-11-18" }), /groupId/);
});

test("admin.getMessagingInsights sends the range, the filter lists and the period", async () => {
	const { client, calls } = captureClient();
	await new Groups(client, true).admin.getMessagingInsights({ groupId: "G0000412", startDate: "2026-11-18", endDate: "2026-12-17", campaignId: ["C1", "C2"], region: "US", period: "week" });
	assert.equal(calls[0].path, "/group/messaging-insights?groupId=G0000412&startDate=2026-11-18&endDate=2026-12-17&campaignId=C1&campaignId=C2&region=US&period=week");
	assert.equal(calls[0].request.method, "GET");
});

test("admin.getMessagingInsights requires groupId", async () => {
	const { client } = captureClient();
	await assert.rejects(() => new Groups(client, true).admin.getMessagingInsights({ period: "day" }), /groupId/);
});

test("admin.getLaunch reads one group's launch steps", async () => {
	const { client, calls } = captureClient();
	await new Groups(client, true).admin.getLaunch({ groupId: "G0000412" });
	assert.equal(calls[0].path, "/group/launch?groupId=G0000412");
	assert.equal(calls[0].request.method, "GET");
	await assert.rejects(() => new Groups(client, true).admin.getLaunch({}), /groupId/);
});
