/** @typedef {import('../SignalHouseSDK.js').RequestOptions} RequestOptions */
/**
 * @template T
 * @typedef {import('../SignalHouseSDK.js').SdkResponse<T>} SdkResponse
 */

/**
 * Compliance cases under /compliance. Signal House opens a case when a carrier suspends one of your objects, a carrier
 * escalates a message, or Signal House needs something from you. You read your cases, answer their requirements and
 * upload files; only Signal House opens, works and closes them. Staff methods are under `admin` (enableAdmin).
 */
export class Compliance {
	/**
	 * Keep the JSON and multipart clients every compliance request goes through.
	 * @param {any} client - The JSON request client
	 * @param {any} multipartClient - The multipart request client, for file uploads
	 * @param {boolean} [enableAdmin] - Whether the staff methods under `admin` are available
	 */
	constructor(client, multipartClient, enableAdmin) {
		this.client = client;
		this.multipartClient = multipartClient;
		this.enableAdmin = enableAdmin;

		if (enableAdmin) {
			this.admin = {
				/**
				 * Log an alert by hand: a reading, a notice or a block. Blocks (and a Sev-0 carrier ticket) need signalhouse_admin.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} params - The alert
				 * @param {Object} params.data - `{ form, type, subject: { kind, id }, ... }`: the intake input without a raw payload
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ logged, recovered, updated, unmatched, duplicate }`
				 */
				logAlert: async ({ data, options = {} }) => {
					this.client._require({ data });
					return this.client(`/compliance/alerts`, { method: "POST", body: data, ...options });
				},

				/**
				 * Lift a block by hand. signalhouse_admin only.
				 * @async
				 * @roles signalhouse_admin
				 * @param {Object} params - The lift
				 * @param {string} params.alertId - The block alert (ALR-…)
				 * @param {string} [params.note] - Why it lifted
				 * @param {string} [params.occurredAt] - When the source says it lifted (ISO 8601)
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ alertId, recoveredAt, caseId, caseClosed, closeReason }`
				 */
				liftBlock: async ({ alertId, note, occurredAt, options = {} }) => {
					this.client._require({ alertId });
					const body = { ...(note !== undefined && { note }), ...(occurredAt !== undefined && { occurredAt }) };
					return this.client(`/compliance/alerts/${encodeURIComponent(alertId)}/lift`, { method: "POST", body, ...options });
				},

				/**
				 * List alerts, newest received first. Each row carries `case: { caseId, status, stage, assigneeUserId, suspended }`,
				 * or null with no case. `counts` follows every filter except open, inbox, assignee, suspended and severity.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} [params] - Filters: q (an id, a number or part of the account name, up to 100 characters), type,
				 *   form, severity (one value or a comma list), channel, source, subjectKind, subjectId, number, groupId,
				 *   subgroupId, brandId, campaignId, caseId, assignee (a user id, or "none"), suspended, inbox, open, blocks,
				 *   slackPending, from, to, liftedFrom (blocks lifted on or after this time), page, limit
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ data, total, page, limit, totalPages, counts: { all, open,
				 *   mine, unowned, suspended, resolved, inbox, accounts, openBySeverity, unownedBySeverity } }`
				 */
				getAlerts: async ({ options = {}, ...filters } = {}) => {
					return this.client(`/compliance/alerts${this.client._getQueryString(filters)}`, { method: "GET", ...options });
				},

				/**
				 * List every active customer account, plus any group with open compliance work, with its risk, open alert counts,
				 * outbound message count over a window and Signal House's next step. Without groupId, channel keeps the accounts with
				 * an open alert on it; subgroupId, brandId, campaignId and number need a groupId and then narrow that account's
				 * counts. Risk always covers the whole account. `counts` holds each chip's total over the searched rows.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} [params] - Filters: search (a string or an array of strings, every one must match; each is free text
				 *   or `field:term` for groupId, groupName or groupCompanyName, 3 to 100 characters, at most 5), sort (next, account,
				 *   risk, alerts, suspended, notices, messages, tier, optOutRate, carrierFilteringRate, flaggedRate, optOutSends,
				 *   under6Rate or answerRate), sortOrder (asc or desc), chips (a comma list of waiting, suspended, high, notices, review, inbox),
				 *   days (7, 30 or 90), include ("measures"), tiers (a comma list of suspended, flagged, over, warning, approaching, healthy,
				 *   idle), groupId, subgroupId, brandId, campaignId, number, channel, page, limit
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ data, total, page, limit, totalPages, days, counts: { waiting,
				 *   suspended, high, notices, review, inbox } }`; each row is `{ groupId, accountName, createdAt, risk, openAlerts, critical,
				 *   suspended, flagged, notices, inbox, reviewDue, messages, nextStep }`, plus `standing: { tier, level }`, `levels`, `measures` and `calls`
				 *   for the window with include=measures, a measure sort or a tiers filter
				 */
				getAccounts: async ({ options = {}, ...filters } = {}) => {
					return this.client(`/compliance/accounts${this.client._getQueryString(filters)}`, { method: "GET", ...options });
				},

				/**
				 * Get one alert with its escalation chain, case summary and timeline.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} params - The lookup
				 * @param {string} params.alertId - The alert (ALR-…)
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to the alert with `chain`, `case` and `timeline`
				 */
				getAlert: async ({ alertId, options = {} }) => {
					this.client._require({ alertId });
					return this.client(`/compliance/alerts/${encodeURIComponent(alertId)}`, { method: "GET", ...options });
				},

				/**
				 * Work an inbox alert: `{ action: "assign", caseId }`, `{ action: "assign", object: { objectType, objectId } }` or `{ action: "note", note }`.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} params - The action
				 * @param {string} params.alertId - The inbox alert (ALR-…)
				 * @param {Object} params.data - The action body
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to the alert after the action
				 */
				triageAlert: async ({ alertId, data, options = {} }) => {
					this.client._require({ alertId, data });
					return this.client(`/compliance/alerts/${encodeURIComponent(alertId)}`, { method: "PUT", body: data, ...options });
				},

				/**
				 * Open a case by hand to send the customer a notice; its requirements go out at once. 409 when the object already has an open case.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} params - The case
				 * @param {Object} params.data - `{ objectType, objectId, reasonTemplate, reason?, customerNote?, requirements: [{ kind, text }], fixByDays? }`
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to the staff view of the case
				 */
				openCase: async ({ data, options = {} }) => {
					this.client._require({ data });
					return this.client(`/compliance/cases`, { method: "POST", body: data, ...options });
				},

				/**
				 * Take, give or release ownership (assigneeUserId, null to release), and edit reasonTemplate, reason and customerNote.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} params - The change
				 * @param {string} params.caseId - The case (CASE-…)
				 * @param {Object} params.data - `{ assigneeUserId?, reasonTemplate?, reason?, customerNote? }`
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to the staff view of the case
				 */
				updateCase: async ({ caseId, data, options = {} }) => {
					this.client._require({ caseId, data });
					return this.client(`/compliance/cases/${encodeURIComponent(caseId)}`, { method: "PUT", body: data, ...options });
				},

				/**
				 * Send requirements the first time, or add more; either hands the case to the customer.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} params - The requirements
				 * @param {string} params.caseId - The case (CASE-…)
				 * @param {Array<{kind: string, text: string}>} params.requirements - RECORDS, CAMPAIGN_EDIT, NUMBER_ACTION or CONFIRM, with the text
				 * @param {number} [params.fixByDays] - Days until they are due, 1-14 (default 5)
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to the staff view of the case
				 */
				sendRequirements: async ({ caseId, requirements, fixByDays, options = {} }) => {
					this.client._require({ caseId, requirements });
					const body = { requirements, ...(fixByDays !== undefined && { fixByDays }) };
					return this.client(`/compliance/cases/${encodeURIComponent(caseId)}/requirements`, { method: "PUT", body, ...options });
				},

				/**
				 * Record that the lift request went upstream. The case must hold an open carrier suspension or provider pause.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} params - The request
				 * @param {string} params.caseId - The case (CASE-…)
				 * @param {string} [params.note] - What was sent
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to the staff view of the case
				 */
				requestLift: async ({ caseId, note, options = {} }) => {
					this.client._require({ caseId });
					return this.client(`/compliance/cases/${encodeURIComponent(caseId)}/lift-request`, { method: "POST", body: { ...(note !== undefined && { note }) }, ...options });
				},

				/**
				 * Close a case. Lift its open blocks first.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} params - The close
				 * @param {string} params.caseId - The case (CASE-…)
				 * @param {string} params.closeReason - CUSTOMER_REMEDIATED, SUSPENDED_BY_CARRIER, LIFTED, LABEL_REMOVED, TRACEBACK_ANSWERED, FALSE_POSITIVE or CLEARED
				 * @param {string} [params.closeNote] - Why
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to the staff view of the closed case
				 */
				closeCase: async ({ caseId, closeReason, closeNote, options = {} }) => {
					this.client._require({ caseId, closeReason });
					const body = { closeReason, ...(closeNote !== undefined && { closeNote }) };
					return this.client(`/compliance/cases/${encodeURIComponent(caseId)}/close`, { method: "POST", body, ...options });
				},

				/**
				 * Email the customer a reminder of the requirements still open.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} params - The reminder
				 * @param {string} params.caseId - The case (CASE-…)
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to the staff view of the case
				 */
				remindCase: async ({ caseId, options = {} }) => {
					this.client._require({ caseId });
					return this.client(`/compliance/cases/${encodeURIComponent(caseId)}/reminder`, { method: "POST", body: {}, ...options });
				},

				/**
				 * Add a staff note, or an email to or from the upstream, to a case's history.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} params - The note
				 * @param {string} params.caseId - The case (CASE-…)
				 * @param {string} params.kind - STAFF, EMAIL_IN or EMAIL_OUT
				 * @param {string} params.text - The note
				 * @param {{from?: string, to?: string, subject?: string, body?: string}} [params.email] - The email, on EMAIL_IN and EMAIL_OUT
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to the staff view of the case
				 */
				addCaseNote: async ({ caseId, kind, text, email, options = {} }) => {
					this.client._require({ caseId, kind, text });
					const body = { kind, text, ...(email !== undefined && { email }) };
					return this.client(`/compliance/cases/${encodeURIComponent(caseId)}/note`, { method: "POST", body, ...options });
				},

				/**
				 * Get a group's strikes in the last 90 days, the block periods behind them, and whether an open case carries the review flag.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} params - The lookup
				 * @param {string} params.groupId - The group
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ groupId, windowDays, strikes, reviewDue, periods }`
				 */
				getStrikes: async ({ groupId, options = {} }) => {
					this.client._require({ groupId });
					return this.client(`/compliance/strikes/${encodeURIComponent(groupId)}`, { method: "GET", ...options });
				},

				/**
				 * Get the staff overview for a window: every SMS and MMS on a group judged against the lines, the accounts' summed
				 * call figures, and where every listed account stands (tier and risk counts, one strip per measure, lines crossed).
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} [params] - The window
				 * @param {string} [params.days] - 7 (default), 30 or 90
				 * @param {string} [params.channel] - MESSAGING or VOICE; both when omitted
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ days, updatedAt, writtenAt, allTraffic: { messaging, calls }, standings: { total, tiers, risk, strips, crossed } }`
				 */
				getOverview: async ({ days, channel, options = {} } = {}) => {
					return this.client(`/compliance/overview${this.client._getQueryString({ days, channel })}`, { method: "GET", ...options });
				},

				/**
				 * Get all-traffic message counts and rates per UTC day. Days with no traffic read as zero; the newest day lags up to an hour.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} [params] - The range
				 * @param {string} [params.days] - 14, 30 (default) or 90
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ days, writtenAt, points: [{ day, counts, rates }], lines }`
				 */
				getOverviewSeries: async ({ days, options = {} } = {}) => {
					return this.client(`/compliance/overview/series${this.client._getQueryString({ days })}`, { method: "GET", ...options });
				},

				/**
				 * Get alert stats for a range and the range before it: alerts per day by severity, top accounts, types, sources, how
				 * their cases closed, time to a first owner and time to a lift.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} [params] - Filters: from and to (the last 30 days by default, at most 366 days), groupId, subgroupId,
				 *   brandId, campaignId, number, channel
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ from, to, totals, previous, days, topAccounts, byType,
				 *   typeByAccount, bySource, byCloseReason, stillOpen, ownTime, liftTime }`
				 */
				getAlertStats: async ({ options = {}, ...filters } = {}) => {
					return this.client(`/compliance/alerts/stats${this.client._getQueryString(filters)}`, { method: "GET", ...options });
				},

				/**
				 * Get the Intake health of the last 24 hours: each source's last event, the pipeline counts, open problems and alerts
				 * still owed a Slack post. Only the Signal House monitor alarms.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} [params] - The request
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ since, sources: [{ source, lastEventAt, alarm }], pipeline: { logged, unmatched, notParsed, posted }, openProblems, slackPending }`
				 */
				getIntakeHealth: async ({ options = {} } = {}) => {
					return this.client("/compliance/intake/health", { method: "GET", ...options });
				},

				/**
				 * List intake problems, newest first, without the stored payload.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} [params] - Filters: status (OPEN by default, RESOLVED, MATCHED, ATTACHED or DISMISSED), source
				 *   (INFOBIP_WEBHOOK or INFOBIP_INBOX), page, limit
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ data, total, page, limit, totalPages, counts: { open } }`
				 */
				getIntakeProblems: async ({ options = {}, ...filters } = {}) => {
					return this.client(`/compliance/intake/problems${this.client._getQueryString(filters)}`, { method: "GET", ...options });
				},

				/**
				 * Get one intake problem with its stored payload, or an email's sender and subject.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} params - The lookup
				 * @param {string} params.problemId - The problem (INP-…)
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to the problem
				 */
				getIntakeProblem: async ({ problemId, options = {} }) => {
					this.client._require({ problemId });
					return this.client(`/compliance/intake/problems/${encodeURIComponent(problemId)}`, { method: "GET", ...options });
				},

				/**
				 * Match an unmatched Infobip alert to an account: the alert is logged from its stored payload on the campaign, or on
				 * the account when no campaign is named. 409 when the problem is not open.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} params - The match
				 * @param {string} params.problemId - The problem (INP-…)
				 * @param {string} params.groupId - The account
				 * @param {string} [params.campaignId] - A campaign in that account
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to the problem, MATCHED, with `resolution.alertIds`
				 */
				matchIntakeProblem: async ({ problemId, groupId, campaignId, options = {} }) => {
					this.client._require({ problemId, groupId });
					const body = { groupId, ...(campaignId !== undefined && { campaignId }) };
					return this.client(`/compliance/intake/problems/${encodeURIComponent(problemId)}/match`, { method: "POST", body, ...options });
				},

				/**
				 * Attach an inbox email problem to a case: the email's sender and subject are added to the case history as EMAIL_IN. 409 when the problem is not open.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} params - The attachment
				 * @param {string} params.problemId - The problem (INP-…)
				 * @param {string} params.caseId - The case (CASE-…)
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to the problem, ATTACHED
				 */
				attachIntakeProblem: async ({ problemId, caseId, options = {} }) => {
					this.client._require({ problemId, caseId });
					return this.client(`/compliance/intake/problems/${encodeURIComponent(problemId)}/attach`, { method: "POST", body: { caseId }, ...options });
				},

				/**
				 * Dismiss an intake problem with a note. 409 when the problem is not open.
				 * @async
				 * @roles signalhouse_admin, signalhouse_user
				 * @param {Object} params - The dismissal
				 * @param {string} params.problemId - The problem (INP-…)
				 * @param {string} params.note - Why, up to 300 characters
				 * @param {RequestOptions} [params.options] - Additional options for the request
				 * @returns {Promise<SdkResponse<any>>} A promise that resolves to the problem, DISMISSED
				 */
				dismissIntakeProblem: async ({ problemId, note, options = {} }) => {
					this.client._require({ problemId, note });
					return this.client(`/compliance/intake/problems/${encodeURIComponent(problemId)}/dismiss`, { method: "POST", body: { note }, ...options });
				},
			};
		}
	}

