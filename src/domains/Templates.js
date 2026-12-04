/** @typedef {import('../SignalHouseSDK.js').RequestOptions} RequestOptions */
/**
 * @template T
 * @typedef {import('../SignalHouseSDK.js').SdkResponse<T>} SdkResponse
 */

/**
 * A version selector: a positive version number, "draft" or "published". Omitted means the published
 * version when one exists, otherwise the draft; an explicit selector never falls back (404 when missing).
 * @typedef {number|"draft"|"published"} VersionSelector
 */

/**
 * A declared placeholder. Placeholders go in text, card titles and descriptions, button labels and fallback text. A url
 * variable may fill a whole link or media URL, and any variable may fill a URL's path, query or fragment, percent-encoded. A
 * dial number takes one phoneNumber variable and a calendar time one dateTime variable, each for the whole field. A calendar
 * title and description and postbackData take text. A location's address and label take none. The send checks each filled
 * field and blocks a recipient whose field fails with CONTENT_INVALID.
 * @typedef {Object} RcsVariable
 * @property {string} key - Placeholder key used as {{key}} (/^[a-z][a-z0-9_]{0,63}$/)
 * @property {string} [label] - Display label
 * @property {"text"|"number"|"dateTime"|"phoneNumber"|"url"} type - Value type
 * @property {boolean} required - Without missingPolicy: whether a recipient with no value and no default is blocked
 * @property {"default"|"block"|"drop"} [missingPolicy] - What a recipient with no value gets: the default (empty when none),
 *   a VARIABLE_MISSING block, or the send without each block that uses the variable. Omitted keeps the older rule: the
 *   default, else VARIABLE_MISSING when required, else empty. An empty value, or one of only spaces, counts as no value
 * @property {string} [default] - Value used when none is supplied, by the default policy or with no policy
 * @property {string} [sample] - Example value for previews
 */

/**
 * The raw RCS template body. Unknown keys are rejected at every level; see the API docs for the block,
 * suggestion and fallback shapes.
 * @typedef {Object} RcsTemplateBody
 * @property {"rcs"} channel - Always "rcs"
 * @property {"content.v1"|"google.rcs"} [contentFormat] - The format of `content`. Omitted means "content.v1", the block
 *   contract, which is the only format the API stores and returns. "google.rcs" sends Google's RBM AgentContentMessage
 *   as `content`; the API converts it to "content.v1" before validating or storing it
 * @property {{ blocks: Object[] }|Object} content - For "content.v1", ordered blocks of kind text, richCard, video, carousel,
 *   suggestions or attachment (a VIEW_LOCATION suggestion takes latitude and longitude, or an address the API geocodes).
 *   For "google.rcs", the AgentContentMessage: one of text, richCard or contentInfo, plus suggestions
 * @property {RcsVariable[]} [variables] - Declared placeholders; omitted means []
 * @property {{ trafficType?: string, ttlSeconds?: number }} [defaults] - Send defaults; omitted means {}
 * @property {{ delivery?: { channel: "sms"|"mms", content: Object }, validitySeconds?: number }} [fallback] - SMS/MMS sent when RCS cannot be delivered, from the send's fallback.from or the agent's default fallback number; no delivery means no fallback
 */

/**
 * @typedef {Object} TemplateHead
 * @property {string} templateId - "TPL" + 10 characters
 * @property {string} groupId - Owning group
 * @property {"rcs"} channel - Template channel
 * @property {string} name - 1-120 characters, unique per group and channel
 * @property {string|null} tag - Tag (1-60 characters) or null
 * @property {string|null} archivedAt - When the template was archived
 * @property {number|null} draftVersion - The current draft version
 * @property {number|null} publishedVersion - The current published version
 * @property {number} revision - Head revision, incremented on every write; starts at 1
 * @property {string} createdBy - Creating user
 * @property {string} createdAt - ISO timestamp
 * @property {string} updatedAt - ISO timestamp
 */

/**
 * @typedef {TemplateHead & { state: "DRAFT"|"PUBLISHED"|"ARCHIVED", hasUnpublishedChanges: boolean }} TemplateSummary
 */

