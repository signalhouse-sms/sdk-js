import { test } from "node:test";
import assert from "node:assert/strict";
import { Insights } from "../src/domains/Insights.js";
import { SignalHouseSDK } from "../src/SignalHouseSDK.js";

/**
 * Build a request-capturing client that reuses the real SDK validation and query serializer.
 * @returns {{client: Function, calls: Array<{path: string, request: Object}>}} - The client and the requests it saw.
 */
function captureClient() {
	const calls = [];
	const sdk = new SignalHouseSDK({ apiKey: "test", baseUrl: "https://example.invalid" });
	const client = async (path, request) => { calls.push({ path, request }); return { success: true, data: {} }; };
	client._require = sdk._require.bind(sdk);
	client._getQueryString = sdk._getQueryString.bind(sdk);
	return { client, calls };
}

const params = (path) => new URL(path, "https://example.com").searchParams;
const pathname = (path) => new URL(path, "https://example.com").pathname;

test("the SDK exposes insights", () => {
	const sdk = new SignalHouseSDK({ apiKey: "test", baseUrl: "https://example.invalid" });
	assert.ok(sdk.insights instanceof Insights);
});

test("getInsightReport reads GET /insights with level, id and windowDays", async () => {
	const { client, calls } = captureClient();
	const signal = new AbortController().signal;
	await new Insights(client).getInsightReport({ groupId: "G0000001", level: "campaign", id: "CABC123", windowDays: 30, options: { token: "session", signal } });
	assert.equal(calls[0].request.method, "GET");
	assert.equal(pathname(calls[0].path), "/insights");
	assert.deepEqual([...params(calls[0].path)], [["groupId", "G0000001"], ["level", "campaign"], ["id", "CABC123"], ["windowDays", "30"]]);
	assert.equal(calls[0].request.token, "session");
	assert.equal(calls[0].request.signal, signal);
});

test("getInsightReport sends the viewer's dates and dateBounds", async () => {
	const { client, calls } = captureClient();
	await new Insights(client).getInsightReport({ groupId: "G0000001", level: "account", windowDays: 7, startDate: "2026-12-01T00:00:00-05:00", endDate: "2026-12-07T23:59:59.999-05:00", dateBounds: "exact" });
	assert.deepEqual([...params(calls[0].path)], [["groupId", "G0000001"], ["level", "account"], ["windowDays", "7"], ["startDate", "2026-12-01T00:00:00-05:00"], ["endDate", "2026-12-07T23:59:59.999-05:00"], ["dateBounds", "exact"]]);
});

test("getInsightReport leaves out what is not given and needs level", async () => {
	const { client, calls } = captureClient();
	const domain = new Insights(client);
	await domain.getInsightReport({ groupId: "G0000001", level: "account" });
	assert.equal(calls[0].path, "/insights?groupId=G0000001&level=account");
	await assert.rejects(domain.getInsightReport({ groupId: "G0000001" }), /level/);
	assert.equal(calls.length, 1);
});

test("getReplyInsights reads GET /insights/replies and sends each carrier as its own key", async () => {
	const { client, calls } = captureClient();
	await new Insights(client).getReplyInsights({
		groupId: "G0000001",
		startDate: "2026-12-01",
		endDate: "2026-12-07",
		dateBounds: "exact",
		subgroupId: "S0000001",
		brandId: "BABC123",
		campaignId: ["CABC123", "CDEF456"],
		phoneNumber: "+15555550100",
		carrier: ["AT&T Wireless", "Carrier, Inc."],
		channel: ["tenDLC", "tollFree"],
		region: "US",
		options: { token: "session" },
	});
	const query = params(calls[0].path);
	assert.equal(calls[0].request.method, "GET");
	assert.equal(pathname(calls[0].path), "/insights/replies");
	assert.equal(query.get("startDate"), "2026-12-01");
	assert.equal(query.get("endDate"), "2026-12-07");
	assert.equal(query.get("dateBounds"), "exact");
	assert.equal(query.get("subgroupId"), "S0000001");
	assert.equal(query.get("brandId"), "BABC123");
	assert.deepEqual(query.getAll("campaignId"), ["CABC123", "CDEF456"]);
	assert.equal(query.get("phoneNumber"), "+15555550100");
	assert.deepEqual(query.getAll("carrier"), ["AT&T Wireless", "Carrier, Inc."]);
	assert.deepEqual(query.getAll("channel"), ["tenDLC", "tollFree"]);
	assert.equal(query.get("region"), "US");
	assert.equal(calls[0].request.token, "session");
});

test("getMessageInsight reads GET /insights/message and needs id", async () => {
	const { client, calls } = captureClient();
	const domain = new Insights(client);
	await domain.getMessageInsight({ groupId: "G0000001", id: "6750f1c2a1b2c3d4e5f60718", options: { token: "session" } });
	assert.equal(calls[0].request.method, "GET");
	assert.equal(calls[0].path, "/insights/message?groupId=G0000001&id=6750f1c2a1b2c3d4e5f60718");
	assert.equal(calls[0].request.token, "session");
	await assert.rejects(domain.getMessageInsight({ groupId: "G0000001" }), /id/);
	assert.equal(calls.length, 1);
});

test("getVoiceInsights reads GET /insights/voice with its periods and filters", async () => {
	const { client, calls } = captureClient();
	const domain = new Insights(client);
	const query = {
		groupId: "G0000001",
		startDate: "2026-12-08T00:00:00-05:00",
		endDate: "2026-12-14T23:59:59.999-05:00",
		previousStartDate: "2026-12-01T00:00:00-05:00",
		previousEndDate: "2026-12-07T23:59:59.999-05:00",
		direction: "OUTBOUND",
		callSource: "AI_VOICE,WEBRTC",
		subgroupId: "S0000001",
		number: "+15555550100",
		carrier: "AT&T Wireless",
	};
	await domain.getVoiceInsights({ ...query, options: { token: "session" } });
	assert.equal(calls[0].request.method, "GET");
	assert.equal(calls[0].request.token, "session");
	assert.equal(pathname(calls[0].path), "/insights/voice");
	assert.deepEqual(Object.fromEntries(params(calls[0].path)), query);
	await domain.getVoiceInsights({ groupId: "G0000001", startDate: "2026-12-08", endDate: "2026-12-14" });
	assert.equal(calls[1].path, "/insights/voice?groupId=G0000001&startDate=2026-12-08&endDate=2026-12-14");
});
