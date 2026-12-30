/** @typedef {import('../SignalHouseSDK.js').RequestOptions} RequestOptions */
/**
 * @template T
 * @typedef {import('../SignalHouseSDK.js').SdkResponse<T>} SdkResponse
 */

/**
 * Text with emphasis. Each highlight is a `{ start, end }` range counted in Unicode code points (not UTF-16 code
 * units), end exclusive, so slice by code point: `Array.from(text).slice(start, end).join("")`.
 * @typedef {Object} HighlightedText
 * @property {string} text - The plain text.
 * @property {Array<{start: number, end: number}>} highlights - The emphasized ranges, in code points.
 */

/**
 * A window and the window before it, as ISO-8601 instants in UTC.
 * @typedef {Object} InsightWindow
 * @property {number} days - The window length in days (1, 7 or 30).
 * @property {string} start - Start of the window.
 * @property {string} end - End of the window.
 * @property {{start: string, end: string}} prior - The comparison window.
 */

/**
 * Progress of a report that is still collecting. A field not known yet is null.
 * @typedef {Object} InsightCollecting
 * @property {string|null} firstSendAt - When the scope first sent.
 * @property {number|null} hoursActive - Hours with outbound messages so far.
 * @property {number} hoursRequired - Hours with outbound messages a first report needs.
 * @property {number|null} scoredReplies - Scored replies so far.
 * @property {number} repliesRequired - Scored replies a first report needs.
 * @property {string|null} readyAt - When the report is expected to be ready.
 * @property {number|null} messages - Messages sent so far.
 * @property {{positive: number, neutral: number, negative: number, optOuts: number}|null} earlyRead - Reply sentiment so far.
 */

/**
 * A headline metric. Rates are percentages, unrounded; responseRate is replies per 100 sends, so it goes above 100
 * when replies outnumber sends. `delta` is in points.
 * @typedef {Object} InsightMetric
 * @property {string} key - responseRate, positiveShare, optOutRate or deliveryRate.
 * @property {string} label - Display label.
 * @property {string|null} definition - What the metric measures.
 * @property {number|null} value - The window's value.
 * @property {number|null} prior - The prior window's value.
 * @property {number|null} delta - value minus prior, in points.
 * @property {("up"|"down")} better - Which direction is good.
 * @property {{grain: string, starts: string[], values: Array<number|null>}} trend - Daily values; each start is a day's start: a UTC day, or a day in endDate's UTC offset on a report read live on "exact" dates (the hourly report that comes back instead keeps UTC days). A first day the window holds only part of has no point, and with windowDays 1 the trend covers the 7 days ending today.
 */

/**
 * A pattern in `working` (tone "good") or `hurting` (tone "bad").
 * @typedef {Object} InsightFinding
 * @property {string} id - Stable id of the pattern.
 * @property {("good"|"bad")} tone - Whether it helps or hurts.
 * @property {string} title - One-line title.
 * @property {string} stat - The figure behind it.
 * @property {string} comparison - What the figure is compared with.
 * @property {string|null} campaignId - The campaign it is about.
 * @property {string|null} campaignName - The campaign's display name (its ID).
 * @property {string|null} registrationType - The campaign's registration type.
 * @property {string|null} templateId - The message template it is about.
 * @property {{label: string, text: HighlightedText, messageId: string|null, sentAt: string|null}|null} example - A message as sent.
 * @property {Array<{text: string, sentiment: string, messageId: string|null}>} replies - Sample replies.
 * @property {string|null} note - Extra context.
 */