	/**
	 * List the compliance cases you can see, newest first. `counts.waitingOnYou` is the open cases with requirements still to answer.
	 * Staff get `counts: { open, unowned, byStage, overdue, oldestLiftRequestedAt }` instead, which follows every filter except
	 * status, stage and open
	 * @async
	 * @roles api, admin, developer, billing, user
	 * @param {Object} [params] - Filters
	 * @param {string} [params.groupId] - A group you can view; defaults to your active group
	 * @param {string} [params.status] - OPEN, LIFT_REQUESTED or CLOSED
	 * @param {string} [params.stage] - new, customer, ready, lift_requested or closed
	 * @param {string} [params.objectType] - CAMPAIGN, BRAND, NUMBER, RCS_AGENT or SUBGROUP
	 * @param {string} [params.objectId] - The object's id
	 * @param {string} [params.subgroupId] - Only cases in this subgroup
	 * @param {boolean} [params.suspended] - true for cases with an open suspension, false for the rest
	 * @param {string} [params.q] - Staff only: a case, group, object, brand, campaign or subgroup id, or part of the account name, up to 100 characters. Ignored for other roles
	 * @param {string} [params.brandId] - Staff only: only cases on this brand. Ignored for other roles
	 * @param {string} [params.campaignId] - Staff only: only cases on this campaign. Ignored for other roles
	 * @param {string} [params.number] - Staff only: digits with the country code; the number's own case and the cases holding an alert on it. Ignored for other roles
	 * @param {boolean} [params.open] - Staff only: true for cases that are not closed, false for closed cases. Ignored for other roles
	 * @param {string} [params.assignee] - Staff only: the owner's user id, or "none" for unowned cases. Ignored for other roles
	 * @param {boolean} [params.reviewDue] - Staff only: true for cases flagged for account review, false for the rest. Ignored for other roles
	 * @param {string} [params.from] - Opened on or after this ISO 8601 time
	 * @param {string} [params.to] - Opened on or before this ISO 8601 time
	 * @param {string} [params.sort] - createdAt (default), fixBy or severity
	 * @param {number} [params.page] - Page number, from 1
	 * @param {number} [params.limit] - Cases per page, 1-200
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ data, total, page, limit, totalPages, counts }`
	 */
	async getCases({ groupId, status, stage, objectType, objectId, subgroupId, suspended, q, brandId, campaignId, number, open, assignee, reviewDue, from, to, sort, page, limit, options = {} } = {}) {
		const query = this.client._getQueryString({ groupId, status, stage, objectType, objectId, subgroupId, suspended, q, brandId, campaignId, number, open, assignee, reviewDue, from, to, sort, page, limit });
		return this.client(`/compliance/cases${query}`, { method: "GET", ...options });
	}

