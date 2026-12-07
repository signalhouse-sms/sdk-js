/** @typedef {import('../../SignalHouseSDK.js').RequestOptions} RequestOptions */
/**
 * @template T
 * @typedef {import('../../SignalHouseSDK.js').SdkResponse<T>} SdkResponse
 */

/**
 * @typedef {Object} VoiceWebhookEndpointData
 * @property {string} name - A label for the endpoint, 1–255 characters.
 * @property {string} url - Where to send events: a public http(s) URL.
 * @property {string} [failoverUrl] - Tried when `url` doesn't accept an event; a delivery here counts as delivered.
 * @property {string[]} eventTypes - The events to send, e.g. `["call.completed", "call.missed", "recording.ready"]`.
 *   Call events: call.ringing, call.answered, call.completed, call.failed, call.busy, call.no_answer, call.canceled,
 *   call.missed. Also gather.ended, recording.ready, recording.completed, transcription.completed,
 *   conference.created, conference.participant.joined, conference.participant.left, conference.ended.
 * @property {number} [timeoutSeconds] - Seconds to wait for a response (1–60, default 30; at most 10 are used per attempt).
 */

/**
 * @typedef {Object} VoiceWebhookEndpointUpdate
 * @property {string} [name] - A new label.
 * @property {string} [url] - A new URL.
 * @property {string|null} [failoverUrl] - A new failover URL, or null to remove it.
 * @property {string[]} [eventTypes] - The events to send (replaces the list).
 * @property {boolean} [enabled] - false stops deliveries without deleting the endpoint.
 * @property {number} [timeoutSeconds] - Seconds to wait for a response (1–60).
 */

/**
 * @typedef {Object} ListVoiceWebhookDeliveriesFilters
 * @property {string} [endpointId] - Only deliveries to this endpoint.
 * @property {string} [eventId] - Only attempts for this event (the `meta.event_id` of a delivery).
 * @property {number} [page] - Page number, from 1.
 * @property {number} [limit] - Page size, 1–100 (default 20).
 */

/**
 * Voice webhooks — the endpoints the Voice service sends call, recording and conference events to.
 * Events cover every call on the account, however the number is routed (softphone, forwarding,
 * call flows, programmable call control). Each delivery is signed exactly like the messaging API's
 * webhooks, so `verifyWebhookSignature` from `@signalhouse-sms/sdk/webhooks` verifies it with the
 * endpoint's signing secret. Calls the Voice service mounted under /voice. Accessed via
 * `sdk.voice.webhooks`.
 */
export class Webhooks {
	constructor(client, enableAdmin) {
		this.client = client;
		this.enableAdmin = enableAdmin;
	}

	/**
	 * Register an endpoint. The response includes its signing secret, shown only here and on rotate.
	 * @async
	 * @roles api, admin, developer
	 * @param {Object} params - Request parameters.
	 * @param {VoiceWebhookEndpointData} params.endpointData - The endpoint.
	 * @param {RequestOptions} [params.options] - Additional options for the request.
	 * @throws {Error} If endpointData is missing.
	 * @returns {Promise<SdkResponse<any>>} `{ success, data: { id, name, url, failoverUrl, eventTypes, enabled, timeoutSeconds, signingSecret, createdAt, updatedAt } }` (201).
	 */
	async createEndpoint({ endpointData, options = {} }) {
		this.client._require({ endpointData });
		return this.client(`/voice/api/v1/webhooks/endpoints`, { method: "POST", body: endpointData, ...options });
	}

	/**
	 * List the account's endpoints (without signing secrets).
	 * @async
	 * @roles api, admin, developer, billing, user
	 * @param {Object} [params] - Request parameters.
	 * @param {RequestOptions} [params.options] - Additional options for the request.
	 * @returns {Promise<SdkResponse<any>>} `{ success, data: [{ id, name, url, failoverUrl, eventTypes, enabled, timeoutSeconds, deliveryCount, createdAt, updatedAt }] }`.
	 */
	async listEndpoints({ options = {} } = {}) {
		return this.client(`/voice/api/v1/webhooks/endpoints`, { method: "GET", ...options });
	}

