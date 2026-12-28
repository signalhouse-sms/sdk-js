/** @typedef {import('../SignalHouseSDK.js').RequestOptions} RequestOptions */
/**
 * @template T
 * @typedef {import('../SignalHouseSDK.js').SdkResponse<T>} SdkResponse
 */

export class Groups {
	constructor(client, enableAdmin) {
		this.client = client;
		this.enableAdmin = enableAdmin;

		// Hidden Admin namespace INSIDE the domain
		if (enableAdmin) {
			this.admin = {
				/**
					 * Get resource counts grouped by group ID. Only signalhouse_admin can query all groups;
					 * every other allowed role is restricted to its JWT group scope.
				 * @async
					 * @roles signalhouse, api, admin, developer, billing, user
				 * @param {Object} [params] - Optional group-count filters and pagination.
				 * @param {string} [params.groupId] - Restrict results to a group.
				 * @param {number} [params.limit] - Maximum rows to return.
				 * @param {number} [params.offset] - Rows to skip; requires limit.
				 * @param {RequestOptions} [params.options] - Additional options for the request.
				 * @returns {Promise<SdkResponse<any>>} - Group-level resource count rows.
				 */
				getGroupCounts: async ({ groupId, limit, offset, options = {} } = {}) => {
					const queryString = this.client._getQueryString({ groupId, limit, offset });
					return this.client(`/group/counts${queryString}`, { method: "GET", ...options });
				},

				/**
				 * Get a group's staff dashboard figures for a date range: messaging per region and channel, month-over-month
				 * growth, campaign counts by status, messaging and spend trends by month and week, and revenue. Only the most
				 * specific id filter applies (phoneNumber, then campaignId, brandId, subgroupId). Spend follows only a subgroup
				 * filter. `me.canSeeRevenue` says whether the caller's role may see the revenue card.
				 * @async
				 * @roles signalhouse
				 * @param {Object} params - The dashboard filters.
				 * @param {string} params.groupId - The group.
				 * @param {string} [params.startDate] - First day, "YYYY-MM-DD" UTC; send with endDate. Default: the last 30 days.
				 * @param {string} [params.endDate] - Last day, "YYYY-MM-DD" UTC; at most 366 days after startDate, both included.
				 * @param {string|string[]} [params.subgroupId] - Only these subgroups.
				 * @param {string|string[]} [params.brandId] - Only these brands.
				 * @param {string|string[]} [params.campaignId] - Only these campaigns.
				 * @param {string|string[]} [params.phoneNumber] - Only these numbers.
				 * @param {string|string[]} [params.channel] - Only these channels: "tenDLC", "tollFree", "shortCode", "virtualLongCode".
				 * @param {string|string[]} [params.region] - Only these regions: "US", "CA", "GB".
				 * @param {RequestOptions} [params.options] - Additional options for the request.
				 * @returns {Promise<SdkResponse<any>>} - `{ range, filters, me, messaging, campaignStatus, trends, revenue }`.
				 */
				getDashboard: async ({ groupId, startDate, endDate, subgroupId, brandId, campaignId, phoneNumber, channel, region, options = {} }) => {
					this.client._require({ groupId });
					const queryString = this.client._getQueryString({ groupId, startDate, endDate, subgroupId, brandId, campaignId, phoneNumber, channel, region });
					return this.client(`/group/dashboard${queryString}`, { method: "GET", ...options });
				},

				/**
				 * Get a group's staff Messaging Insights for a date range: the rates line and segment split, channels, failure
				 * reasons, campaigns and numbers over the 5% opt-out line, growth by period, compliance, reply sentiment,
				 * delivery by carrier and the ten busiest numbers. Only the most specific id filter applies (phoneNumber, then
				 * campaignId, brandId, subgroupId); channel and region narrow every figure.
				 * @async
				 * @roles signalhouse
				 * @param {Object} params - The filters.
				 * @param {string} params.groupId - The group.
				 * @param {string} [params.startDate] - First day, "YYYY-MM-DD" UTC; send with endDate. Default: the last 30 days.
				 * @param {string} [params.endDate] - Last day, "YYYY-MM-DD" UTC; at most 366 days after startDate, both included.
				 * @param {string|string[]} [params.subgroupId] - Only these subgroups.
				 * @param {string|string[]} [params.brandId] - Only these brands.
				 * @param {string|string[]} [params.campaignId] - Only these campaigns.
				 * @param {string|string[]} [params.phoneNumber] - Only these numbers.
				 * @param {string|string[]} [params.channel] - Only these channels: "tenDLC", "tollFree", "shortCode", "virtualLongCode".
				 * @param {string|string[]} [params.region] - Only these regions: "US", "CA", "GB".
				 * @param {string} [params.period] - Growth and sentiment-trend buckets: "day", "week" or "month". Default: day up to 27 days, else week.
				 * @param {RequestOptions} [params.options] - Additional options for the request.
				 * @returns {Promise<SdkResponse<any>>} - `{ range, filters, totals, segments, channels, errors, optOut, growth, compliance, sentiment, carriers, numbers }`.
				 */
				getMessagingInsights: async ({ groupId, startDate, endDate, subgroupId, brandId, campaignId, phoneNumber, channel, region, period, options = {} }) => {
					this.client._require({ groupId });
					const queryString = this.client._getQueryString({ groupId, startDate, endDate, subgroupId, brandId, campaignId, phoneNumber, channel, region, period });
					return this.client(`/group/messaging-insights${queryString}`, { method: "GET", ...options });
				},

				/**
				 * List staff notes about a group, newest first.
				 * @async
				 * @roles signalhouse
				 * @param {Object} params - The parameters.
				 * @param {string} params.groupId - The group.
				 * @param {string} [params.kind] - Only this kind: "general", "onboarding", "kyc", "compliance", "check_in", "pricing" or "credit".
				 * @param {number} [params.page] - The page, from 1.
				 * @param {number} [params.limit] - Notes per page, 25 by default and at most 100.
				 * @param {RequestOptions} [params.options] - Additional options for the request.
				 * @throws {Error} - When groupId is missing.
				 * @returns {Promise<SdkResponse<any>>} - `{ notes, total, counts }`; `counts` holds how many notes there are of each kind.
				 */
				getNotes: async ({ groupId, kind, page, limit, options = {} }) => {
					this.client._require({ groupId });
					return this.client(`/group/notes${this.client._getQueryString({ groupId, kind, page, limit })}`, { method: "GET", ...options });
				},

				/**
				 * Get one staff note.
				 * @async
				 * @roles signalhouse
				 * @param {Object} params - The parameters.
				 * @param {string} params.noteId - The note.
				 * @param {RequestOptions} [params.options] - Additional options for the request.
				 * @throws {Error} - When noteId is missing.
				 * @returns {Promise<SdkResponse<any>>} - The note.
				 */
				getNote: async ({ noteId, options = {} }) => {
					this.client._require({ noteId });
					return this.client(`/group/notes/${encodeURIComponent(noteId)}`, { method: "GET", ...options });
				},

				/**
				 * Write a staff note about a group.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} params - The parameters.
				 * @param {string} params.groupId - The group.
				 * @param {string} params.kind - "general", "onboarding", "kyc", "compliance", "check_in", "pricing" or "credit".
				 * @param {string|null} [params.title] - A title, at most 200 characters.
				 * @param {string} params.body - Markdown, at most 50,000 characters.
				 * @param {Array<{uploadId: string, fileName: string}>} [params.uploads] - Files uploaded with a createNoteUpload form.
				 * @param {RequestOptions} [params.options] - Additional options for the request.
				 * @throws {Error} - When groupId, kind or body is missing.
				 * @returns {Promise<SdkResponse<any>>} - The note.
				 */
				createNote: async ({ groupId, kind, title, body, uploads, options = {} }) => {
					this.client._require({ groupId, kind, body });
					return this.client("/group/notes", { method: "POST", body: { groupId, kind, title, body, uploads }, ...options });
				},

				/**
				 * Save a staff note's next version. Answers 409 when someone else saved the note after `version`.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} params - The parameters.
				 * @param {string} params.noteId - The note.
				 * @param {number} params.version - The version being edited.
				 * @param {string} params.kind - "general", "onboarding", "kyc", "compliance", "check_in", "pricing" or "credit".
				 * @param {string|null} [params.title] - The title; null for none.
				 * @param {string} params.body - Markdown, at most 50,000 characters.
				 * @param {string[]} params.keepFileIds - The note's files to keep; the others are removed.
				 * @param {Array<{uploadId: string, fileName: string}>} [params.uploads] - Files uploaded with a createNoteUpload form.
				 * @param {RequestOptions} [params.options] - Additional options for the request.
				 * @throws {Error} - When noteId, version, kind, body or keepFileIds is missing.
				 * @returns {Promise<SdkResponse<any>>} - The note.
				 */
				updateNote: async ({ noteId, version, kind, title = null, body, keepFileIds, uploads, options = {} }) => {
					this.client._require({ noteId, version, kind, body, keepFileIds });
					return this.client(`/group/notes/${encodeURIComponent(noteId)}`, { method: "PUT", body: { version, kind, title, body, keepFileIds, uploads }, ...options });
				},

				/**
				 * Delete a staff note. Only its author or a Signal House admin may; its history stays.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} params - The parameters.
				 * @param {string} params.noteId - The note.
				 * @param {RequestOptions} [params.options] - Additional options for the request.
				 * @throws {Error} - When noteId is missing.
				 * @returns {Promise<SdkResponse<any>>} - `{ noteId, deleted }`.
				 */
				deleteNote: async ({ noteId, options = {} }) => {
					this.client._require({ noteId });
					return this.client(`/group/notes/${encodeURIComponent(noteId)}`, { method: "DELETE", ...options });
				},

				/**
				 * Get every version of a staff note, or every note change in a group, newest first. Send noteId or groupId, not both.
				 * @async
				 * @roles signalhouse
				 * @param {Object} params - The parameters.
				 * @param {string} [params.noteId] - The note; a deleted one still has its history.
				 * @param {string} [params.groupId] - The group.
				 * @param {number} [params.page] - The page, from 1.
				 * @param {number} [params.limit] - Versions per page, 25 by default and at most 100.
				 * @param {RequestOptions} [params.options] - Additional options for the request.
				 * @returns {Promise<SdkResponse<any>>} - `{ revisions, total }`.
				 */
				getNoteHistory: async ({ noteId, groupId, page, limit, options = {} }) => {
					return this.client(`/group/notes/history${this.client._getQueryString({ noteId, groupId, page, limit })}`, { method: "GET", ...options });
				},

				/**
				 * Get a signed form to upload one note file with: post every field, then the file in a field named `file`. Send the
				 * `uploadId` with createNote or updateNote to attach it. An upload no note claims is deleted after a day.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} params - The parameters.
				 * @param {string} params.groupId - The group.
				 * @param {string} params.fileName - The name, ending in pdf, png, jpg, jpeg, xlsx, docx, csv or txt.
				 * @param {number} params.size - Bytes, at most 25 MB.
				 * @param {RequestOptions} [params.options] - Additional options for the request.
				 * @throws {Error} - When groupId, fileName or size is missing.
				 * @returns {Promise<SdkResponse<any>>} - `{ uploadId, upload: { url, fields } }`.
				 */
				createNoteUpload: async ({ groupId, fileName, size, options = {} }) => {
					this.client._require({ groupId, fileName, size });
					return this.client("/group/notes/uploads", { method: "POST", body: { groupId, fileName, size }, ...options });
				},

				/**
				 * Get a link that downloads a note's file for five minutes.
				 * @async
				 * @roles signalhouse
				 * @param {Object} params - The parameters.
				 * @param {string} params.noteId - The note.
				 * @param {string} params.fileId - The file.
				 * @param {RequestOptions} [params.options] - Additional options for the request.
				 * @throws {Error} - When noteId or fileId is missing.
				 * @returns {Promise<SdkResponse<any>>} - `{ url, expiresAt }`.
				 */
				getNoteFile: async ({ noteId, fileId, options = {} }) => {
					this.client._require({ noteId, fileId });
					return this.client(`/group/notes/${encodeURIComponent(noteId)}/files/${encodeURIComponent(fileId)}`, { method: "GET", ...options });
				},

				/**
				 * Get when a group registered and first reached each launch step: number purchased, brand verified, campaign
				 * created, campaign approved and first message sent. A step is null until it happens.
				 * @async
				 * @roles signalhouse
				 * @param {Object} params - The parameters.
				 * @param {string} params.groupId - The group.
				 * @param {RequestOptions} [params.options] - Additional options for the request.
				 * @returns {Promise<SdkResponse<any>>} - `{ registeredAt, steps }`.
				 */
				getLaunch: async ({ groupId, options = {} }) => {
					this.client._require({ groupId });
					const queryString = this.client._getQueryString({ groupId });
					return this.client(`/group/launch${queryString}`, { method: "GET", ...options });
				},

				/**
				 * Get a list of all groups with optional pagination, search, filters and sort
				 * @async
				 * @roles signalhouse
				 * @param {Object} params - The parameters for getting groups
				 * @param {number} [params.page] - The page number for pagination
				 * @param {number} [params.limit] - The number of items per page
				 * @param {string|string[]} [params.search] - One value or several, every one must match. Each is free text, found in
				 *   the Group ID, group name or company name, or `field:term` to search groupId, groupName or groupCompanyName only.
				 *   Each term is 3 to 100 characters, and at most 5 values
				 * @param {boolean} [params.includeTotal] - With page and limit, return `{ data, total, page, limit, totalPages }`
				 * @param {string} [params.sortBy] - "groupId", "groupName", "groupCompanyName", "createdAt", "status", "complianceStatus",
				 *   or a summary field: "subgroups", "brands", "campaigns", "phoneNumbers", "subscriptionName" or "renewalDate". Without
				 *   it a search is in relevance order and any other list is in groupId order
				 * @param {string} [params.sortOrder] - Direction of sortBy ("asc" or "desc", default "desc")
				 * @param {string|string[]} [params.status] - Only groups in one of these statuses
				 * @param {string[]} [params.groupIds] - Only these groups, at most 100
				 * @param {string|string[]} [params.complianceStatus] - Only groups in one of these KYC states ("unverified", "pending", "verified", "rejected")
				 * @param {string|string[]} [params.products] - Only groups that selected one of these products at signup
				 * @param {string|string[]} [params.subscriptionTemplateId] - Only groups on one of these plans; "custom" is a plan with no template
				 * @param {string|string[]} [params.renewalMonth] - Only groups whose plan renews in one of these months ("YYYY-MM", UTC)
				 * @param {boolean} [params.includeSummary] - Add `summary` to each group: its stored counts, current plan and products,
				 *   each null until first stored, and its available balance, account owner and CSM names, read for the page
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} - The list of groups returned from the server, or the envelope with includeTotal
				 */
				getGroups: async ({ page, limit, search, includeTotal, sortBy, sortOrder, status, groupIds, complianceStatus, products, subscriptionTemplateId, renewalMonth, includeSummary, options = {} }) => {
					const filters = { page, limit, search, includeTotal, sortBy, sortOrder, status, groupIds, complianceStatus, products, subscriptionTemplateId, renewalMonth, includeSummary };
					const queryString = this.client._getQueryString(filters);
					return this.client(`/group${queryString}`, { method: "GET", ...options });
				},

				/**
				 * Create a new group with the specified group data
				 * @async
				 * @roles signalhouse
				 * @param {Object} params - The parameters for creating a new group
				 * @param {Object} params.groupData - The data for the new group, including required fields such as groupName. Optionally accepts `psPartnerKey` and `ownerEmail` to credit a referring partner.
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @throws {Error} Throws an error if the groupData parameter is missing or if required fields within groupData are missing
				 * @returns {Promise<SdkResponse<any>>} - The created group object returned from the server
				 */
				createGroup: async ({ groupData, options = {} }) => {
					this.client._require({ groupData: groupData });
					return this.client(`/group`, { method: "POST", body: groupData, ...options });
				},

				/**
				 * Record a GHL-app or Shopify-app install's registration for the per-surface
				 * customer-lifecycle webhook system. Call this right after admin.createGroup when
				 * provisioning a group outside the Portal's self-registration flow (which records
				 * itself automatically) — without it, the group never fires a registration webhook and
				 * is never eligible for the "registered but no brand submitted" staleness webhook.
				 * @async
				 * @roles signalhouse_api, signalhouse_admin
				 * @param {Object} params - The parameters for recording a registration
				 * @param {string} params.groupId - The just-provisioned group's ID
				 * @param {string} params.registrationSource - Which surface provisioned this group ("ghl" or "shopify")
				 * @param {string} [params.firstName] - The account owner's first name
				 * @param {string} [params.fullName] - The account owner's full name
				 * @param {string} [params.email] - The account owner's email
				 * @param {string} [params.phone] - The account owner's phone number
				 * @param {string} [params.estimatedVolume] - Estimated monthly message volume
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @throws {Error} Throws an error if the groupId or registrationSource parameter is missing
				 * @returns {Promise<SdkResponse<any>>} - `{ success: true }`
				 */
				recordLifecycleRegistration: async ({ groupId, registrationSource, firstName, fullName, email, phone, estimatedVolume, options = {} }) => {
					this.client._require({ groupId, registrationSource });
					return this.client(`/group/lifecycle/registration`, {
						method: "POST",
						body: { groupId, registrationSource, firstName, fullName, email, phone, estimatedVolume },
						...options,
					});
				},

				/**
				 * Delete a group with the specified group ID
				 * @async
				 * @roles signalhouse
				 * @param {Object} params - The parameters for deleting a group
				 * @param {string} params.groupId - The ID of the group to delete
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @throws {Error} Throws an error if the groupId parameter is missing
				 * @returns {Promise<SdkResponse<any>>} - The deleted group object returned from the server
				 */
				deleteGroup: async ({ groupId, options = {} }) => {
					this.client._require({ groupId });
					const safeGroupId = encodeURIComponent(groupId);
					return this.client(`/group/${safeGroupId}`, { method: "DELETE", ...options });
				},

				/**
				 * Set a group's KYC complianceStatus. Only flips the field — it does not
				 * trigger any lockout side effects (halted sends, revoked API keys, etc.) for "rejected".
				 * @async
				 * @roles signalhouse
				 * @param {Object} params - The parameters for updating a group's compliance status
				 * @param {string} params.groupId - The ID of the group to update
				 * @param {string} params.complianceStatus - One of "unverified", "pending", "verified", "rejected"
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @throws {Error} Throws an error if the groupId or complianceStatus parameter is missing
				 * @returns {Promise<SdkResponse<any>>} - The updated group object returned from the server
				 */
				updateComplianceStatus: async ({ groupId, complianceStatus, options = {} }) => {
					this.client._require({ groupId, complianceStatus });
					const safeGroupId = encodeURIComponent(groupId);
					return this.client(`/group/${safeGroupId}/compliance-status`, { method: "PUT", body: { complianceStatus }, ...options });
				},

				/**
				 * Link an external tenant (GHL/Shopify) to a V2 group (server-to-server). Exchanges a
				 * single-use link token for a canonical group, adopting an empty portal group, repointing
				 * to an existing group, or flagging for manual review.
				 * @async
				 * @roles signalhouse
				 * @param {Object} params - The parameters for linking an external account
				 * @param {string} params.linkToken - The single-use external-link token minted by the portal user
				 * @param {string} params.externalSystem - The external system ("ghl" or "shopify")
				 * @param {string} params.externalId - The external tenant identifier
				 * @param {string} [params.existingGroupId] - An existing V2 group ID to repoint to, if any
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @throws {Error} Throws an error if linkToken, externalSystem, or externalId is missing
				 * @returns {Promise<SdkResponse<any>>} - The link outcome ({ status, canonicalGroupId, ... })
				 */
				linkExternal: async ({ linkToken, externalSystem, externalId, existingGroupId, options = {} }) => {
					this.client._require({ linkToken, externalSystem, externalId });
					return this.client(`/group/link-external`, {
						method: "POST",
						body: { linkToken, externalSystem, externalId, ...(existingGroupId ? { existingGroupId } : {}) },
						...options,
					});
				},
			};
		}
	}