	/**
	 * Get one compliance case: its stage, suspensions, tickets and requirements
	 * @async
	 * @roles api, admin, developer, billing, user
	 * @param {Object} params - The lookup
	 * @param {string} params.caseId - The case (CASE-…)
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to the case
	 */
	async getCase({ caseId, options = {} }) {
		this.client._require({ caseId });
		return this.client(`/compliance/cases/${encodeURIComponent(caseId)}`, { method: "GET", ...options });
	}

	/**
	 * Answer one requirement with a note, files, or both. A RECORDS requirement needs a file or a note
	 * @async
	 * @roles api, admin, developer, user
	 * @param {Object} params - The answer
	 * @param {string} params.caseId - The case (CASE-…)
	 * @param {string} params.requirementId - The requirement (CASE-…-n)
	 * @param {string} [params.answer] - What you did, up to 2,000 characters
	 * @param {string[]} [params.fileIds] - Up to 10 fileIds from uploadFile, on this case
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to the case
	 */
	async answerRequirement({ caseId, requirementId, answer, fileIds, options = {} }) {
		this.client._require({ caseId, requirementId });
		const body = { ...(answer !== undefined && { answer }), ...(fileIds !== undefined && { fileIds }) };
		return this.client(`/compliance/cases/${encodeURIComponent(caseId)}/requirements/${encodeURIComponent(requirementId)}`, { method: "PUT", body, ...options });
	}