/**
 * A suggestion.
 * @typedef {Object} InsightRecommendation
 * @property {string} id - Stable id of the suggestion.
 * @property {string} campaignRecommendationId - The id the same suggestion has on its campaign's own report, so one dismissal covers both.
 * @property {string} priority - high, medium or low.
 * @property {string} category - The area it improves (for example Engagement or Sentiment).
 * @property {string} title - One-line title.
 * @property {string} why - Why it is suggested.
 * @property {{label: string, text: HighlightedText, stat: string, tone: string, messageId: string|null, campaignId: string|null, registrationType: string|null}} [evidence] - The message behind it.
 * @property {string[]} tryThis - Concrete steps.
 * @property {{label: string, text: string, basedOn: string}} [example] - A suggested rewrite, as plain text.
 * @property {{label: string, text: HighlightedText, messageId: string|null}} [current] - The real message the example would replace; only with `example`.
 * @property {string} impact - The estimated effect.
 * @property {string|null} campaignId - The campaign it is about.
 * @property {string|null} campaignName - The campaign's display name (its ID).
 * @property {string|null} registrationType - The campaign's registration type.
 */

/**
 * A campaign's message template, or the `other` row for messages that match none. The rows add up to the campaign.
 * Rates are percentages, unrounded; responseRate can go above 100.
 * @typedef {Object} InsightTemplateRow
 * @property {string} id - Template id, or "other".
 * @property {string} label - Display label.
 * @property {HighlightedText|null} text - The template text; null for `other`.
 * @property {Array<{key: string, label: string, tone: string}>} traits - What the template does.
 * @property {number} share - Share of the campaign's messages.
 * @property {number} sends - Messages sent.
 * @property {number} delivered - Messages delivered.
 * @property {number} responses - Replies other than opt-outs.
 * @property {number} optOuts - Opt-outs.
 * @property {number} scored - Scored replies.
 * @property {number} positive - Positive replies.
 * @property {number|null} responseRate - Response rate.
 * @property {number|null} positiveShare - Positive share of scored replies.
 * @property {number|null} optOutRate - Opt-out rate.
 * @property {number|null} deliveryRate - Delivery rate.
 * @property {string|null} verdict - best, ok, underperforming or low-data; null for `other`.
 * @property {string|null} verdictLabel - Display label of the verdict.
 */

/**
 * A template trait that moves a figure across the campaigns of an account, subgroup or brand.
 * @typedef {Object} InsightDriver
 * @property {string} id - The trait.
 * @property {string} label - Display label.
 * @property {string} tone - good, bad or neutral.
 * @property {string} metric - The metric it moves.
 * @property {number|null} withRate - The metric for templates with the trait.
 * @property {number|null} withoutRate - The metric for templates without it.
 * @property {number|null} effect - withRate minus withoutRate, in points.
 * @property {number} templatesWith - Templates with the trait.
 * @property {number} templatesWithout - Templates without it.
 * @property {number} sendsWith - Messages sent with the trait.
 * @property {number} sendsWithout - Messages sent without it.
 */

/**
 * A campaign whose figures need a look, on an account, subgroup or brand report.
 * @typedef {Object} InsightCampaignToWatch
 * @property {string} campaignId - The campaign.
 * @property {string|null} registrationType - Its registration type.
 * @property {string} name - Its display name (its ID).
 * @property {string} tone - Whether the reason is good or bad.
 * @property {string} reason - Why to look at it.
 * @property {{key: string, label: string, value: number|null, delta: number|null, better: string}|null} metric - The whole campaign's main metric.
 * @property {number} shareOfScope - Share of the scope's messages.
 * @property {string} status - The campaign's own report status.
 * @property {string|null} readyAt - When its first report is expected, while collecting.
 * @property {InsightCampaignCompliance|null} compliance - What the Compliance page shows about it in the window, or null.
 */

/**
 * What the Compliance page shows about a campaign to look at, over the report's window: carrier or network suspensions
 * in a case the customer can see, and how many of its messages content checks blocked.
 * @typedef {Object} InsightCampaignCompliance
 * @property {Array<{by: string, startedAt: string, liftedAt: string|null, endedAt: string|null, caseId: string}>} blocks -
 *   Suspensions that overlap the window, oldest first: who suspended it, when, when the carrier lifted it (null if it
 *   was not lifted), when it stopped applying (lifted, its number released or its case closed; null while it holds)
 *   and the case.
 * @property {number} contentBlocked - Messages content checks blocked on the UTC days the window covers (whole days, so
 *   up to a day either side of the window).
 */