	/**
	 * Get details of a group by its ID
	 * @async
	 * @roles api, admin, developer, billing, user
	 * @param {Object} params - The parameters for getting a group
	 * @param {string} params.id - The ID of the group to retrieve
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} - The group object returned from the server
	 */
	async getGroup({ id, options = {} }) {
		const filters = { id };
		const queryString = this.client._getQueryString(filters);
		return this.client(`/group${queryString}`, { method: "GET", ...options });
	}

	/**
	 * Update a group with the specified group data
	 * @async
	 * @roles api, admin, developer, billing
	 * @param {Object} params - The parameters for updating a group
	 * @param {string} params.id - The ID of the group to update
	 * @param {Object} params.groupData - The data for the group, including required fields such as groupName. A group admin can set requireTwoFactor (boolean) to require 2FA for every member. Signal House staff can set enableAutoStartStopHelpResponse (boolean): false stops the group's automatic STOP, START and HELP replies, and is refused unless the group has a signed Opt-Out Handling Attestation.
	 *   Optional CNP fields: cspId (string|null), defaultCnpSubgroupId (string|null)
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @throws {Error} Throws an error if the id or groupData parameter is missing
	 * @returns {Promise<SdkResponse<any>>} - The updated group object returned from the server
	 */
	async updateGroup({ id, groupData, options = {} }) {
		this.client._require({ id, groupData: groupData });
		const safeId = encodeURIComponent(id);
		return this.client(`/group/${safeId}`, { method: "PUT", body: groupData, ...options });
	}