/**
 * @typedef {Object} VersionSummary
 * @property {string} templateId - The template ID
 * @property {string} groupId - Owning group
 * @property {number} version - Version number
 * @property {"DRAFT"|"PUBLISHED"} state - Version state
 * @property {string} contentHash - Hex SHA-256 of the canonical body JSON
 * @property {string} createdBy - Creating user
 * @property {string} createdAt - ISO timestamp
 * @property {string} updatedAt - ISO timestamp
 * @property {string|null} publishedAt - ISO timestamp
 */

/**
 * @typedef {VersionSummary & { body: RcsTemplateBody }} TemplateVersion
 */

/**
 * @typedef {Object} TemplateDetail
 * @property {TemplateSummary} head - The template head
 * @property {TemplateVersion} version - The selected version
 */

/**
 * @template T
 * @typedef {{ data: T[], total: number, page: number, limit: number }} Page
 */

/**
 * @typedef {Object} ValidationIssue
 * @property {"error"|"warning"} severity - Issue severity
 * @property {string} path - JSON path of the offending field
 * @property {string} code - Machine-readable code
 * @property {string} message - Human-readable message
 * @property {string} [blockId] - The block the issue belongs to
 */

/**
 * @typedef {Object} ValidationResult
 * @property {boolean} valid - Whether the body is publishable
 * @property {string} contentHash - Hex SHA-256 of the canonical body JSON
 * @property {string} validatorVersion - The validator that produced the result
 * @property {ValidationIssue[]} errors - Publication errors
 * @property {ValidationIssue[]} warnings - Non-blocking warnings
 */

/**
 * @typedef {TemplateDetail & { validation: { valid: boolean, errors: ValidationIssue[], warnings: ValidationIssue[] }|null }} SavedTemplate
 * What a save returns: the template, and what would stop it publishing. `validation` is null when the checks could not run.
 */

/**
 * @typedef {Object} MediaAsset
 * @property {string} mediaId - "MED" + 10 characters
 * @property {string} groupId - Owning group
 * @property {string} url - Public HTTPS URL to reference from a template body
 * @property {number} bytes - File size
 * @property {string} mimeType - MIME type
 * @property {"image"|"video"|"audio"|"file"} kind - Media kind
 * @property {number|null} width - Pixel width, when known
 * @property {number|null} height - Pixel height, when known
 * @property {{ mms?: { url: string, bytes: number } }} variants - An image over the MMS size limit has an MMS copy, which an
 *   MMS fallback leg sends; {} otherwise
 * @property {string} createdAt - ISO timestamp
 */

/**
 * Server-defined channel capabilities; values come from the server and drive client-side editors.
 * @typedef {Object} Capabilities
 * @property {"rcs"} channel - The channel described
 * @property {"content.v1"} contentFormat - The format every body is stored and returned in
 * @property {string[]} contentFormats - Every format a body may be sent in ("content.v1", "google.rcs")
 * @property {string} validatorVersion - The validator version
 * @property {string[]} blockKinds - Allowed block kinds
 * @property {string[]} actionTypes - Allowed suggestion types
 * @property {string[]} variableTypes - Allowed variable types
 * @property {string[]} trafficTypes - Allowed traffic types
 * @property {string[]} cardWidths - Allowed carousel card widths
 * @property {string[]} mediaHeights - Allowed card media heights
 * @property {Object<string, number>} limits - Length and count limits (maxBlocks, maxTextLength, maxCarouselCards, maxRecipients, ...)
 * @property {Object<string, { seconds: number, min: number, max: number }>} ttlPresets - Per traffic type: the default time to live and its range, in seconds
 * @property {Object<string, string[]>} trafficByUseCase - The traffic types each agent use case may send
 * @property {Object<string, string>} defaultTrafficByUseCase - The traffic type a single-purpose agent sends when a request names none
 * @property {{ cardButtonsInline: number, suggestedActionsInline: number, linesPerField: number, charsPerLine: number }} ios - How an iPhone lays out RCS content
 * @property {{ maxUploadBytes: number, mimeTypes: string[], maxImageEdge: number, imageTargetBytes: number }} media - Upload
 *   constraints; an image over maxImageEdge or imageTargetBytes is compressed to both
 * @property {{ available: boolean }} geocoding - Whether this server resolves VIEW_LOCATION addresses (geocodeAddress answers 503 when false)
 * @property {{ provider: "infobip"|"sinch", adapterVersion: string, limits: Object<string, number>, unsupported: Array<{ feature: string, code: string, message: string }> }|null} provider - Provider-specific limits when a provider was requested
 */