	/**
	 * Upload a file to a compliance case (CSV, XLSX, PDF, PNG, JPG or TXT, up to 10 MB). Pass the returned fileId in
	 * fileIds when you answer the requirement
	 * @async
	 * @roles api, admin, developer, user
	 * @param {Object} params - The upload
	 * @param {string} params.caseId - The case the file answers
	 * @param {string} [params.requirementId] - The requirement the file answers
	 * @param {Blob|File} params.file - The file, as a Blob/File
	 * @param {string} [params.fileName] - Multipart filename; required for a CSV/TXT Blob without a name
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ fileId, fileName, mimeType, size }`
	 */
	async uploadFile({ caseId, requirementId, file, fileName, options = {} }) {
		this.client._require({ caseId, file });
		const name = fileName ?? ("name" in file && typeof file.name === "string" ? file.name : undefined);
		if (!name && ["text/csv", "text/plain"].includes(file.type.split(";")[0])) {
			const error = new Error("CSV/TXT Blob uploads require fileName (for example records.csv), or a named File.");
			error.name = "SignalHouseValidationError";
			throw error;
		}
		const formData = new FormData();
		formData.append("caseId", caseId);
		if (requirementId) formData.append("requirementId", requirementId);
		if (name !== undefined) formData.append("file", file, name);
		else formData.append("file", file);
		return this.multipartClient(`/compliance/files`, { method: "POST", body: formData, ...options });
	}