	/**
	 * Get a group's Enterprise SSO configuration: whether SSO is available, the redirect URL to register at
	 * the identity provider, the saved provider (never its client secret), and each claimed domain with the
	 * DNS TXT record that verifies it
	 * @async
	 * @roles admin
	 * @param {Object} params
	 * @param {string} params.groupId - The group
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} - { groupId, available, callbackUrl, connection, domains }
	 */
	async getSsoConfiguration({ groupId, options = {} }) {
		this.client._require({ groupId });
		const queryString = this.client._getQueryString({ groupId });
		return this.client(`/group/sso${queryString}`, { method: "GET", ...options });
	}

	/**
	 * Create or update a group's OpenID Connect identity provider. Requires a fresh
	 * auth.confirmTwoFactorIdentity from the same session
	 * @async
	 * @roles admin
	 * @param {Object} params
	 * @param {string} params.groupId - The group
	 * @param {string} params.issuer - The provider's https issuer URL
	 * @param {string} params.clientId - The client ID registered at the provider
	 * @param {string} [params.clientSecret] - The client secret; required the first time, omit to keep the saved one
	 * @param {boolean} [params.enabled] - Whether sign-in through the provider is on (default true)
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} - The SSO configuration
	 */
	async saveSsoConnection({ groupId, issuer, clientId, clientSecret, enabled, options = {} }) {
		this.client._require({ groupId, issuer, clientId });
		return this.client(`/group/sso`, { method: "PUT", body: { groupId, issuer, clientId, clientSecret, enabled }, ...options });
	}