/**
 * The AI Insights report for one campaign, brand, subgroup or the whole account.
 * @typedef {Object} InsightReport
 * @property {("account"|"subgroup"|"brand"|"campaign")} level - What the report covers.
 * @property {string} id - The entity (the group's ID at account level).
 * @property {string|null} name - Its display name.
 * @property {string|null} registrationType - The campaign's registration type; null above campaign level.
 * @property {InsightWindow|null} window - The window and its comparison window.
 * @property {string|null} generatedAt - When the figures were computed.
 * @property {string|null} nextRefreshAt - The earliest time a newer report can be ready, never in the past.
 * @property {("ready"|"collecting"|"disabled")} status - ready with figures; collecting while traffic or history is too little; disabled when AI Insights are off for the group.
 * @property {InsightCollecting|null} collecting - Progress while collecting.
 * @property {("improving"|"mixed"|"attention"|null)} outlook - The overall direction.
 * @property {("high"|"medium"|"low"|null)} confidence - How much the figures can be trusted.
 * @property {{messages: number, replies: number, responses: number, optOuts: number, scoredReplies: number}|null} volume - Counts in the window.
 * @property {InsightMetric[]} metrics - Headline metrics, in a fixed order.
 * @property {{grain: string, points: Array<{start: string, positive: number, neutral: number, negative: number}>}|null} sentimentSeries - Reply sentiment over the window; daily points start as the trend's days do.
 * @property {HighlightedText|null} lead - The one-line headline.
 * @property {HighlightedText|null} summary - The summary.
 * @property {InsightFinding[]} working - What is working.
 * @property {InsightFinding[]} hurting - What is hurting.
 * @property {InsightDriver[]} drivers - Account, subgroup and brand levels only.
 * @property {InsightRecommendation[]} recommendations - Suggestions.
 * @property {InsightTemplateRow[]} templates - Campaign level only.
 * @property {InsightCampaignToWatch[]} campaignsToWatch - Account, subgroup and brand levels only.
 */

/**
 * A reply theme. `share` and `priorShare` are percentages of the range's and the prior range's themes.
 * @typedef {Object} ReplyTheme
 * @property {string} id - The theme (an intent, "optOut" or "other").
 * @property {string} label - Display label.
 * @property {("positive"|"neutral"|"negative"|"mixed")} sentiment - mixed is Other only.
 * @property {number} count - Replies in the theme.
 * @property {number} share - Share of the range's themes.
 * @property {number|null} priorShare - Share of the prior range's themes; null with no prior replies.
 * @property {string|null} example - The latest real reply with this intent.
 * @property {string|null} exampleMessageId - That reply's message id.
 * @property {{campaignId: string, campaignName: string, registrationType: string|null, share: number}|null} topCampaign - The campaign with most of the theme.
 */

/**
 * A notable item in a reply summary.
 * @typedef {Object} ReplyNotable
 * @property {string} id - Stable id of the item.
 * @property {("good"|"bad")} tone - Whether it is good or bad news.
 * @property {string} title - One-line title.
 * @property {string} caption - The figures behind it.
 * @property {string} campaignId - The campaign it points to.
 * @property {string} campaignName - The campaign's display name (its ID).
 * @property {string|null} registrationType - The campaign's registration type.
 * @property {{campaignId: string, direction: string}} logsFilter - Filters that open those replies in the message log.
 */

/**
 * What the replies in a date range were about.
 * @typedef {Object} ReplyInsights
 * @property {{start: string, end: string, prior: {start: string, end: string}}} range - The range read and the span before it.
 * @property {string} generatedAt - When the summary was read.
 * @property {("ready"|"collecting"|"disabled")} status - ready from 200 scored replies, collecting below that, disabled when AI Insights are off for the group.
 * @property {{level: ("account"|"subgroup"|"brand"|"campaign"), id: string}} scope - The report GET /insights serves for the replies counted.
 * @property {number|null} replies - Replies in the range.
 * @property {number|null} responses - Replies other than opt-outs.
 * @property {number|null} optOuts - Opt-outs in the range.
 * @property {number|null} scoredReplies - Replies AI Insights has scored.
 * @property {{positive: number, neutral: number, negative: number}|null} sentiment - Scored replies by sentiment.
 * @property {ReplyTheme[]} themes - At most 8 named themes, largest first, plus Other.
 * @property {ReplyNotable[]} notable - Up to 3 items.
 */