	/**
	 * Download a compliance file
	 * @async
	 * @roles api, admin, developer, billing, user
	 * @param {Object} params - The lookup
	 * @param {string} params.fileId - The fileId uploadFile returned
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<ArrayBuffer>>} A promise that resolves to the file bytes as an ArrayBuffer
	 */
	async getFile({ fileId, options = {} }) {
		this.client._require({ fileId });
		return this.client(`/compliance/files/${encodeURIComponent(fileId)}`, { method: "GET", responseType: "arraybuffer", ...options });
	}

	/**
	 * Get one entity's compliance measures for a range: counts, the period before, each measure against Signal House's
	 * lines, the 7-day health, the standing and, for your group, the open items
	 * @async
	 * @roles api, admin, developer, billing, user
	 * @param {Object} [params] - The read
	 * @param {string} [params.groupId] - A group you can view; defaults to your active group
	 * @param {string} [params.scope] - group (default), subgroup, brand, campaign or number
	 * @param {string} [params.id] - The subgroup, brand, campaign or number; required unless scope is group
	 * @param {string} [params.days] - today, 7 (default), 30 or 90; each counts today
	 * @param {string} [params.children] - Also break the entity down by subgroup, brand, campaign or number
	 * @param {string} [params.childrenSortBy] - With children: name, standing, outbound, spamReportedNumbers, optOutRate, carrierFilteringRate, flaggedRate or optOutSends
	 * @param {string} [params.childrenSortOrder] - Direction of childrenSortBy: asc or desc (default)
	 * @param {boolean} [params.includeCallingTables] - Also return `calling`: the numbers that placed calls, riskiest first, and the same calls per subgroup
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ scope, id, groupId, days, window, updatedAt, entity, messaging, voice, health, standing, openItems?, children?, calling? }`
	 */
	async getMeasures({ groupId, scope, id, days, children, childrenSortBy, childrenSortOrder, includeCallingTables, options = {} } = {}) {
		const query = this.client._getQueryString({ groupId, scope, id, days, children, childrenSortBy, childrenSortOrder, includeCallingTables });
		return this.client(`/compliance/measures${query}`, { method: "GET", ...options });
	}

