import { test } from "node:test";
import assert from "node:assert/strict";
import { Agents } from "../src/domains/Agents.js";
import { SignalHouseSDK } from "../src/SignalHouseSDK.js";

const CONVERSATION = { channel: "sms", endpointValue: "14195550100", contactIdentifier: "19185550111" };
const PATH = "/agent/pauses/sms/14195550100/19185550111";

/**
 * A request-capturing client that reuses the real SDK query-string builder.
 * @returns {{agents: Agents, calls: Array<Object>}} - The agents domain and the requests it sent.
 */
function captureAgents() {
	const calls = [];
	const sdk = new SignalHouseSDK({ apiKey: "test", baseUrl: "https://example.invalid" });
	const client = async (path, request) => {
		calls.push({ path, request });
		return { success: true, data: {} };
	};
	client._getQueryString = sdk._getQueryString.bind(sdk);
	client._require = sdk._require.bind(sdk);
	return { agents: new Agents(client, false), calls };
}

test("resumeAgentConversation sends expectedSubgroupId in the query", async () => {
	const { agents, calls } = captureAgents();
	await agents.resumeAgentConversation({ ...CONVERSATION, expectedSubgroupId: "S0000001" });
	assert.deepEqual(calls, [{ path: `${PATH}?expectedSubgroupId=S0000001`, request: { method: "DELETE" } }]);
});

test("resumeAgentConversation without expectedSubgroupId is unchanged", async () => {
	const { agents, calls } = captureAgents();
	await agents.resumeAgentConversation(CONVERSATION);
	assert.deepEqual(calls, [{ path: PATH, request: { method: "DELETE" } }]);
});

test("resumeAgentConversation sends an empty expectedSubgroupId, so the API refuses it", async () => {
	const { agents, calls } = captureAgents();
	await agents.resumeAgentConversation({ ...CONVERSATION, expectedSubgroupId: "" });
	assert.equal(calls[0].path, `${PATH}?expectedSubgroupId=`);
});

test("resumeAgentConversation refuses an expectedSubgroupId that is not a string", async () => {
	const { agents, calls } = captureAgents();
	for (const expectedSubgroupId of [[], ["S0000001"], null, 1]) {
		await assert.rejects(
			agents.resumeAgentConversation({ ...CONVERSATION, expectedSubgroupId }),
			{ name: "SignalHouseValidationError", status: 400 },
		);
	}
	assert.deepEqual(calls, []);
});

test("pauseAgentConversation sends expectedSubgroupId in the body", async () => {
	const { agents, calls } = captureAgents();
	const pauseData = { reason: "human_reply", expectedSubgroupId: "S0000001" };
	await agents.pauseAgentConversation({ ...CONVERSATION, pauseData });
	await agents.pauseAgentConversation(CONVERSATION);
	assert.deepEqual(calls, [
		{ path: PATH, request: { method: "PUT", body: pauseData } },
		{ path: PATH, request: { method: "PUT", body: {} } },
	]);
});