	/**
	 * Get one endpoint and its 20 most recent delivery attempts (without its signing secret).
	 * @async
	 * @roles api, admin, developer, billing, user
	 * @param {Object} params - Request parameters.
	 * @param {string} params.id - The endpoint ID.
	 * @param {RequestOptions} [params.options] - Additional options for the request.
	 * @throws {Error} If id is missing.
	 * @returns {Promise<SdkResponse<any>>} `{ success, data: { ...endpoint, deliveries: [{ id, eventId, attempt, responseStatus, deliveredAt }] } }`.
	 */
	async getEndpoint({ id, options = {} }) {
		this.client._require({ id });
		return this.client(`/voice/api/v1/webhooks/endpoints/${encodeURIComponent(id)}`, { method: "GET", ...options });
	}

	/**
	 * Change an endpoint. Only the fields given change.
	 * @async
	 * @roles api, admin, developer
	 * @param {Object} params - Request parameters.
	 * @param {string} params.id - The endpoint ID.
	 * @param {VoiceWebhookEndpointUpdate} params.endpointData - The changes.
	 * @param {RequestOptions} [params.options] - Additional options for the request.
	 * @throws {Error} If id or endpointData is missing.
	 * @returns {Promise<SdkResponse<any>>} `{ success, data: { ...endpoint } }`.
	 */
	async updateEndpoint({ id, endpointData, options = {} }) {
		this.client._require({ id, endpointData });
		return this.client(`/voice/api/v1/webhooks/endpoints/${encodeURIComponent(id)}`, { method: "PUT", body: endpointData, ...options });
	}

	/**
	 * Delete an endpoint and its delivery history.
	 * @async
	 * @roles api, admin, developer
	 * @param {Object} params - Request parameters.
	 * @param {string} params.id - The endpoint ID.
	 * @param {RequestOptions} [params.options] - Additional options for the request.
	 * @throws {Error} If id is missing.
	 * @returns {Promise<SdkResponse<any>>} `{ success, data: { deleted: true } }`.
	 */
	async deleteEndpoint({ id, options = {} }) {
		this.client._require({ id });
		return this.client(`/voice/api/v1/webhooks/endpoints/${encodeURIComponent(id)}`, { method: "DELETE", ...options });
	}

	/**
	 * Replace an endpoint's signing secret. The old secret stops working immediately.
	 * @async
	 * @roles api, admin, developer
	 * @param {Object} params - Request parameters.
	 * @param {string} params.id - The endpoint ID.
	 * @param {RequestOptions} [params.options] - Additional options for the request.
	 * @throws {Error} If id is missing.
	 * @returns {Promise<SdkResponse<any>>} `{ success, data: { id, name, signingSecret } }`.
	 */
	async rotateEndpointSecret({ id, options = {} }) {
		this.client._require({ id });
		// An empty object rather than no body: the client always declares JSON (see CallFlows.publish).
		return this.client(`/voice/api/v1/webhooks/endpoints/${encodeURIComponent(id)}/rotate-secret`, { method: "POST", body: {}, ...options });
	}

	/**
	 * List delivery attempts, newest first: the request sent and the response received.
	 * @async
	 * @roles api, admin, developer, billing, user
	 * @param {Object} [params] - Request parameters.
	 * @param {ListVoiceWebhookDeliveriesFilters} [params.filters] - Optional filters.
	 * @param {RequestOptions} [params.options] - Additional options for the request.
	 * @returns {Promise<SdkResponse<any>>} `{ success, data: [{ id, webhookEndpointId, eventId, attempt, requestHeaders, requestBody, responseStatus, responseBody, deliveredAt, webhookEndpoint }], page, limit, total }`.
	 */
	async listDeliveries({ filters = {}, options = {} } = {}) {
		const query = new URLSearchParams();
		if (filters.endpointId) query.set("endpoint_id", String(filters.endpointId));
		if (filters.eventId) query.set("event_id", String(filters.eventId));
		if (filters.page !== undefined && filters.page !== null) query.set("page", String(filters.page));
		if (filters.limit !== undefined && filters.limit !== null) query.set("limit", String(filters.limit));
		const qs = query.toString();
		return this.client(qs ? `/voice/api/v1/webhooks/deliveries?${qs}` : `/voice/api/v1/webhooks/deliveries`, { method: "GET", ...options });
	}
}