/**
 * The best match for an address.
 * @typedef {Object} GeocodeResult
 * @property {string} address - The provider's formatted address
 * @property {number} latitude - Latitude
 * @property {number} longitude - Longitude
 * @property {boolean} partialMatch - True when the provider matched only part of the address
 */

/**
 * Build the client-side validation error the SDK throws for a malformed request.
 * @param {string} message - The error message
 * @returns {Error & { status?: number }} - An error named SignalHouseValidationError with status 400
 */
function validationError(message) {
	const error = /** @type {Error & { status?: number }} */ (new Error(message));
	error.name = "SignalHouseValidationError";
	error.status = 400;
	return error;
}

/**
 * Build the update request body; a null tag stays on the wire, an undefined one is dropped.
 * @param {Object} params - The update fields
 * @param {string} params.groupId - The owning group
 * @param {string} [params.name] - New name
 * @param {string|null} [params.tag] - New tag; null clears it, undefined leaves it unchanged
 * @param {RcsTemplateBody} [params.body] - Full replacement body
 * @returns {Object} - The request body
 */
export function templateUpdateBody({ groupId, name, tag, body }) {
	return { groupId, name, tag, body };
}

/**
 * Build the validate request body from exactly one of body or version.
 * @param {Object} params - The validate fields
 * @param {string} params.groupId - The owning group
 * @param {RcsTemplateBody} [params.body] - An unsaved body to validate
 * @param {VersionSelector} [params.version] - A stored version to validate
 * @throws {Error} Throws a SignalHouseValidationError unless exactly one of body or version is given
 * @returns {Object} - The request body
 */
export function templateValidateBody({ groupId, body, version }) {
	const hasBody = body !== undefined && body !== null;
	const hasVersion = version !== undefined && version !== null;
	if (hasBody === hasVersion) throw validationError("Pass exactly one of body or version");
	return hasBody ? { groupId, body } : { groupId, version };
}

/**
 * Build the multipart form for a media upload.
 * @param {Object} params - The upload fields
 * @param {string} params.groupId - The owning group
 * @param {Blob|File} params.file - The file to upload
 * @param {string} [params.fileName] - File name to send with the file
 * @returns {FormData} - The form with file and groupId fields
 */
export function templateMediaForm({ groupId, file, fileName }) {
	const formData = new FormData();
	if (fileName) formData.append("file", file, fileName);
	else formData.append("file", file);
	formData.append("groupId", groupId);
	return formData;
}

/**
 * Channel-generic message templates under /template. Templates keep an immutable published version and
 * at most one editable draft; writes apply directly (last write wins). 404 while the environment's RCS
 * switch is off.
 */
export class Templates {
	constructor(client, multipartClient, enableAdmin) {
		this.client = client;
		this.multipartClient = multipartClient;
		this.enableAdmin = enableAdmin;
	}

	/**
	 * Create a template with draft version 1
	 * @async
	 * @roles api, admin, developer
	 * @param {Object} params - The parameters for creating a template
	 * @param {string} params.groupId - The owning group
	 * @param {string} params.name - Template name (1-120 characters, unique per group and channel)
	 * @param {string} [params.tag] - Tag (1-60 characters)
	 * @param {RcsTemplateBody} params.body - The raw template body
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<SavedTemplate>>} A promise that resolves to { head, version, validation } (201). The draft saves even when validation lists errors
	 */
	async create({ groupId, name, tag, body, options = {} }) {
		this.client._require({ groupId, name, body });
		return this.client(`/template`, {
			method: "POST",
			body: { groupId, name, tag, body },
			...options,
		});
	}

