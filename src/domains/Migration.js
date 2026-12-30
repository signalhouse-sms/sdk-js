/** @typedef {import('../SignalHouseSDK.js').RequestOptions} RequestOptions */
/**
 * @template T
 * @typedef {import('../SignalHouseSDK.js').SdkResponse<T>} SdkResponse
 */

/**
 * The migration assistant under /migration: move a customer's 10DLC brands, campaigns and numbers from another provider
 * (Twilio today) to Signal House. These methods are for the Signal House portal and the Signal House MCP, and may
 * change before the public Migration API ships.
 *
 * Errors carry a code at `details.code`: MIGRATION_NOT_CONFIGURED (400), PROVIDER_CREDENTIALS_REJECTED (400; the
 * provider refused the credentials, or the saved key was revoked), PROVIDER_KEY_NOT_CREATED (400; a Twilio Main key or
 * Auth Token couldn't make the Standard key the import uses), PROVIDER_ACCESS_DENIED (400; the key can't read
 * `details.resource`), PROVIDER_BUSY (429; `details.retryAfterSeconds`), PROVIDER_UNAVAILABLE
 * (502), MIGRATION_RATE_LIMITED (429; `details.retryAfterSeconds`), CONNECTION_NOT_FOUND (404), JOB_ALREADY_CREATED (409;
 * the connection already made the job `details.jobId`, and its key was deleted then), JOB_NOT_FOUND (404),
 * ITEM_NOT_FOUND (404), MIGRATION_PLAN_INVALID (400; `details.errors`, `details.warnings`), MIGRATION_FEES_CHANGED (409;
 * `details.fees`), INSUFFICIENT_FUNDS (402; `details.dueNow`), ITEM_NOT_ACTIONABLE (409), NUMBERS_NOT_ASSIGNABLE (400;
 * `details.numbers`, each `{ phoneNumber, reason }`), CONNECT_LINK_NOT_FOUND (404; the connect link doesn't exist, has
 * expired or belongs to another account) and CONNECT_LINK_USED (409; a connection was already saved through the link).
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
	 * List the providers a customer can move from, with the fields each one's connect form asks for. The provider's page
	 * for managing API keys depends on the account, so getJob gives it as the job's `apiKeysUrl`. Meant for the Signal
	 * House portal, and may change.
	 * @async
	 * @roles admin, api, developer, user, billing, signalhouse_admin, signalhouse_user, signalhouse_api
	 * @param {Object} [params] - Optional parameters
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ providers: [{ provider, name, credentialFields: [{ key, label, help, secret? }], credentialMethods?: [{ key, label, help, fields }] }] }`. `credentialMethods` lists the ways to connect when there is more than one, each with its own fields; for Twilio, an API key or the Auth Token
	 */
	async getProviders({ options = {} } = {}) {
		return this.client(`/migration/providers`, { method: "GET", ...options });
	}

	/**
	 * Save a key to an account at another provider for 24 hours, so its records can be read and imported. The
	 * credentials are checked with the provider first; the key is stored encrypted and never returned, and connecting
	 * the same account again replaces it. For Twilio, give a Standard or Main API key made in the account being moved, or
	 * the account's Auth Token. A Standard key is kept as given. A Main key or the Auth Token is used once to make a
	 * Standard key named "Signal House Migration Assistant" in the account, and only that key is kept. Meant for the
	 * Signal House portal, and may change.
	 * @async
	 * @roles admin, api, developer, user
	 * @param {Object} params - The connection
	 * @param {string} params.provider - The provider, e.g. "twilio"
	 * @param {Object} params.credentials - The provider's credential fields. For Twilio, `{ accountSid, apiKeySid, apiKeySecret }` or `{ accountSid, authToken }`
	 * @param {string} [params.label] - Your own name for the connection, up to 100 characters
	 * @param {string} [params.connectLinkId] - A connect link (MGL…) from createConnectLink. Saving completes it, so getConnectLink then gives this connection's id. Refused before any provider call when the link is missing, expired or another account's (404 CONNECT_LINK_NOT_FOUND), already used (409 CONNECT_LINK_USED), or made for another provider (400)
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ connection: { connectionId, provider, accountSid, label, expiresAt, createdAt } }`
	 */
	async createConnection({ provider, credentials, label, connectLinkId, options = {} }) {
		this.client._require({ provider, credentials });
		const body = { provider, credentials, ...(label !== undefined && { label }), ...(connectLinkId != null && { connectLinkId }) };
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
	 * Make a one-time link, good for 15 minutes, that opens a Signal House portal page of its own for connecting one
	 * provider. Hand it to the customer: they sign in as usual and enter the provider key on that page, never in a chat.
	 * Saving the connection there completes the link, and getConnectLink then gives the connection id. The link signs
	 * nobody in, and only the account that made it can use or read it. Meant for the Signal House portal and MCP, and
	 * may change.
	 * @async
	 * @roles admin, api, developer, user
	 * @param {Object} params - The link
	 * @param {string} params.provider - The provider, e.g. "twilio"
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ connectLink: { linkId, provider, status, url, expiresAt, createdAt } }`, where `url` goes through the portal's sign-in page; 429 MIGRATION_RATE_LIMITED after 20 links an hour per account
	 */
	async createConnectLink({ provider, options = {} }) {
		this.client._require({ provider });
		return this.client(`/migration/connect-links`, { method: "POST", body: { provider }, ...options });
	}

	/**
	 * Get one connect link, to learn whether the customer has saved the connection yet, which connection it is, and
	 * which AI tool asked for the link.
	 * Meant for the Signal House portal and MCP, and may change.
	 * @async
	 * @roles admin, api, developer, user, billing, signalhouse_admin, signalhouse_user, signalhouse_api
	 * @param {Object} params - The lookup
	 * @param {string} params.linkId - The link (MGL…)
	 * @param {string} [params.groupId] - The group to read. Only staff pass it, and they must.
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ connectLink: { linkId, provider, status, connectionId, expiresAt, createdAt, completedAt, requestedBy } }`; `status` is PENDING until a connection is saved through the link, then COMPLETED with its `connectionId`; `requestedBy` is the tool as `{ name, host, verified }`, or null when it can't be named, as for a link made with an API key: `name` is the name the tool gave itself, `host` its web host, or null unless every redirect it registered is https on that one host, and `verified` whether Signal House vouches for it; 404 CONNECT_LINK_NOT_FOUND when it is missing, expired or another account's
	 */
	async getConnectLink({ linkId, groupId, options = {} }) {
		this.client._require({ linkId });
		return this.client(`/migration/connect-links/${encodeURIComponent(linkId)}${this.client._getQueryString({ groupId })}`, { method: "GET", ...options });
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
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ preview: { valid, brands, campaigns, ports, errors, warnings, fees: { rows, dueNow, total }, wallet: { canCoverDueNow } } }`; each issue is `{ itemType, sourceId, field, code, reason }`; `warnings` never make a plan invalid, and a brand whose EIN your group already registered gets one with the code BRAND_EIN_REGISTERED. A plan with a campaign gets one with the `itemType` ACCOUNT and the code ACCOUNT_UNVERIFIED while your account isn't verified, so its campaigns can't be registered yet, or ACCOUNT_VERIFICATION_PENDING while its verification isn't finished
	 */
	async previewImport({ connectionId, plan, options = {} }) {
		this.client._require({ connectionId, plan });
		return this.client(`/migration/connections/${encodeURIComponent(connectionId)}/preview`, { method: "POST", body: plan, ...options });
	}

	/**
	 * Create a migration job from a connection's plan. The preview runs again first, and nothing is created when the plan
	 * has problems (MIGRATION_PLAN_INVALID), the fee total isn't the one accepted (MIGRATION_FEES_CHANGED: preview again
	 * and accept the new total) or the wallet can't cover the brand fees due now (INSUFFICIENT_FUNDS). Then the job is
	 * saved, the connection's key is deleted, and each brand is queued through the normal brand create. Each campaign is
	 * held on the job until its brand is verified and it has numbers, then submitted in the background.
	 *
	 * A connection makes at most one job. Pass `options.idempotencyKey`, and retry a lost response with the same key and
	 * request to get the first response back. A request naming a connection that already made a job answers
	 * JOB_ALREADY_CREATED (409) with `details.jobId`, the job it made. For the Signal House portal; may change
	 * @async
	 * @roles admin, api, developer, user
	 * @param {Object} params - The job
	 * @param {string} params.connectionId - The connection (MGC…)
	 * @param {Object} params.plan - What to bring over, as for previewImport: `{ subgroupId, brands, campaigns, portNumbers }`
	 * @param {number} params.acceptedFeeTotal - The preview's `fees.total`, in microdollars, that was accepted
	 * @param {RequestOptions} [params.options] - Additional options for the request, such as `idempotencyKey`
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ job }`, the job view getJob returns
	 */
	async createJob({ connectionId, plan, acceptedFeeTotal, options = {} }) {
		this.client._require({ connectionId, plan, acceptedFeeTotal });
		return this.client(`/migration/jobs`, { method: "POST", body: { connectionId, plan, acceptedFeeTotal }, ...options });
	}

	/**
	 * List the group's migration jobs, newest first, each with its items and status read live. For the Signal House
	 * portal; may change
	 * @async
	 * @roles admin, api, developer, user, billing, signalhouse_admin, signalhouse_user, signalhouse_api
	 * @param {Object} [params] - Optional parameters
	 * @param {string} [params.groupId] - The group; staff only, required for staff
	 * @param {number} [params.page] - The page, from 1 (default 1)
	 * @param {number} [params.limit] - Jobs per page (default 20, at most 100)
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ jobs, total, page, limit }`, each job as getJob returns it
	 */
	async getJobs({ groupId, page, limit, options = {} } = {}) {
		return this.client(`/migration/jobs${this.client._getQueryString({ groupId, page, limit })}`, { method: "GET", ...options });
	}

	/**
	 * Get one migration job, with every item's status read live from the brands, campaigns and port requests it made.
	 * `status` is NEEDS_ATTENTION while something waits for you (a port request on hold among them), IN_PROGRESS while
	 * carriers review, PORTING while port requests are under way, then COMPLETED or COMPLETED_WITH_ERRORS; `open` stays
	 * true until every brand and campaign has settled and every requested number has ported, `registering` until every
	 * brand and campaign has settled, and `numbersAtProvider` until every number of an open port item has ported. Each item's `error` is `{ code, message, fields, at }`, where
	 * `fields` names the campaign fields a retry can correct; a skipped item's is null. Brand items carry `brand`,
	 * campaign items `campaign`, `waitingFor` (NUMBERS, BRAND, FUNDS or VERIFICATION) and, while a retry is offered,
	 * `campaignData`, the campaign fields Signal House holds for it. `campaign.blockedByVerification` is true when the
	 * campaign was stopped on its way to the carriers because your account wasn't verified; `waitingFor` is VERIFICATION
	 * until the account can register campaigns, and then the campaign has to be appealed, because nothing sends it
	 * again. They also carry `submitFee`: what submitting the campaign will cost in
	 * microdollars, or null once it can't be submitted or when the fee can't be read. Port items carry `readyToPort`, `notReadyReason`, `coverage`
	 * (`{ notRequested, requested, onHold, ported }`, each a list of the item's numbers), `portRequests` (each
	 * `{ id, status, onHoldReason, createdAt }`), `numbersArrived` and `prefill`, the fields a port request is opened
	 * with, which include the business name and owner's address of the numbers' brand when there is one. For the Signal
	 * House portal; may change
	 * @async
	 * @roles admin, api, developer, user, billing, signalhouse_admin, signalhouse_user, signalhouse_api
	 * @param {Object} params - The lookup
	 * @param {string} params.jobId - The job (MGJ…)
	 * @param {string} [params.groupId] - The group; staff only, required for staff
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ job: { jobId, provider, sourceAccountSid, subgroupId, keyCreatedBySignalHouse, createdKeyName, apiKeysUrl, jobUrl, feeTotal, open, registering, numbersAtProvider, status, counts, items } }`, where `keyCreatedBySignalHouse` says Signal House made the job's key in the provider account, `createdKeyName` is that key's name (null otherwise), `apiKeysUrl` is the provider's page for that account's API keys and `jobUrl` is the job's page in the portal (through its sign-in). An OPEN port item also has `portRequestUrl`, the portal's port form prefilled for it, null in any other state; 404 JOB_NOT_FOUND
	 */
	async getJob({ jobId, groupId, options = {} }) {
		this.client._require({ jobId });
		return this.client(`/migration/jobs/${encodeURIComponent(jobId)}${this.client._getQueryString({ groupId })}`, { method: "GET", ...options });
	}

	/**
	 * Act on one item of a migration job: `attachNumbers` attaches Signal House numbers to a campaign that hasn't been
	 * submitted or whose submit failed, replacing those attached; `skip` skips a campaign, dismisses a rejected one, or
	 * skips a port item; `retry` submits a failed campaign again, or one waiting for funds, with any corrected `fields`.
	 * An action that doesn't fit the item's state answers ITEM_NOT_ACTIONABLE (409); numbers that can't join answer
	 * NUMBERS_NOT_ASSIGNABLE; fields with problems answer MIGRATION_PLAN_INVALID. For the Signal House portal; may change
	 * @async
	 * @roles admin, api, developer, user
	 * @param {Object} params - The action
	 * @param {string} params.jobId - The job (MGJ…)
	 * @param {string} params.itemId - The item (MGI…)
	 * @param {"attachNumbers"|"skip"|"retry"} params.action - What to do
	 * @param {string[]} [params.phoneNumbers] - attachNumbers only: the Signal House numbers, e.g. "+15125550100"
	 * @param {Object} [params.fields] - retry only: Signal House campaign fields to change
	 * @param {RequestOptions} [params.options] - Additional options for the request, such as `idempotencyKey`
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ job }`, the job view after the action
	 */
	async updateJobItem({ jobId, itemId, action, phoneNumbers, fields, options = {} }) {
		this.client._require({ jobId, itemId, action });
		const body = { action, ...(phoneNumbers !== undefined && { phoneNumbers }), ...(fields !== undefined && { fields }) };
		return this.client(`/migration/jobs/${encodeURIComponent(jobId)}/items/${encodeURIComponent(itemId)}`, { method: "PUT", body, ...options });
	}
}
