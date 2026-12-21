import { test } from "node:test";
import assert from "node:assert/strict";
import { Campaigns } from "../src/domains/Campaigns.js";
import { SignalHouseSDK } from "../src/SignalHouseSDK.js";

/** Build a campaigns domain on a request-capturing client that reuses the real SDK validation and query serializer. */
function captureCampaigns({ enableAdmin = true } = {}) {
	const calls = [];
	const sdk = new SignalHouseSDK({ apiKey: "test", baseUrl: "https://example.invalid" });
	const client = async (path, request) => { calls.push({ path, request }); return { success: true, data: {} }; };
	client._require = sdk._require.bind(sdk);
	client._getQueryString = sdk._getQueryString.bind(sdk);
	return { campaigns: new Campaigns(client, client, enableAdmin), calls };
}

/** The JSON a request body becomes on the wire, where keys left undefined drop out. */
const wire = (body) => JSON.parse(JSON.stringify(body));

const explanation = "Sample messages do not match the use case.";

test("admin.getCNPCampaigns sends every filter, and no query without filters", async () => {
	const { campaigns, calls } = captureCampaigns();
	await campaigns.admin.getCNPCampaigns({ reviewStatus: "PENDING_REVIEW", tcrStatus: "ACTIVE", withdrawn: false, groupId: "G0000001", search: "acme", page: 2, limit: 50, options: { token: "session" } });
	await campaigns.admin.getCNPCampaigns();
	assert.equal(calls[0].path, "/campaign/cnp?reviewStatus=PENDING_REVIEW&tcrStatus=ACTIVE&withdrawn=false&groupId=G0000001&search=acme&page=2&limit=50");
	assert.equal(calls[0].request.method, "GET");
	assert.equal(calls[0].request.token, "session");
	assert.equal(calls[0].request.body, undefined);
	assert.equal(calls[1].path, "/campaign/cnp");
});

test("admin.getCNPCampaign reads the share on its encoded campaign id", async () => {
	const { campaigns, calls } = captureCampaigns();
	await campaigns.admin.getCNPCampaign({ campaignId: "CNP/1" });
	assert.equal(calls[0].path, "/campaign/cnp/CNP%2F1");
	assert.equal(calls[0].request.method, "GET");
});

test("admin.approveCNPCampaign posts the account, subgroup and confirmation", async () => {
	const { campaigns, calls } = captureCampaigns();
	await campaigns.admin.approveCNPCampaign({ campaignId: "CABC123", groupId: "G0000001", subgroupId: "S0000001", confirmAccount: true });
	assert.equal(calls[0].path, "/campaign/cnp/CABC123/approve");
	assert.equal(calls[0].request.method, "POST");
	assert.deepEqual(wire(calls[0].request.body), { groupId: "G0000001", subgroupId: "S0000001", confirmAccount: true });
});

test("admin.declineCNPCampaign sends only the fields it was given", async () => {
	const { campaigns, calls } = captureCampaigns();
	await campaigns.admin.declineCNPCampaign({ campaignId: "CABC123", explanation, rejectionCategories: ["SAMPLE_MESSAGE", "OTHER"] });
	await campaigns.admin.declineCNPCampaign({ campaignId: "CABC123", explanation, rejectionCategories: ["OTHER"], groupId: "G0000001", subgroupId: "S0000001", confirmAccount: true });
	assert.equal(calls[0].path, "/campaign/cnp/CABC123/decline");
	assert.equal(calls[0].request.method, "POST");
	assert.deepEqual(wire(calls[0].request.body), { explanation, rejectionCategories: ["SAMPLE_MESSAGE", "OTHER"] });
	assert.deepEqual(wire(calls[1].request.body), { explanation, rejectionCategories: ["OTHER"], groupId: "G0000001", subgroupId: "S0000001", confirmAccount: true });
});

test("getGroupCNPCampaigns reads the group's page", async () => {
	const { campaigns, calls } = captureCampaigns({ enableAdmin: false });
	await campaigns.getGroupCNPCampaigns({ groupId: "G0000001", page: 2, limit: 50 });
	await campaigns.getGroupCNPCampaigns({ groupId: "G/1" });
	assert.equal(calls[0].path, "/campaign/cnp/group/G0000001?page=2&limit=50");
	assert.equal(calls[0].request.method, "GET");
	assert.equal(calls[1].path, "/campaign/cnp/group/G%2F1");
});

test("a missing input fails before any request, and the staff methods need enableAdmin", async () => {
	const { campaigns, calls } = captureCampaigns();
	await assert.rejects(campaigns.admin.getCNPCampaign({}), /campaignId/);
	await assert.rejects(campaigns.admin.approveCNPCampaign({ campaignId: "CABC123", groupId: "G0000001", confirmAccount: true }), /subgroupId/);
	await assert.rejects(campaigns.admin.declineCNPCampaign({ campaignId: "CABC123", rejectionCategories: ["OTHER"] }), /explanation/);
	await assert.rejects(campaigns.admin.declineCNPCampaign({ campaignId: "CABC123", explanation }), /rejectionCategories/);
	await assert.rejects(campaigns.getGroupCNPCampaigns({}), /groupId/);
	assert.equal(calls.length, 0);
	assert.equal(captureCampaigns({ enableAdmin: false }).campaigns.admin, undefined);
});