	/**
	 * List a group's templates
	 * @async
	 * @roles api, admin, developer, billing, user
	 * @param {Object} params - The parameters for listing templates
	 * @param {string} params.groupId - The owning group
	 * @param {("DRAFT"|"PUBLISHED"|"ARCHIVED")} [params.state] - Filter by state
	 * @param {"rcs"} [params.channel] - Filter by channel
	 * @param {string} [params.tag] - Filter by tag
	 * @param {string} [params.search] - Search template names
	 * @param {("name"|"createdAt"|"updatedAt")} [params.sortBy] - Sort field
	 * @param {("asc"|"desc")} [params.sortOrder] - Sort direction
	 * @param {number} [params.page] - Page number (default 1)
	 * @param {number} [params.limit] - Templates per page (default 25, max 100)
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<Page<TemplateSummary>>>} A promise that resolves to { data, total, page, limit }
	 */
	async list({ groupId, state, channel, tag, search, sortBy, sortOrder, page, limit, options = {} }) {
		this.client._require({ groupId });
		const queryString = this.client._getQueryString({ groupId, state, channel, tag, search, sortBy, sortOrder, page, limit });
		return this.client(`/template${queryString}`, { method: "GET", ...options });
	}

	/**
	 * Get a template with one of its versions
	 * @async
	 * @roles api, admin, developer, billing, user
	 * @param {Object} params - The parameters for getting a template
	 * @param {string} params.templateId - The template ID
	 * @param {string} params.groupId - The owning group
	 * @param {VersionSelector} [params.version] - Version to return; defaults to published, else draft
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<TemplateDetail>>} A promise that resolves to { head, version }
	 */
	async get({ templateId, groupId, version, options = {} }) {
		this.client._require({ templateId, groupId });
		const safeId = encodeURIComponent(templateId);
		const queryString = this.client._getQueryString({ groupId, version });
		return this.client(`/template/${safeId}${queryString}`, { method: "GET", ...options });
	}

	/**
	 * Update a template's name, tag or draft body; editing the body of a published template opens a new draft
	 * @async
	 * @roles api, admin, developer
	 * @param {Object} params - The parameters for updating a template
	 * @param {string} params.templateId - The template ID
	 * @param {string} params.groupId - The owning group
	 * @param {string} [params.name] - New name
	 * @param {string|null} [params.tag] - New tag; null clears it, omitted leaves it unchanged
	 * @param {RcsTemplateBody} [params.body] - Full replacement body
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<SavedTemplate>>} A promise that resolves to { head, version, validation }. The draft saves even when validation lists errors
	 */
	async update({ templateId, groupId, name, tag, body, options = {} }) {
		this.client._require({ templateId, groupId });
		const safeId = encodeURIComponent(templateId);
		return this.client(`/template/${safeId}`, {
			method: "PUT",
			body: templateUpdateBody({ groupId, name, tag, body }),
			...options,
		});
	}

	/**
	 * Publish a template's current draft; no draft returns 409 NO_DRAFT, a draft changed mid-publish returns 409 DRAFT_CHANGED (publish again) and an incomplete draft returns 400 TEMPLATE_INVALID
	 * A block whose text or image the Moderation API flags is an error with code CONTENT_POLICY_FLAGGED, whose message names the category ("Content moderation flagged this text: spam"). The check passes when the Moderation API fails. An image URL with a variable is moderated at send instead, with its value filled in, and a refused image blocks the recipient with MODERATION.
	 * @async
	 * @roles api, admin, developer
	 * @param {Object} params - The parameters for publishing a template
	 * @param {string} params.templateId - The template ID
	 * @param {string} params.groupId - The owning group
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<TemplateDetail & { warnings: ValidationIssue[] }>>} A promise that resolves to { head, version, warnings } for the published version
	 */
	async publish({ templateId, groupId, options = {} }) {
		this.client._require({ templateId, groupId });
		const safeId = encodeURIComponent(templateId);
		return this.client(`/template/${safeId}/publish`, {
			method: "POST",
			body: { groupId },
			...options,
		});
	}

	/**
	 * Archive a template
	 * @async
	 * @roles api, admin, developer
	 * @param {Object} params - The parameters for archiving a template
	 * @param {string} params.templateId - The template ID
	 * @param {string} params.groupId - The owning group
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<TemplateHead>>} A promise that resolves to the archived template head
	 */
	async archive({ templateId, groupId, options = {} }) {
		this.client._require({ templateId, groupId });
		const safeId = encodeURIComponent(templateId);
		return this.client(`/template/${safeId}/archive`, {
			method: "POST",
			body: { groupId },
			...options,
		});
	}