	/**
	 * Remove a group's identity provider and its domains, and unlink every account that signed in through it.
	 * Requires a fresh auth.confirmTwoFactorIdentity from the same session
	 * @async
	 * @roles admin
	 * @param {Object} params
	 * @param {string} params.groupId - The group
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} - The (now empty) SSO configuration
	 */
	async deleteSsoConnection({ groupId, options = {} }) {
		this.client._require({ groupId });
		const queryString = this.client._getQueryString({ groupId });
		return this.client(`/group/sso${queryString}`, { method: "DELETE", ...options });
	}

	/**
	 * Read a group's Ontraport connection status: whether it's connected, and the webhook URL to paste
	 * into an Ontraport automation's "Send to a Webhook" step. Never includes the API Key or App ID.
	 * @async
	 * @roles admin, developer, signalhouse_admin
	 * @param {Object} params
	 * @param {string} params.groupId - The group
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} - { connected, webhookUrl, enabled }
	 */
	async getOntraportConnection({ groupId, options = {} }) {
		this.client._require({ groupId });
		const queryString = this.client._getQueryString({ groupId });
		return this.client(`/group/ontraport${queryString}`, { method: "GET", ...options });
	}

	/**
	 * Connect (or reconnect) a group's Ontraport account. The API Key and App ID are verified with a
	 * read-only call to Ontraport before anything is stored; a bad pair throws rather than saving.
	 * Requires featureFlags.ontraportIntegration to be on for the group - it defaults to true for new
	 * groups, but a Signal House Admin can turn it off as a kill switch, in which case this throws a
	 * validation error.
	 * @async
	 * @roles admin, developer, signalhouse_admin
	 * @param {Object} params
	 * @param {string} params.groupId - The group
	 * @param {string} params.apiKey - The Ontraport API Key
	 * @param {string} params.appId - The Ontraport App ID
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} - { connected, webhookUrl, enabled }
	 */
	async connectOntraport({ groupId, apiKey, appId, options = {} }) {
		this.client._require({ groupId, apiKey, appId });
		return this.client(`/group/ontraport`, { method: "PUT", body: { groupId, apiKey, appId }, ...options });
	}

