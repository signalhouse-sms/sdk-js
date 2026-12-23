import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import axios from "axios";
import { SignalHouseSDK } from "../src/SignalHouseSDK.js";

let sent;

beforeEach(() => {
	sent = [];
	axios.defaults.adapter = async (config) => {
		sent.push(config);
		return { data: {}, status: 201, statusText: "Created", headers: {}, config };
	};
});

const message = { senderPhoneNumber: "15550000001", recipientPhoneNumbers: ["15550000002"], messageBody: "hi" };

test("maxQueueSeconds goes on the wire only when set", async () => {
	const sdk = new SignalHouseSDK({ apiKey: "test", baseUrl: "https://example.invalid" });
	for (const method of ["sendSMS", "sendMMS", "sendGroupMessage"]) {
		sent = [];
		await sdk.messages[method]({ ...message, maxQueueSeconds: 120 });
		await sdk.messages[method](message);
		const [set, unset] = sent.map((config) => config.data);
		if (method === "sendSMS") {
			assert.equal(JSON.parse(set).maxQueueSeconds, 120);
			assert.equal("maxQueueSeconds" in JSON.parse(unset), false);
		} else {
			assert.equal(set.get("maxQueueSeconds"), "120");
			assert.equal(unset.has("maxQueueSeconds"), false);
		}
	}
});