/**
 * The intent AI Insights reads in a reply.
 * @typedef {Object} MessageIntent
 * @property {string} key - The intent.
 * @property {string} label - Display label.
 * @property {("good"|"neutral"|"bad")} tone - How the reply reads.
 * @property {string} why - Why it reads that way.
 * @property {string} handlingTip - How to handle it.
 * @property {string|null} exampleReply - An example reply written for that contact, for some intents.
 */

/**
 * The message a reply answered, as sent, with its template.
 * @typedef {Object} MessageInReplyTo
 * @property {string} messageId - The answered message.
 * @property {string|null} campaignId - Its campaign.
 * @property {string|null} campaignName - The campaign's display name (its ID).
 * @property {string|null} registrationType - The campaign's registration type.
 * @property {string|null} templateId - Its template; null for a message with no template.
 * @property {string|null} label - The template's display label.
 * @property {string} text - The message as sent.
 * @property {string|null} note - The template's figures for the last 7 days, or why there are none.
 */

/**
 * The AI read of one message.
 * @typedef {Object} MessageInsight
 * @property {string} messageId - The message.
 * @property {("INBOUND"|"OUTBOUND")} direction - Reply or sent message.
 * @property {("ready"|"disabled")} status - disabled when AI Insights are off for the group.
 * @property {string|null} campaignId - Its campaign; null for P2P or no campaign.
 * @property {string|null} campaignName - The campaign's display name (its ID).
 * @property {string|null} registrationType - The campaign's registration type.
 * @property {MessageIntent|null} intent - Replies only.
 * @property {MessageInReplyTo|null} inReplyTo - Replies only, when matched to the message they answered.
 * @property {{id: string, label: string, responseRate: number|null, optOutRate: number|null, deliveryRate: number|null, windowDays: number, note: string|null}|null} template - Sent messages only: the template's figures for the last 7 days (percentages, or null with a note).
 * @property {Array<{key: string, label: string, tone: ("good"|"bad"), detail: string}>} traits - Sent messages only: what works for or against the template.
 */

/**
 * One thing that needs attention on a group's calls.
 * @typedef {Object} VoiceInsightAlert
 * @property {string} id - Stable id of the alert within a response.
 * @property {("answerRateDrop"|"shortCallsUp"|"carrierFailures"|"abandonmentUp"|"sentimentDown")} signal - What was found.
 * @property {("number"|"carrier"|"account")} unit - What `key` names.
 * @property {string} key - The phone number or carrier; for account, the direction (outbound or inbound) or AI_VOICE.
 * @property {string} title - One-line title.
 * @property {string} change - The figures behind it.
 * @property {string} suggestion - What it usually means and what to check.
 * @property {number} value - The figure now: a percentage, or for sentimentDown a score from -100 to 100.
 * @property {number} baseline - What it is compared with: the period before, or for carrierFailures the other carriers.
 * @property {number} severity - How many times over its threshold it is (1 = just at it).
 */

/**
 * What needs attention on a group's calls in a period.
 * @typedef {Object} VoiceInsights
 * @property {("ready"|"collecting"|"disabled")} status - collecting under minCalls calls, disabled when voice insights are off for the group.
 * @property {string} groupId - The group.
 * @property {{start: string, end: string, prior: {start: string, end: string}}} range - The period read and the period it is compared with.
 * @property {string} generatedAt - When the calls were read.
 * @property {number|null} totalCalls - Calls in the period; null when disabled.
 * @property {number} minCalls - The fewest calls a period needs.
 * @property {boolean} compared - Whether the period before could be read. When false, only checks that need no comparison ran.
 * @property {string|null} summary - A short AI summary of the alerts, or null when there are none or it could not be written.
 * @property {VoiceInsightAlert[]} alerts - What needs attention, worst first.
 */