	/**
	 * Get daily message counts for one entity and its group, for a trend chart, with the entity's suspensions in the range
	 * @async
	 * @roles api, admin, developer, billing, user
	 * @param {Object} [params] - The read
	 * @param {string} [params.groupId] - A group you can view; defaults to your active group
	 * @param {string} [params.scope] - group (default), subgroup, brand, campaign or number
	 * @param {string} [params.id] - The subgroup, brand, campaign or number; required unless scope is group
	 * @param {string} [params.days] - 14, 30 (default) or 90
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ scope, id, days, points, lines, suspensions }`
	 */
	async getMeasureSeries({ groupId, scope, id, days, options = {} } = {}) {
		const query = this.client._getQueryString({ groupId, scope, id, days });
		return this.client(`/compliance/measures/series${query}`, { method: "GET", ...options });
	}

	/**
	 * Get the compliance standing of each item on one page of a list, from one request
	 * @async
	 * @roles api, admin, developer, billing, user
	 * @param {Object} params - The read
	 * @param {string} [params.groupId] - A group you can view; defaults to your active group
	 * @param {string} params.level - subgroup, brand, campaign or number
	 * @param {string[]} params.ids - Up to 100 ids of that level
	 * @param {string} [params.days] - today, 7 (default), 30 or 90
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ days, statuses }`, keyed by id
	 */
	async getStatuses({ groupId, level, ids, days, options = {} }) {
		this.client._require({ level, ids });
		const query = this.client._getQueryString({ groupId, level, ids: [].concat(ids).join(","), days });
		return this.client(`/compliance/statuses${query}`, { method: "GET", ...options });
	}

	/**
	 * Get the messages Signal House's content check stopped before sending, newest first
	 * @async
	 * @roles api, admin, developer, billing, user
	 * @param {Object} [params] - The read
	 * @param {string} [params.groupId] - A group you can view; defaults to your active group
	 * @param {string} [params.days] - today, 7 (default), 30 or 90
	 * @param {string} [params.category] - Only this reason, for example Phishing
	 * @param {number} [params.page] - Page number, from 1
	 * @param {number} [params.limit] - Messages per page, 1-100
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<any>>} A promise that resolves to `{ data, total, page, limit, totalPages, categories, counts }`
	 */
	async getFlaggedMessages({ groupId, days, category, page, limit, options = {} } = {}) {
		const query = this.client._getQueryString({ groupId, days, category, page, limit });
		return this.client(`/compliance/flagged${query}`, { method: "GET", ...options });
	}
}