	/**
	 * Disconnect (disable) a group's Ontraport account. The webhook stops accepting deliveries
	 * immediately; stored credentials and contact links are kept, so reconnecting the same account
	 * resumes cleanly. The primary self-service way to kill a leaked webhook URL.
	 * @async
	 * @roles admin, developer, signalhouse_admin
	 * @param {Object} params
	 * @param {string} params.groupId - The group
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} - { connected, webhookUrl, enabled }
	 */
	async disconnectOntraport({ groupId, options = {} }) {
		this.client._require({ groupId });
		const queryString = this.client._getQueryString({ groupId });
		return this.client(`/group/ontraport${queryString}`, { method: "DELETE", ...options });
	}

	/**
	 * Mint a fresh webhook token for an existing Ontraport connection, immediately invalidating the old
	 * URL. A second self-service way to kill a leaked webhook URL, for when the customer wants to keep
	 * sending (unlike disconnectOntraport) but needs a new URL to paste into a rebuilt automation.
	 * @async
	 * @roles admin, developer, signalhouse_admin
	 * @param {Object} params
	 * @param {string} params.groupId - The group
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} - { connected, webhookUrl, enabled }
	 */
	async regenerateOntraportWebhookToken({ groupId, options = {} }) {
		this.client._require({ groupId });
		return this.client(`/group/ontraport/regenerate-token`, { method: "PUT", body: { groupId }, ...options });
	}