/**
 * AI Insights reads under /insights: reports, what replies were about, the AI read of one message, and what needs
 * attention on calls. Rates are
 * percentages, unrounded; responseRate is replies per 100 sends, so it goes above 100 when replies outnumber sends.
 * The routes return 404 until AI Insights is enabled on the API.
 */
export class Insights {
	/**
	 * Keep the JSON client every insights request goes through.
	 * @param {any} client - The JSON request client
	 * @param {boolean} [enableAdmin] - Whether admin-scoped behaviors are enabled
	 */
	constructor(client, enableAdmin) {
		this.client = client;
		this.enableAdmin = enableAdmin;
	}

	/**
	 * Get the AI Insights report for one campaign, brand, subgroup or the whole account, over 1, 7 or 30 days: the last
	 * ones, or your own dates with startDate and endDate. status is ready with figures, collecting while the scope has too
	 * little traffic or history, and disabled when AI Insights are off for the group. Without startDate and endDate,
	 * figures come from the hourly report (UTC days); generatedAt says when they were computed. With them, figures are
	 * read for your own dates and kept for 1 minute; if they are not read within 3 seconds, the server is too busy to
	 * read them, or the read fails, the hourly report comes back instead, with its own window and UTC trend days. With no
	 * hourly report yet, a collecting report comes back on your dates.
	 * @async
	 * @roles api, admin, developer, billing, user
	 * @param {Object} params - The parameters for the report
	 * @param {string} [params.groupId] - The Group ID
	 * @param {("account"|"subgroup"|"brand"|"campaign")} params.level - What the report covers (required)
	 * @param {string} [params.id] - The subgroup, brand or campaign ID. Required below the account level; leave it out for account.
	 * @param {(1|7|30)} [params.windowDays] - The period in days. Omitted: 7. With startDate and endDate, the length they must span, give or take an hour: send 1 or 30 for a range of that length.
	 * @param {string} [params.startDate] - Start of the period on your own dates (ISO-8601 date or timestamp), not in the future. Send it with endDate, or neither. A date names a whole UTC day; for your own day, send timestamps with your UTC offset and dateBounds "exact".
	 * @param {string} [params.endDate] - End of the period, inclusive (ISO-8601 date or timestamp): no later than the end of today, and in "exact" mode not a midnight (end at 23:59:59.999). In "exact" mode its UTC offset sets the days of the daily trend.
	 * @param {("day"|"exact")} [params.dateBounds] - "day" widens each date to its whole UTC day; "exact" uses each timestamp as sent. Omitted: "day". Only with startDate and endDate.
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @throws {Error} Throws an error if the level parameter is missing.
	 * @returns {Promise<SdkResponse<InsightReport>>} - The report.
	 */
	async getInsightReport({ groupId, level, id, windowDays, startDate, endDate, dateBounds, options = {} }) {
		this.client._require({ level });
		const queryString = this.client._getQueryString({ groupId, level, id, windowDays, startDate, endDate, dateBounds });
		return this.client(`/insights${queryString}`, { method: "GET", ...options });
	}

