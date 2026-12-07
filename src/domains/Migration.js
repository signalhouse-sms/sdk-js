/** @typedef {import('../SignalHouseSDK.js').RequestOptions} RequestOptions */
/**
 * @template T
 * @typedef {import('../SignalHouseSDK.js').SdkResponse<T>} SdkResponse
 */

/**
 * The migration assistant under /migration: move a customer's 10DLC brands, campaigns and numbers from another provider
 * (Twilio today) to Signal House. These methods are for the Signal House portal and may change before the public
 * Migration API ships.
 *
 * Errors carry a code at `details.code`: MIGRATION_NOT_CONFIGURED (400), PROVIDER_CREDENTIALS_REJECTED (400; the
 * provider refused the key, or it was revoked), PROVIDER_KEY_NOT_STANDARD (400; a Twilio Main key), PROVIDER_ACCESS_DENIED
 * (400; the key can't read `details.resource`), PROVIDER_BUSY (429; `details.retryAfterSeconds`), PROVIDER_UNAVAILABLE
 * (502), MIGRATION_RATE_LIMITED (429; `details.retryAfterSeconds`) and CONNECTION_NOT_FOUND (404).
 */
export class Migration {
	/**
	 * Keep the JSON client every migration request goes through.
	 * @param {any} client - The JSON request client
	 * @param {boolean} [enableAdmin] - Whether admin-scoped behaviors are enabled
	 */
	constructor(client, enableAdmin) {
		this.client = client;
		this.enableAdmin = enableAdmin;
	}

	/**
	 * List the providers a customer can move from, with the fields each one's connect form asks for and the provider's
	 * page for managing API keys. Meant for the Signal House portal, and may change.
	 * @async
	 * @roles admin, api, developer, user, billing, signalhouse_admin, signalhouse_user, signalhouse_api
	 * @param {Object} [params] - Optional parameters
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ providers: [{ provider, name, credentialFields: [{ key, label, help, secret? }], apiKeysUrl }] }`
	 */
	async getProviders({ options = {} } = {}) {
		return this.client(`/migration/providers`, { method: "GET", ...options });
	}

	/**
	 * Save a key to an account at another provider for 24 hours, so its records can be read and imported. The key is
	 * checked with the provider first, stored encrypted, and never returned; connecting the same account again replaces
	 * it. For Twilio, use a Standard API key made in the account being moved. Meant for the Signal House portal, and may
	 * change.
	 * @async
	 * @roles admin, api, developer, user
	 * @param {Object} params - The connection
	 * @param {string} params.provider - The provider, e.g. "twilio"
	 * @param {Object} params.credentials - The provider's credential fields, e.g. `{ accountSid, apiKeySid, apiKeySecret }` for Twilio
	 * @param {string} [params.label] - Your own name for the connection, up to 100 characters
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ connection: { connectionId, provider, accountSid, label, expiresAt, createdAt } }`
	 */
	async createConnection({ provider, credentials, label, options = {} }) {
		this.client._require({ provider, credentials });
		const body = { provider, credentials, ...(label !== undefined && { label }) };
		return this.client(`/migration/connections`, { method: "POST", body, ...options });
	}

	/**
	 * List the group's live connections, most recently saved first. Meant for the Signal House portal, and may change.
	 * @async
	 * @roles admin, api, developer, user, billing, signalhouse_admin, signalhouse_user, signalhouse_api
	 * @param {Object} [params] - Optional parameters
	 * @param {string} [params.groupId] - The group to read. Only staff pass it, and they must.
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ connections: [{ connectionId, provider, accountSid, label, expiresAt, createdAt }] }`
	 */
	async getConnections({ groupId, options = {} } = {}) {
		return this.client(`/migration/connections${this.client._getQueryString({ groupId })}`, { method: "GET", ...options });
	}

	/**
	 * Get one live connection. Meant for the Signal House portal, and may change.
	 * @async
	 * @roles admin, api, developer, user, billing, signalhouse_admin, signalhouse_user, signalhouse_api
	 * @param {Object} params - The lookup
	 * @param {string} params.connectionId - The connection (MGC…)
	 * @param {string} [params.groupId] - The group to read. Only staff pass it, and they must.
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ connection }`; 404 CONNECTION_NOT_FOUND when it is missing or expired
	 */
	async getConnection({ connectionId, groupId, options = {} }) {
		this.client._require({ connectionId });
		return this.client(`/migration/connections/${encodeURIComponent(connectionId)}${this.client._getQueryString({ groupId })}`, { method: "GET", ...options });
	}

	/**
	 * Delete a connection and its saved key now, rather than when it expires. Meant for the Signal House portal, and may
	 * change.
	 * @async
	 * @roles admin, api, developer, user
	 * @param {Object} params - The connection
	 * @param {string} params.connectionId - The connection (MGC…)
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ deleted: true }`
	 */
	async deleteConnection({ connectionId, options = {} }) {
		this.client._require({ connectionId });
		return this.client(`/migration/connections/${encodeURIComponent(connectionId)}`, { method: "DELETE", ...options });
	}

	/**
	 * Read the provider account behind a connection: its 10DLC brands and campaigns with their mapped Signal House fields
	 * and source records, its numbers with whether each can be ported, and its Messaging Services with their webhooks.
	 * Read from the provider on every call; nothing is kept. Only one read of a connection runs at a time. Meant for the
	 * Signal House portal, and may change.
	 * @async
	 * @roles admin, api, developer, user
	 * @param {Object} params - The connection
	 * @param {string} params.connectionId - The connection (MGC…)
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ inventory: { connectionId, provider, accountSid, brands, campaigns, phoneNumbers, messagingServices, warnings } }`
	 */
	async getInventory({ connectionId, options = {} }) {
		this.client._require({ connectionId });
		return this.client(`/migration/connections/${encodeURIComponent(connectionId)}/inventory`, { method: "GET", ...options });
	}

	/**
	 * Preview an import: map the brands and campaigns the plan names, run every check the import will run, group the
	 * numbers to port and price it all. Creates nothing, so it needs no `idempotencyKey`; with one, a retry would replay an
	 * old answer. Meant for the Signal House portal, and may change.
	 * @async
	 * @roles admin, api, developer, user
	 * @param {Object} params - The preview
	 * @param {string} params.connectionId - The connection (MGC…)
	 * @param {Object} params.plan - What to bring over
	 * @param {string} params.plan.subgroupId - The existing subgroup everything goes into
	 * @param {Array<{sourceId: string, fields?: Object}>} [params.plan.brands] - The provider's brands, with any Signal House brand fields you fill in or correct
	 * @param {Array<{sourceId: string, fields?: Object, phoneNumbers?: string[]}>} [params.plan.campaigns] - The provider's campaigns (a Twilio campaign's Messaging Service SID), with fields and the Signal House numbers to attach now
	 * @param {string[]} [params.plan.portNumbers] - The provider's numbers to port, e.g. "+15125550100"
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ preview: { valid, brands, campaigns, ports, errors, warnings, fees: { rows, dueNow, total }, wallet: { canCoverDueNow } } }`; each issue is `{ itemType, sourceId, field, code, reason }`
	 */
	async previewImport({ connectionId, plan, options = {} }) {
		this.client._require({ connectionId, plan });
		return this.client(`/migration/connections/${encodeURIComponent(connectionId)}/preview`, { method: "POST", body: plan, ...options });
	}
}