	/**
	 * Claim an email domain for a group's SSO; the response includes the DNS TXT record that verifies it
	 * @async
	 * @roles admin
	 * @param {Object} params
	 * @param {string} params.groupId - The group
	 * @param {string} params.domain - The domain, e.g. "acme.com"
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} - The SSO configuration
	 */
	async addSsoDomain({ groupId, domain, options = {} }) {
		this.client._require({ groupId, domain });
		return this.client(`/group/sso/domains`, { method: "POST", body: { groupId, domain }, ...options });
	}

	/**
	 * Verify a claimed domain by its DNS TXT record
	 * @async
	 * @roles admin
	 * @param {Object} params
	 * @param {string} params.groupId - The group
	 * @param {string} params.domain - The claimed domain
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} - The SSO configuration
	 */
	async verifySsoDomain({ groupId, domain, options = {} }) {
		this.client._require({ groupId, domain });
		return this.client(`/group/sso/domains/${encodeURIComponent(domain)}/verify`, { method: "POST", body: { groupId }, ...options });
	}

	/**
	 * Remove a domain from a group's SSO
	 * @async
	 * @roles admin
	 * @param {Object} params
	 * @param {string} params.groupId - The group
	 * @param {string} params.domain - The domain
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} - The SSO configuration
	 */
	async removeSsoDomain({ groupId, domain, options = {} }) {
		this.client._require({ groupId, domain });
		const queryString = this.client._getQueryString({ groupId });
		return this.client(`/group/sso/domains/${encodeURIComponent(domain)}${queryString}`, { method: "DELETE", ...options });
	}
}