	/**
	 * Get what the replies in a date range were about, with the same filters as messages.getAnalytics: counts, reply
	 * sentiment, themes by intent and up to 3 notable items. Read live on every request. The range is at most 31 days.
	 * @async
	 * @roles api, admin, developer, billing, user
	 * @param {Object} params - The parameters for the reply summary
	 * @param {string} [params.groupId] - The Group ID
	 * @param {string} [params.startDate] - Start of the range (ISO-8601 date or timestamp). Required by the API.
	 * @param {string} [params.endDate] - End of the range (ISO-8601 date or timestamp). Required by the API.
	 * @param {("day"|"exact")} [params.dateBounds] - "day" widens each date to its whole UTC day; "exact" uses each timestamp as sent. Omitted: "day".
	 * @param {string|string[]} [params.subgroupId] - Filter by subgroup. A single value, an array, or a comma-separated string.
	 * @param {string|string[]} [params.brandId] - Filter by brand. A single value, an array, or a comma-separated string.
	 * @param {string|string[]} [params.campaignId] - Filter by campaign. A single value, an array, or a comma-separated string.
	 * @param {string|string[]} [params.phoneNumber] - Filter by your sending number. A single value, an array, or a comma-separated string.
	 * @param {string|string[]} [params.carrier] - Filter replies by carrier. Pass an array for several; a comma is read as part of the carrier name.
	 * @param {string|string[]} [params.channel] - Filter by channel: tenDLC, virtualLongCode, alphanumeric, tollFree, shortCode or p2p.
	 * @param {string|string[]} [params.region] - Filter by region, as on messages.getAnalytics.
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<ReplyInsights>>} - The reply summary.
	 */
	async getReplyInsights({ groupId, startDate, endDate, dateBounds, subgroupId, brandId, campaignId, phoneNumber, carrier, channel, region, options = {} }) {
		const queryString = this.client._getQueryString({ groupId, startDate, endDate, dateBounds, subgroupId, brandId, campaignId, phoneNumber, carrier, channel, region });
		return this.client(`/insights/replies${queryString}`, { method: "GET", ...options });
	}

	/**
	 * Get the AI read of one message, made live on every request. A reply gets its intent and, when matched, the message
	 * it answered; a sent message gets its template's figures for the last 7 days and the traits that work for or
	 * against it. status is ready or disabled.
	 * @async
	 * @roles api, admin, developer, billing, user
	 * @param {Object} params - The parameters for the message read
	 * @param {string} [params.groupId] - The Group ID
	 * @param {string} params.id - The message's _id (required)
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @throws {Error} Throws an error if the id parameter is missing.
	 * @returns {Promise<SdkResponse<MessageInsight>>} - The message read.
	 */
	async getMessageInsight({ groupId, id, options = {} }) {
		this.client._require({ id });
		const queryString = this.client._getQueryString({ groupId, id });
		return this.client(`/insights/message${queryString}`, { method: "GET", ...options });
	}

	/**
	 * Get what needs attention on a group's calls in a period, against the period before it: alerts, worst first, and a
	 * short AI summary of them. status is ready, collecting while the period has fewer than minCalls calls, and disabled
	 * when voice insights are off for the group.
	 * @async
	 * @roles api, admin, developer, billing, user
	 * @param {Object} params - The parameters for the voice insights
	 * @param {string} [params.groupId] - The Group ID
	 * @param {string} [params.startDate] - Start of the period (ISO-8601 date or timestamp). Required by the API. A timestamp is used as sent; a date names its whole UTC day.
	 * @param {string} [params.endDate] - End of the period, inclusive (ISO-8601 date or timestamp). Required by the API.
	 * @param {string} [params.previousStartDate] - Start of the period to compare with. Send it with previousEndDate, or neither. Omitted: the same length of time just before startDate.
	 * @param {string} [params.previousEndDate] - End of the period to compare with, inclusive; before startDate.
	 * @param {("INBOUND"|"OUTBOUND")} [params.direction] - Only calls in one direction. Omitted: both.
	 * @param {string} [params.callSource] - Filter by call source, a comma-separated list, as on voice.analytics.get.
	 * @param {string} [params.subgroupId] - Filter by subgroup.
	 * @param {string} [params.number] - Filter by phone number: matches part of either side of the call.
	 * @param {string} [params.carrier] - Filter by carrier.
	 * @param {RequestOptions} [params.options] - Additional options for the request
	 * @returns {Promise<SdkResponse<VoiceInsights>>} - The voice insights.
	 */
	async getVoiceInsights({ groupId, startDate, endDate, previousStartDate, previousEndDate, direction, callSource, subgroupId, number, carrier, options = {} }) {
		const queryString = this.client._getQueryString({ groupId, startDate, endDate, previousStartDate, previousEndDate, direction, callSource, subgroupId, number, carrier });
		return this.client(`/insights/voice${queryString}`, { method: "GET", ...options });
	}
}