	/**
	 * List a template's versions without their bodies
	 * @async
	 * @roles api, admin, developer, billing, user
	 * @param {Object} params - The parameters for listing versions
	 * @param {string} params.templateId - The template ID
	 * @param {string} params.groupId - The owning group
	 * @param {number} [params.page] - Page number (default 1)
	 * @param {number} [params.limit] - Versions per page (default 25, max 100)
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<Page<VersionSummary>>>} A promise that resolves to { data, total, page, limit }
	 */
	async versions({ templateId, groupId, page, limit, options = {} }) {
		this.client._require({ templateId, groupId });
		const safeId = encodeURIComponent(templateId);
		const queryString = this.client._getQueryString({ groupId, page, limit });
		return this.client(`/template/${safeId}/versions${queryString}`, { method: "GET", ...options });
	}

	/**
	 * Validate an unsaved body or a stored version without writing anything
	 * Validate runs the publish checks, the content policy check included: a block whose text or image the Moderation API flags is an error with code CONTENT_POLICY_FLAGGED. An image URL with a variable is moderated at send instead, with its value filled in, and a refused image blocks the recipient with MODERATION. Saving a draft does not run that check.
	 * @async
	 * @roles api, admin, developer, billing, user
	 * @param {Object} params - The parameters for validation; pass exactly one of body or version
	 * @param {string} params.templateId - The template ID
	 * @param {string} params.groupId - The owning group
	 * @param {RcsTemplateBody} [params.body] - An unsaved body to validate
	 * @param {VersionSelector} [params.version] - A stored version to validate
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @throws {Error} Throws a SignalHouseValidationError unless exactly one of body or version is given
	 * @returns {Promise<SdkResponse<ValidationResult>>} A promise that resolves to { valid, contentHash, validatorVersion, errors, warnings }
	 */
	async validate({ templateId, groupId, body, version, options = {} }) {
		this.client._require({ templateId, groupId });
		const safeId = encodeURIComponent(templateId);
		return this.client(`/template/${safeId}/validate`, {
			method: "POST",
			body: templateValidateBody({ groupId, body, version }),
			...options,
		});
	}

	/**
	 * Get a channel's template capabilities: allowed blocks, actions, limits and upload constraints
	 * @async
	 * @roles api, admin, developer, billing, user
	 * @param {Object} params - The parameters for getting capabilities
	 * @param {string} params.groupId - The owning group
	 * @param {"rcs"} [params.channel] - The channel (default "rcs")
	 * @param {("infobip"|"sinch")} [params.provider] - Include this provider's limits and unsupported features
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<Capabilities>>} A promise that resolves to the capabilities
	 */
	async capabilities({ groupId, channel, provider, options = {} }) {
		this.client._require({ groupId });
		const queryString = this.client._getQueryString({ groupId, channel, provider });
		return this.client(`/template/capabilities${queryString}`, { method: "GET", ...options });
	}

	/**
	 * Resolve an address to coordinates for a VIEW_LOCATION suggestion. 400 with code LOCATION_NOT_FOUND when nothing matches; 429 past the group's lookup window; 503 when the server has no geocoding provider
	 * @async
	 * @roles api, admin, developer
	 * @param {Object} params - The parameters for the lookup
	 * @param {string} params.groupId - The owning group
	 * @param {string} params.address - The address to resolve (1-512 characters)
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<GeocodeResult>>} A promise that resolves to the best match
	 */
	async geocodeAddress({ groupId, address, options = {} }) {
		this.client._require({ groupId, address });
		const queryString = this.client._getQueryString({ groupId, address });
		return this.client(`/template/geocode${queryString}`, { method: "GET", ...options });
	}

	/**
	 * Upload a media file for use in template bodies; returns its public URL. An image over 1920 px on its longest edge or over
	 * 5,000,000 bytes is compressed to both, and one over the MMS size limit also gets an MMS copy in variants.mms. 503 when
	 * media storage is not configured
	 * @async
	 * @roles api, admin, developer
	 * @param {Object} params - The parameters for the upload
	 * @param {string} params.groupId - The owning group
	 * @param {Blob|File} params.file - The file to upload
	 * @param {string} [params.fileName] - File name to send with the file
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<MediaAsset>>} A promise that resolves to the stored media asset (201)
	 */
	async uploadMedia({ groupId, file, fileName, options = {} }) {
		this.client._require({ groupId, file });
		return this.multipartClient(`/template/media`, {
			method: "POST",
			body: templateMediaForm({ groupId, file, fileName }),
			...options,
		});
	}
}
