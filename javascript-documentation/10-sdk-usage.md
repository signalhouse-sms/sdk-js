# SignalHouse JavaScript SDK Documentation

## Installation

```bash
npm install @signalhouse-sms/sdk
```

---

## Initialization

```javascript
import { SignalHouseSDK } from "@signalhouse-sms/sdk";

const signalHouse = new SignalHouseSDK({
  apiKey: "your-api-token",
  baseUrl: "https://v2.signalhouse.io",
});
```

---

## Configuration Options

| Option | Type | Required | Default | Description |
|--------|------|----------|---------|-------------|
| `apiKey` | string | Yes | -- | JWT token or service user token for authentication |
| `baseUrl` | string | Yes | -- | API base URL |

The SDK throws an error at initialization if `apiKey` or `baseUrl` is missing.

---

## Per-Request Token Override

Every SDK method accepts an `options` object that can include a `token` to override the default `apiKey` for that single request. This is useful for multi-tenant applications or user impersonation.

```javascript
// Initialize with a service account token
const signalHouse = new SignalHouseSDK({
  apiKey: "service-account-token",
  baseUrl: "https://v2.signalhouse.io",
});

// Make a request on behalf of a specific user
const response = await signalHouse.messages.getMessages({
  page: 1,
  limit: 10,
  options: { token: "user-specific-jwt-token" },
});
```

The per-request token takes precedence over the `apiKey` provided at initialization. The original `apiKey` remains unchanged for subsequent requests.

---

## Custom Headers

Pass additional headers to any SDK method via the `options.headers` property:

```javascript
const response = await signalHouse.numbers.getPhoneNumbers({
  page: 1,
  limit: 20,
  options: {
    headers: {
      "X-Request-Id": "req_abc123",
      "X-Custom-Header": "custom-value",
    },
  },
});
```

---

## Available Domains

The SDK organizes API endpoints into domain namespaces:

| Domain | Description |
|--------|-------------|
| `signalHouse.auth` | Login, session validation, password management |
| `signalHouse.billing` | Wallet balance, transactions, payment methods |
| `signalHouse.brands` | 10DLC brand registration and management |
| `signalHouse.campaigns` | 10DLC campaign creation and management |
| `signalHouse.compliance` | Compliance cases: read cases, answer requirements, upload and download files; staff methods under `compliance.admin` |
| `signalHouse.groups` | Group management |
| `signalHouse.insights` | AI Insights: reports, what replies were about, the AI read of one message |
| `signalHouse.landings` | Landing page creation and management |
| `signalHouse.messages` | Send SMS/MMS/Group MMS, query messages, analytics |
| `signalHouse.notifications` | Notification management |
| `signalHouse.numbers` | Search, purchase, assign, transfer, release numbers |
| `signalHouse.shortlinks` | URL shortener management |
| `signalHouse.subgroups` | Subgroup CRUD operations |
| `signalHouse.subscriptions` | Subscription plan management |
| `signalHouse.templates` | Channel-generic message templates: drafts, versions, publish, validation, media |
| `signalHouse.rcs.agents` | RCS agents linked to a brand and campaign: drafts, validate, submit, images |
| `signalHouse.rcs.messages` | RCS messages: send, validate, estimate, capability check, read |
| `signalHouse.users` | User management, service users |
| `signalHouse.verify` | Carrier phone-number checks: SIM Swap and Number Verify |
| `signalHouse.webhooks` | Webhook registration and management |

---

## Domain Method Reference

### Auth

| Method | Parameters | Description |
|--------|-----------|-------------|
| `login` | `{ email, password, deviceToken }` | Login with email and password; returns `{ token }` or a 2FA challenge (`mfaRequired`) |
| `resetPassword` | `{ userId, newPassword }` | Reset a user's password |
| `getAuthHistory` | `{ groupId, userId, page, limit }` | Get token login history |
| `logoutAll` | `{}` | Log out all other users in the caller's active group |
| `getGroupId` | `{}` | Get the Group ID associated with your JWT (your active group) |
| `getOAuthProviders` | `{}` | List the OAuth sign-in providers enabled on this API |
| `getOAuthAuthorizationUrl` | `{ provider, next, email, linkTicket, reauthTicket }` | Build the browser URL that starts an OAuth sign-in (no request is made). `next` is an optional same-site path handed back on the `/auth/callback` redirect; `email` is required for `provider: "sso"` sign-in; `linkTicket` links the provider to the signed-in account instead; `reauthTicket` signs the account in again to confirm it's them |
| `getOAuthLinks` | `{}` | Your sign-in methods: `passwordKnown` and linked providers |
| `createOAuthLink` | `{ provider }` | Start linking a provider; returns a 2-minute `linkTicket` (needs a fresh `confirmTwoFactorIdentity`) |
| `createOAuthReauth` | `{ provider }` | Start signing in again with a linked provider to confirm it's you (not Google: refused with 400); returns a 2-minute `reauthTicket` and a `reauthSecret` to keep for `confirmOAuthReauth`. The browser comes back to `/Settings/Security` with a single-use `pendingReauth` (the session that started it redeems it with confirmOAuthReauth) or `reauthError` |
| `confirmOAuthReauth` | `{ pendingReauth, reauthSecret }` | Finish a re-sign-in: the `pendingReauth` from the `/Settings/Security` redirect; only the same account and session that started it can redeem it. Returns `{ identityConfirmed }` |
| `confirmOAuthLink` | `{ pendingLink }` | Finish a link: the `pendingLink` from the `/Settings/Security` redirect; only the account that started the link can confirm it |
| `deleteOAuthLink` | `{ provider }` | Unlink a provider; refused when it is your only way to sign in, or with 2FA on and no password the last Microsoft, Apple or SSO sign-in (needs a fresh `confirmTwoFactorIdentity`) |
| `readOAuthTicket` | `{ ticket }` | Read what an OAuth callback ticket resolves to: `session`, `select` or `signup` |
| `exchangeOAuthTicket` | `{ ticket, userId, deviceToken }` | Exchange a `session`/`select` ticket for a JWT (`userId` required for `select`); may return a 2FA challenge |
| `getTwoFactorSettings` | `{}` | Your 2FA methods (masked), default, backup-code counts, trusted devices |
| `confirmTwoFactorIdentity` | `{ password, code, method, usingBackupCode }` | Confirm it's you before a sensitive 2FA change: a `code` (or backup code) while 2FA is on, the `password` while it's off. Lasts 5 minutes, unlocks one change |
| `sendTwoFactorIdentityCode` | `{ method }` | Send a code by `sms` or `email` for `confirmTwoFactorIdentity` |
| `startTwoFactorEnrollment` | `{ method, phone, address, deviceName }` | Start enrolling `app`, `sms` or `email` (needs `confirmTwoFactorIdentity` first) |
| `confirmTwoFactorEnrollment` | `{ enrollmentId, code }` | Confirm enrollment; the first method returns backup codes |
| `setTwoFactorPrimaryMethod` | `{ method }` | Choose the default method |
| `removeTwoFactorMethod` | `{ method }` | Remove a method (last one turns 2FA off; needs `confirmTwoFactorIdentity` first) |
| `regenerateBackupCodes` | `{}` | Replace all backup codes (needs `confirmTwoFactorIdentity` first) |
| `revokeTrustedDevice` | `{ deviceId }` | Stop trusting a device |
| `disableTwoFactor` | `{}` | Turn 2FA off (needs `confirmTwoFactorIdentity` first) |
| `getTwoFactorPrompt` / `dismissTwoFactorPrompt` | `{}` | Enrollment prompt due? / dismiss it |
| `sendTwoFactorChallengeCode` | `{ challengeId, method }` | Send a sign-in code by `sms` or `email` |
| `verifyTwoFactorChallenge` | `{ challengeId, code, method, usingBackupCode, rememberDevice, deviceName }` | Verify the code; returns `{ token, deviceToken? }` |
| `cancelTwoFactorChallenge` | `{ challengeId }` | Cancel a pending challenge |
| `admin.resetUserTwoFactor` | `{ userId }` | Staff only (`enableAdmin`): turn 2FA off for a locked-out user |

```javascript
// Login
const response = await signalHouse.auth.login({
  email: "user@example.com",
  password: "securePassword123",
});

// Reset password
await signalHouse.auth.resetPassword({
  userId: "507f1f77bcf86cd799439011",
  newPassword: "newSecurePassword456",
});

// Get auth history
const history = await signalHouse.auth.getAuthHistory({
  groupId: "G0000001",
  userId: "507f1f77bcf86cd799439011",
  page: 1,
  limit: 25,
});

// Log out all other users in the active group
const response = await signalHouse.auth.logoutAll();
if (response.success) {
  console.log(response.data.loggedOutCount);
}

// Get the Group ID associated with your JWT (needed for most other requests)
const group = await signalHouse.auth.getGroupId();
if (group.success) {
  console.log(group.data.groupId);
}

// Two-factor sign-in: a 2FA-protected account gets a challenge instead of a token
const signIn = await signalHouse.auth.login({ email, password, deviceToken: savedDeviceToken });
if (signIn.success && signIn.data.mfaRequired) {
  const { challengeId } = signIn.data;
  await signalHouse.auth.sendTwoFactorChallengeCode({ challengeId, method: "email" }); // not needed for "app"
  const verified = await signalHouse.auth.verifyTwoFactorChallenge({ challengeId, code: "418502", rememberDevice: true });
  console.log(verified.data.token, verified.data.deviceToken); // keep deviceToken to skip 2FA next time
}

// Sign in with a provider: send the browser to the authorization URL...
window.location.href = signalHouse.auth.getOAuthAuthorizationUrl({ provider: "google" });

// ...then, on the page the API redirects back to with ?ticket=...
const ticket = await signalHouse.auth.readOAuthTicket({ ticket: ticketFromUrl });
if (ticket.success && ticket.data.kind === "session") {
  const { data } = await signalHouse.auth.exchangeOAuthTicket({ ticket: ticketFromUrl });
  console.log(data.token);
}
```

---

### Billing

| Method | Parameters | Description |
|--------|-----------|-------------|
| `getTransactionHistory` | `{ groupId, subgroupId, entryType, transactionType, startDate, endDate }` | Get transaction history with filters |
| `getWallet` | `{ groupId }` | Get wallet balance and settings |
| `updateWallet` | `{ groupId, autoRechargeEnabled, autoRechargeThreshold, autoRechargeToAmount, primaryPaymentMethodId, secondaryPaymentMethodId }` | Update wallet auto-recharge settings. The payment methods must already be attached (`addPaymentMethod`), otherwise 400 |
| `getPaymentMethods` | `{ groupId }` | List saved payment methods |
| `addFunds` | `{ groupId, amount, paymentMethodId }` | Add funds to wallet. `paymentMethodId` must already be attached (`addPaymentMethod`), otherwise 400 |
| `addPaymentMethod` | `{ groupId, paymentMethodId }` | Save a new payment method |
| `removePaymentMethod` | `{ groupId, paymentMethodId }` | Remove a saved payment method |
| `getInvoiceDetails` | `{ groupId, subgroupId, startDate, endDate }` | Get invoice/billing details |
| `getFees` | `{ groupId }` | Get fee schedule for the group |

```javascript
// Get wallet balance
const wallet = await signalHouse.billing.getWallet({
  groupId: "G0000001",
});

// Add funds
await signalHouse.billing.addFunds({
  groupId: "G0000001",
  amount: 5000000, // $5.00 in microdollars
  paymentMethodId: "pm_abc123",
});

// Update auto-recharge settings
await signalHouse.billing.updateWallet({
  groupId: "G0000001",
  autoRechargeEnabled: true,
  autoRechargeThreshold: 1000000, // $1.00 in microdollars
  autoRechargeToAmount: 10000000, // $10.00 in microdollars
  primaryPaymentMethodId: "pm_abc123",
});

// Get transaction history
const transactions = await signalHouse.billing.getTransactionHistory({
  groupId: "G0000001",
  startDate: "2026-01-01",
  endDate: "2026-03-14",
});
```

---

### Brands

| Method | Parameters | Description |
|--------|-----------|-------------|
| `getBrands` | `{ id, subgroupId, groupId, page, limit, status, registrationType, currentTollFreeCarrier, search }` | List brands with filters. With `subgroupId` or `groupId`, `currentTollFreeCarrier: true` returns only toll-free brands that a new toll-free campaign in that group can use. `search` takes a string or an array; each value is sent as its own `search` key and every value must match. Free text matches `brandId`, `displayName` and `companyName`, or all eight fields on the staff list; `field:term` searches one of `brandId`, `displayName`, `companyName`, `ein`, `email`, `groupId`, `subgroupId`, `referenceId`. Each term is 3 to 100 characters, at most 5 terms. Staff roles listing every brand (no id/subgroupId/groupId) may also pass `sortBy`, `sortOrder`, `entityType`, `ein`, `email`, `referenceId`, `groupIds`, `createdFrom`, `createdTo`, `excludeDeleted`, and get `{ data, total, page, limit, totalPages }` back when paging. A toll-free brand's `tollFree.reviewsBusinessOnSubmit` says whether it's reviewed when it's submitted and keeps its business details from then on; such a brand also carries its `tollFree.businessStructure`, `industry`, `contactEmail`, `contactJobTitle` and `contactJobLevel`, and `tollFree.rejectionReason` (why its review rejected it, in plain English, or null) |
| `createBrand` | `{ brandData }` | Create a new 10DLC brand |
| `createTollFreeBrand` | `{ brandData }` | Create a new toll-free brand; the toll-free details go under `brandData.tollFree`. When the group's toll-free brands are reviewed on submit (see `getTollFreeRequirements`), `brandData.tollFree` also needs `businessStructure`, `industry`, `contactEmail`, `contactJobTitle` and `contactJobLevel`, `tollFree.countryCode` must be `US` or `CA`, and `state` must be a 2-letter state or province code; any other group gets 400 if it sends any of those five. Such a brand stays `DCA_PENDING` until it's reviewed (usually 1–2 business days), then becomes `DCA_ACTIVE`, or `DCA_REJECTED` with `tollFree.rejectionReason` saying why. Its business details can't be changed after it's submitted, so a rejected brand is fixed by creating it again with the corrections. Returns 202 with the new brand |
| `getTollFreeRequirements` | `{ groupId }` | Get whether a group's new toll-free brands are reviewed when they're submitted: `{ groupId, reviewsBusinessOnSubmit }`. When `reviewsBusinessOnSubmit` is true, `createTollFreeBrand` needs `tollFree.businessStructure`, `industry`, `contactEmail`, `contactJobTitle` and `contactJobLevel`, a `tollFree.countryCode` of `US` or `CA` and a 2-letter state or province code; when it's false, those five fields are refused |
| `updateBrand` | `{ brandId, brandData }` | Update brand information |
| `deleteBrand` | `{ brandId }` | Delete (soft) a brand |
| `transferBrand` | `{ subgroupId, brandIds }` | Transfer brands to a different subgroup |
| `getExternalVetting` | `{ brandId }` | Get external vetting info for a brand |
| `createExternalVetting` | `{ brandId }` | Submit brand for external vetting |
| `importExternalVetting` | `{ brandId, vettingProviderId, vettingId, vettingToken }` | Import an existing external vetting record (not billable) |
| `revetBrand` | `{ brandId }` | Resubmit brand for vetting |

```javascript
// List brands
const brands = await signalHouse.brands.getBrands({
  groupId: "G0000001",
  status: "VERIFIED",
  page: 1,
  limit: 25,
});

// Create a brand
const newBrand = await signalHouse.brands.createBrand({
  brandData: {
    entityType: "PRIVATE_PROFIT",
    displayName: "My Company",
    companyName: "My Company LLC",
    ein: "12-3456789",
    // ... additional brand fields
  },
});

// Transfer brands to another subgroup
await signalHouse.brands.transferBrand({
  subgroupId: "SG0000002",
  brandIds: ["brand_abc123", "brand_def456"],
});
```

---

### Campaigns

| Method | Parameters | Description |
|--------|-----------|-------------|
| `getCampaigns` | `{ id, brandId, subgroupId, groupId, page, limit, status, search, sortBy, sortOrder, includeTotal }` | List campaigns with filters. With `groupId`, `page` and `limit`, `includeTotal: true` returns `{ data, total, page, limit, totalPages }` instead of the array. With `groupId`, `sortBy` takes `campaignId`, `brandId`, `subgroupId`, `createdAt`, `status` or `usecase`, and `sortOrder` takes `asc` or `desc` (default). `search` takes a string or an array; each value is sent as its own `search` key and every value must match. Free text matches `campaignId`, or `campaignId` and `brandId` on the staff list (no id/brandId/subgroupId/groupId); `field:term` searches `campaignId` or `brandId`. Each term is 3 to 100 characters, at most 5 terms. |
| `createCampaign` | `{ campaignData }` | Create a new 10DLC campaign |
| `updateCampaign` | `{ campaignId, campaignData }` | Update campaign details |
| `deleteCampaign` | `{ campaignId }` | Delete (soft) a campaign |

```javascript
// List campaigns
const campaigns = await signalHouse.campaigns.getCampaigns({
  brandId: "brand_abc123",
  status: "ACTIVE",
  page: 1,
  limit: 25,
});

// Create a campaign
const newCampaign = await signalHouse.campaigns.createCampaign({
  campaignData: {
    brandId: "brand_abc123",
    usecase: "MARKETING",
    description: "Promotional messages for product launches",
    sampleMessages: ["Check out our new product!", "Sale starts today!"],
    // ... additional campaign fields
  },
});

// Update a campaign
await signalHouse.campaigns.updateCampaign({
  campaignId: "cmp_def456",
  campaignData: {
    description: "Updated campaign description",
  },
});
```

---

### Groups

| Method | Parameters | Description |
|--------|-----------|-------------|
| `getGroup` | `{ id }` | Get group details by ID |
| `updateGroup` | `{ id, groupData }` | Update group information |
| `getSsoConfiguration` | `{ groupId }` | Enterprise SSO configuration: identity provider (no secret), domains with TXT records, redirect URL |
| `saveSsoConnection` | `{ groupId, issuer, clientId, clientSecret, enabled }` | Create or update the OpenID Connect identity provider (needs a fresh `auth.confirmTwoFactorIdentity`) |
| `deleteSsoConnection` | `{ groupId }` | Remove the identity provider and its domains (needs a fresh `auth.confirmTwoFactorIdentity`) |
| `addSsoDomain` | `{ groupId, domain }` | Claim an email domain; returns its TXT record |
| `verifySsoDomain` | `{ groupId, domain }` | Verify a claimed domain by DNS |
| `removeSsoDomain` | `{ groupId, domain }` | Remove a domain from SSO |

```javascript
// Get group details
const group = await signalHouse.groups.getGroup({
  id: "G0000001",
});

// Update group
await signalHouse.groups.updateGroup({
  id: "G0000001",
  groupData: {
    companyName: "Updated Company Name",
  },
});
```

---

### Insights

Roles: api, admin, developer, billing, user. Rates are percentages, unrounded; `responseRate` is replies per 100 sends, so it goes above 100 when replies outnumber sends. Text with emphasis is `{ text, highlights }`, offsets in Unicode code points. The routes return 404 until AI Insights is enabled on the API.

| Method | Parameters | Description |
|--------|-----------|-------------|
| `getInsightReport` | `{ groupId, level, id, windowDays, startDate, endDate, dateBounds }` | `GET /insights`. Report for a campaign, brand, subgroup or the account over 1, 7 or 30 days (default 7); `level` required, `id` required below account. `status` is ready, collecting or disabled |
| `getReplyInsights` | `{ groupId, startDate, endDate, dateBounds, subgroupId, brandId, campaignId, phoneNumber, carrier, channel, region }` | `GET /insights/replies`. What replies were about: counts, sentiment, themes, up to 3 notable items. Range at most 31 days; `carrier` takes an array (a comma is part of a carrier name) |
| `getMessageInsight` | `{ groupId, id }` | `GET /insights/message`. AI read of one message: a reply's intent, or a sent message's template figures for the last 7 days |
| `getVoiceInsights` | `{ groupId, startDate, endDate, previousStartDate, previousEndDate, direction, callSource, subgroupId, number, carrier }` | `GET /insights/voice`. What needs attention on calls against the period before: alerts, worst first, and a short AI summary. `status` is ready, collecting or disabled |

```javascript
// Campaign report for the last 30 days
const report = await signalHouse.insights.getInsightReport({
  groupId: "G0000001",
  level: "campaign",
  id: "C7L77MU",
  windowDays: 30,
});

// What replies were about this week
const replies = await signalHouse.insights.getReplyInsights({
  groupId: "G0000001",
  startDate: "2026-12-01",
  endDate: "2026-12-07",
  campaignId: "C7L77MU",
});

// AI read of one message
const insight = await signalHouse.insights.getMessageInsight({
  groupId: "G0000001",
  id: "messageObjectId",
});

// What needs attention on calls this week
const voice = await signalHouse.insights.getVoiceInsights({
  groupId: "G0000001",
  startDate: "2026-12-08",
  endDate: "2026-12-14",
});
```

---

### Landings

| Method | Parameters | Description |
|--------|-----------|-------------|
| `getLandings` | `{ landingId }` | Get a landing page by ID |
| `getLandingByBrandId` | `{ brandId }` | Get landing page associated with a brand |
| `createLanding` | `{ landingData, file }` | Create a landing page with optional image upload |
| `updateLanding` | `{ landingId, landingData, file }` | Update a landing page with optional image upload |
| `deleteLanding` | `{ landingId }` | Delete a landing page |

```javascript
// Get a landing page
const landing = await signalHouse.landings.getLandings({
  landingId: "land_abc123",
});

// Create a landing page with image
const newLanding = await signalHouse.landings.createLanding({
  landingData: {
    brandId: "brand_abc123",
    title: "My Landing Page",
    body: "Welcome to our page!",
  },
  file: imageFileObject, // File object from browser input
});

// Update a landing page
await signalHouse.landings.updateLanding({
  landingId: "land_abc123",
  landingData: {
    title: "Updated Title",
  },
});
```

---

### Messages

| Method | Parameters | Description |
|--------|-----------|-------------|
| `getMessages` | `{ id, campaignId, brandId, subgroupId, groupId, status, direction, messageType, carrier, sentimentLabel, startDate, endDate, sortField, sortOrder, page, limit, templateId, templateVersion, bulkId, fallbackReason, billingClass, deliveredChannel, isTest }` | List messages with filters; the last seven filter RCS messages |
| `getMessage` | `{ id }` | Get one message of any type |
| `getMessageInteractions` | `{ id }` | Get the taps on one RCS message |
| `getAnalytics` | `{ groupId, subgroupId, brandId, campaignId, phoneNumber, carrier, startDate, endDate }` | Get aggregated message analytics |
| `sendSMS` | `{ senderPhoneNumber, recipientPhoneNumbers, messageBody, statusCallbackUrl, enableShortlink, maxQueueSeconds }` | Send an SMS message. Recipients that are all test numbers (19999990000 to 19999990359) return `{ simulated: true, webhooks }` and no message is recorded, sent or charged; mixing test numbers with other recipients is rejected with 400 `MIXED_TEST_RECIPIENTS`, and `details.testPhoneNumbers` and `details.realPhoneNumbers` list the test numbers and the other recipients |
| `sendMMS` | `{ senderPhoneNumber, recipientPhoneNumbers, messageBody, mediaUrls, statusCallbackUrl, enableShortlink, enableCompression, images, maxQueueSeconds }` | Send an MMS message with media. Recipients that are all test numbers (19999990000 to 19999990359) return `{ simulated: true, webhooks }` and no message is recorded, sent or charged; mixing test numbers with other recipients is rejected with 400 `MIXED_TEST_RECIPIENTS`, and `details.testPhoneNumbers` and `details.realPhoneNumbers` list the test numbers and the other recipients |
| `sendGroupMessage` | `{ senderPhoneNumber, recipientPhoneNumbers, messageBody, mediaUrls, statusCallbackUrl, enableShortlink, enableCompression, images, maxQueueSeconds }` | Send a group MMS message. Recipients that are all test numbers (19999990000 to 19999990359) return `{ simulated: true, webhooks }` and no message is recorded, sent or charged; mixing test numbers with other recipients is rejected with 400 `MIXED_TEST_RECIPIENTS`, and `details.testPhoneNumbers` and `details.realPhoneNumbers` list the test numbers and the other recipients |

```javascript
// Send an SMS
const smsResponse = await signalHouse.messages.sendSMS({
  senderPhoneNumber: "11234567890",
  recipientPhoneNumbers: ["10987654321"],
  messageBody: "Hello from SignalHouse!",
  statusCallbackUrl: "https://example.com/webhook",
  enableShortlink: true,
});

// Send an MMS with media URLs
const mmsResponse = await signalHouse.messages.sendMMS({
  senderPhoneNumber: "11234567890",
  recipientPhoneNumbers: ["10987654321"],
  messageBody: "Check this out!",
  mediaUrls: ["https://example.com/image.jpg"],
  enableCompression: true,
});

// Send an MMS with file uploads
const mmsUpload = await signalHouse.messages.sendMMS({
  senderPhoneNumber: "11234567890",
  recipientPhoneNumbers: ["10987654321"],
  messageBody: "Photo attached!",
  images: [fileObject], // File objects from browser input
  enableCompression: true,
});

// Send a group MMS
const groupResponse = await signalHouse.messages.sendGroupMessage({
  senderPhoneNumber: "11234567890",
  recipientPhoneNumbers: ["10987654321", "10987654322", "10987654323"],
  messageBody: "Group message!",
  mediaUrls: ["https://example.com/image.jpg"],
});

// Get messages with filters
const messages = await signalHouse.messages.getMessages({
  status: "DELIVERED",
  direction: "OUTBOUND",
  startDate: "2026-01-01",
  endDate: "2026-03-14",
  page: 1,
  limit: 50,
});

// Get analytics
const analytics = await signalHouse.messages.getAnalytics({
  groupId: "G0000001",
  startDate: "2026-01-01",
  endDate: "2026-03-14",
});
```

---

### Templates

Channel-generic templates under `/template` (today the only channel is `"rcs"`). Each template has an immutable published version and at most one editable draft. Every call takes `groupId`. Writes apply directly (last write wins); 409 codes are `TEMPLATE_ARCHIVED`, `TEMPLATE_NAME_TAKEN`, `NO_DRAFT` (publish with no draft) and `DRAFT_CHANGED` (publish only: the draft changed while it was being published; publish again). Returns 404 while RCS is disabled for the environment. Bodies are the raw `RcsTemplateBody` (`channel: "rcs"`, optional `contentFormat`, `content`, `variables`, `defaults`, `fallback`); the SDK never converts them. `contentFormat` defaults to `"content.v1"`, the block contract (`content.blocks`) and the only format the API stores and returns; `"google.rcs"` sends Google's RBM `AgentContentMessage` as `content`, which the API converts to `content.v1`. A `VIEW_LOCATION` suggestion takes `latitude` and `longitude`, or an `address` the API geocodes. A `version` selector is a positive integer, `"draft"` or `"published"`; omitted means the published version, else the draft.

| Method | Parameters | Description |
|--------|-----------|-------------|
| `create` | `{ groupId, name, tag, body }` | Create a template with draft version 1 (the response adds `validation`: `{ valid, errors, warnings }`, null when the checks could not run; a draft saves even when it lists errors); returns `{ head, version }` |
| `list` | `{ groupId, state, channel, tag, search, sortBy, sortOrder, page, limit }` | List templates; returns `{ data, total, page, limit }` |
| `get` | `{ templateId, groupId, version }` | Get a template head with one version |
| `update` | `{ templateId, groupId, name, tag, body }` | Rename, retag or replace the draft body; `tag: null` clears it, omitted leaves it unchanged |
| `publish` | `{ templateId, groupId }` | Publish the current draft; no draft returns 409 `NO_DRAFT`, a draft changed mid-publish returns 409 `DRAFT_CHANGED` (publish again), an incomplete draft returns 400 `TEMPLATE_INVALID`; a block whose text or image the Moderation API flags is an error with code `CONTENT_POLICY_FLAGGED`; an image URL with a variable is moderated at send instead, and a refused image blocks the recipient with `MODERATION` |
| `archive` | `{ templateId, groupId }` | Archive a template; returns the head |
| `versions` | `{ templateId, groupId, page, limit }` | List versions without bodies |
| `validate` | `{ templateId, groupId, body, version }` | Validate exactly one of an unsaved `body` or a stored `version` with the publish checks, `CONTENT_POLICY_FLAGGED` included; writes nothing |
| `capabilities` | `{ groupId, channel, provider }` | Allowed blocks, actions, limits, accepted `contentFormats`, whether `geocoding` is available, and upload constraints; `provider` (`infobip`/`sinch`) adds provider limits |
| `geocodeAddress` | `{ groupId, address }` | Resolve an address to `{ address, latitude, longitude, partialMatch }` for a `VIEW_LOCATION` suggestion; 400 `LOCATION_NOT_FOUND` when nothing matches, 429 past the group's lookup window, 503 when the server has no geocoding provider |
| `uploadMedia` | `{ groupId, file, fileName }` | Upload a `Blob`/`File` (multipart); returns `{ mediaId, url, ... }` |

```javascript
const body = {
  channel: "rcs",
  content: { blocks: [{ id: "intro", kind: "text", text: "Hi {{first_name}}" }] },
  variables: [{ key: "first_name", type: "text", required: true }],
};

const created = await signalHouse.templates.create({
  groupId: "G0000001",
  name: "Welcome",
  body,
  options: { idempotencyKey: crypto.randomUUID() },
});
const { head } = created.data;

// Check the draft before publishing
const check = await signalHouse.templates.validate({
  templateId: head.templateId,
  groupId: "G0000001",
  version: "draft",
});

await signalHouse.templates.publish({
  templateId: head.templateId,
  groupId: "G0000001",
});
```

---

### RCS agents

`signalHouse.rcs.agents` manages RCS agents under `/rcs/agent`. An agent links one brand and one campaign, of any registration type. The campaign's numbers are its SMS fallback, and the brand and campaign supply the company identity and consent text for the carrier launch. One brand or campaign can serve many agents. An agent is a registration (`RCS_AGENT`, `agentId` = `registrationId`, `RCSA` + 10 characters). Returns 404 while RCS is disabled for the environment and 400 while the group's `rcsEnabled` flag is off. To use a new brand and campaign, create the brand, wait until it is `VERIFIED`, create the campaign, then link them.

| Method | Parameters | Description |
|--------|-----------|-------------|
| `create` | `{ brandId, campaignId, agent, consent, useCase, billingCategory, defaultFallback, excludedCarriers, testers }` | Create a draft in the brand's subgroup; blank `consent` fields fill from the campaign |
| `list` | `{ groupId, subgroupId, status, brandId, campaignId, page, limit }` | List agents; `brandId`/`campaignId` return the agents linked to that record; returns `{ data, total, page, limit }` |
| `get` | `{ agentId }` | One agent with `links.brand.state` (`OK`, `NOT_VERIFIED`, `MISSING`) and `links.campaign.state` (`OK`, `NOT_ACTIVE`, `MISSING`, `NONE`) |
| `update` | `{ agentId, ...fields }` | Edit a `DRAFT` or `REJECTED` agent; `agent` and `consent` merge field by field; `campaignId: null` unlinks |
| `validate` | `{ agentId }` | Returns `{ valid, errors, warnings }`; writes nothing |
| `submit` | `{ agentId }` | Submit for review; 400 `REGISTRATION_INCOMPLETE` with the errors when a requirement is missing |
| `archive` | `{ agentId }` | Archive the agent |
| `resendTesterInvite` | `{ agentId, phoneNumber }` | Resend a tester's expired invitation |
| `removeTester` | `{ agentId, phoneNumber }` | Remove a tester at once, at any point before the agent is archived |
| `uploadAsset` | `{ agentId, kind, file, fileName }` | Host a `logo` (224 × 224 px, 50 KB) or `hero` (1440 × 448 px, 200 KB) PNG/JPEG and set it on the draft |

```javascript
const created = await signalHouse.rcs.agents.create({
  brandId: "B1A2C3D",
  campaignId: "C4E5F6G",
  agent: { name: "Acme Alerts", description: "Order alerts from Acme" },
  useCase: "TRANSACTIONAL",
  options: { idempotencyKey: crypto.randomUUID() },
});
const { agentId } = created.data;

const check = await signalHouse.rcs.agents.validate({ agentId });
if (check.data.valid) await signalHouse.rcs.agents.submit({ agentId });
```

---

### RCS messages

`signalHouse.rcs.messages` sends and reads RCS messages through an agent. A send needs exactly one of `templateId` or `content`. Returns 404 while RCS is disabled for the environment, 403 while the group's `rcsEnabled` flag is off, and 409 while the agent cannot send yet.

| Method | Parameters | Description |
|--------|-----------|-------------|
| `send` | `{ agentId, recipients, templateId, templateVersion, content, contentFormat, trafficType, ttlSeconds, expireTime, fallback, statusCallbackUrl, enableShortlink, isTest, simulate }` | `POST /message/rcs`; send to up to 100 recipients; returns `{ requested, enqueued, failed, bulkId, messages }`, or `{ simulated: true, webhooks }` when a recipient is a simulated delivery error number |
| `validate` | The `send` parameters | `POST /message/rcs/validate`; returns `{ valid, errors, warnings, billingClass, segments, estimatedCostMicros, unsupportedFiles, recipients }`. It runs a send's checks and holds no funds. `valid` is true only with no errors; a blocked recipient adds an error and carries `blockReason`, `reason` and `issues`, as a blocked `send` row does; writes nothing |
| `estimate` | `{ agentId, recipients, recipientCount, templateId, templateVersion, content, contentFormat, trafficType, ttlSeconds, expireTime, fallback }` | `POST /message/estimate` with `channel: "rcs"` added; price a draft in microdollars; exactly one of `recipients` or `recipientCount` |
| `capabilities` | `{ agentId, phoneNumbers }` | `POST /rcs/capabilities`; `ENABLED`, `UNREACHABLE` or `UNKNOWN` per number |
| `get` | `{ messageId }` | `GET /message/:messageId`; the same route as `messages.getMessage` |
| `list` | `{ groupId, from, to, agentId, status, page, limit, templateId, templateVersion, bulkId, fallbackReason, billingClass, deliveredChannel, isTest }` | `GET /message` with `messageType=RCS`; `groupId`, `from` and `to` are required; `agentId` is sent as `registrationId`, `from` as `startDate` and `to` as `endDate` |

`recipients` is an array of `{ phoneNumber, variables, clientMessageId, metadata }`. `fallback` is `{ mode, channel, from, content: { text, mediaUrls }, validitySeconds }`, where `mode` is `auto`, `rcs_only` or `sms_only` and `channel` is `auto`, `sms` or `mms`. Without `content`, the template's fallback, else a generated one, is used. `simulate` is `not_capable`, `ttl_expired`, `delivered` or `read`, for approved testers only.

```javascript
const sent = await signalHouse.rcs.messages.send({
  agentId: "RCSA7K2M1QZ8RP",
  recipients: [{ phoneNumber: "+15125550199", variables: { name: "Ada" } }],
  templateId: "T1A2B3C",
  fallback: { mode: "auto", from: "15125550100" },
  options: { idempotencyKey: crypto.randomUUID() },
});

const logs = await signalHouse.rcs.messages.list({ groupId: "G1234567", from: "2026-11-01", to: "2026-11-02", agentId: "RCSA7K2M1QZ8RP", bulkId: sent.data.bulkId });

// The fallback leg of an RCS message is an SMS or MMS message.
const parent = await signalHouse.rcs.messages.get({ messageId: sent.data.messages[0].messageId });
const leg = await signalHouse.messages.getMessage({ id: parent.data.fallbackMessageId });
```

---

### Notifications

| Method | Parameters | Description |
|--------|-----------|-------------|
| `getNotifications` | `{ id, groupId, page, limit, status, eventTypes }` | Get notifications with filters |
| `updateNotificationStatus` | `{ ids, status }` | Mark notifications as READ or UNREAD |
| `deleteNotification` | `{ id }` | Delete a notification |

```javascript
// Get notifications
const notifications = await signalHouse.notifications.getNotifications({
  groupId: "G0000001",
  status: "UNREAD",
  page: 1,
  limit: 25,
});

// Mark notifications as read
await signalHouse.notifications.updateNotificationStatus({
  ids: ["notif_abc123", "notif_def456"],
  status: "READ",
});

// Delete a notification
await signalHouse.notifications.deleteNotification({
  id: "notif_abc123",
});
```

---

### Numbers

| Method | Parameters | Description |
|--------|-----------|-------------|
| `getPhoneNumbers` | `{ phoneNumber, campaignId, brandId, subgroupId, groupId, currentTollFreeCarrier, released, search, page, limit, status, sortBy, sortOrder, includeTotal }` | List your phone numbers with filters. With `groupId`, `page` and `limit`, `includeTotal: true` returns `{ data, total, page, limit, totalPages }` instead of the array. With `subgroupId` or `groupId`, `currentTollFreeCarrier: true` returns only toll-free numbers that a new toll-free campaign in that group can use. With `subgroupId` or `groupId`, `released: true` returns only its released numbers instead of its active ones. With `groupId`, `status` keeps one status (`RELEASED` needs `released: true`), `sortBy` takes `phoneNumber`, `createdAt`, `status` or `campaignId`, and `sortOrder` takes `asc` or `desc` (default). `search` takes a string or an array; each value is sent as its own `search` key and every value must match. Free text matches `phoneNumber` and `friendlyName`; `field:term` searches one of them. A term that reads as a phone number (digits, spaces, `+ ( ) . -`) matches the number's digits, so `"(512) 555"` finds `15125550100`. Each term is 3 to 100 characters, at most 5 terms. |
| `getAvailablePhoneNumbers` | `{ smsEnabled, mmsEnabled, voiceEnabled, country, state, npa, nxx, phoneNumber, limit, page }` | Search available numbers for purchase |
| `purchasePhoneNumber` | `{ phoneNumbers, subgroupId }` | Purchase one or more phone numbers |
| `updatePhoneNumber` | `{ phoneNumber, updateData }` | Update phone number details (e.g., friendly name) |
| `assignPhoneNumberToCampaign` | `{ campaignId, phoneNumbers }` | Assign numbers to a campaign |
| `unassignPhoneNumbersFromCampaigns` | `{ phoneNumbers }` | Unassign numbers from their campaigns |
| `deletePhoneNumbers` | `{ phoneNumbers }` | Release phone numbers |
| `transferPhoneNumbers` | `{ phoneNumbers, newSubgroupId }` | Transfer unassigned numbers between subgroups |
| `searchNpaNxx` | `{ country, state, city, npa, nxx }` | Search NPA/NXX area code lookup data |
| `lookupLocations` | `{ entries }` | Batch lookup city/state for NPA/NXX pairs |

```javascript
// Search available numbers
const available = await signalHouse.numbers.getAvailablePhoneNumbers({
  state: "CA",
  smsEnabled: true,
  mmsEnabled: true,
  limit: 10,
});

// Purchase numbers
const purchase = await signalHouse.numbers.purchasePhoneNumber({
  phoneNumbers: ["11234567890", "11234567891"],
  subgroupId: "SG0000001",
});

// List your numbers
const myNumbers = await signalHouse.numbers.getPhoneNumbers({
  groupId: "G0000001",
  page: 1,
  limit: 20,
});

// Assign numbers to a campaign
await signalHouse.numbers.assignPhoneNumberToCampaign({
  campaignId: "cmp_def456",
  phoneNumbers: ["11234567890"],
});

// Transfer numbers to another subgroup
await signalHouse.numbers.transferPhoneNumbers({
  phoneNumbers: ["11234567890"],
  newSubgroupId: "SG0000002",
});

// Release numbers
await signalHouse.numbers.deletePhoneNumbers({
  phoneNumbers: ["11234567890"],
});

// Search NPA/NXX data
const npaNxx = await signalHouse.numbers.searchNpaNxx({
  state: "CA",
  city: "Los Angeles",
});

// Batch lookup locations
const locations = await signalHouse.numbers.lookupLocations({
  entries: [
    { npa: "213", nxx: "555" },
    { npa: "310", nxx: "555" },
  ],
});
```

---

### Shortlinks

| Method | Parameters | Description |
|--------|-----------|-------------|
| `getShortlink` | `{ shortlinkId, messageId, phoneNumber, campaignId, brandId, subgroupId, groupId, page, limit }` | Get shortlink details and click data |
| `getShortlinkRedirect` | `{ shortlinkId }` | Get the redirect URL for a shortlink |

```javascript
// Get shortlink details
const shortlink = await signalHouse.shortlinks.getShortlink({
  shortlinkId: "sl_abc123",
});

// Get shortlink redirect URL
const redirect = await signalHouse.shortlinks.getShortlinkRedirect({
  shortlinkId: "sl_abc123",
});
```

---

### Compliance

Compliance cases under `/compliance`. Signal House opens a case when a carrier suspends one of your campaigns, brands, numbers or RCS agents, when a carrier escalates a message as a ticket, or when Signal House needs something from you. You read your cases, answer their requirements and upload files; only Signal House opens, works and closes a case. Subscribe to the `COMPLIANCE_CASE_UPDATED` webhook to hear when one changes.

| Method | Parameters | Description |
|--------|-----------|-------------|
| `getCases` | `{ groupId, status, stage, objectType, objectId, subgroupId, suspended, from, to, sort, page, limit }` | `GET /compliance/cases`; your visible cases, newest first. Returns `{ data, total, page, limit, totalPages, counts: { open, waitingOnYou } }`. `stage=customer` lists your open items. Staff roles may also pass `q` (an id or part of the account name), `brandId`, `campaignId`, `number` (digits), `open`, `assignee` (a user id, or `none` for unowned) and `reviewDue`, and get `counts: { open, unowned, byStage, overdue, oldestLiftRequestedAt }`; other roles' values are ignored |
| `getCase` | `{ caseId }` | `GET /compliance/cases/:caseId`; the case with its `stage`, `blocks` (who stopped the traffic), `tickets` and `requirements` |
| `answerRequirement` | `{ caseId, requirementId, answer, fileIds }` | `PUT /compliance/cases/:caseId/requirements/:requirementId`; a note, files from `uploadFile`, or both. A `RECORDS` requirement needs a file or a note |
| `uploadFile` | `{ caseId, requirementId, file, fileName }` | `POST /compliance/files` (multipart); CSV, XLSX, PDF, PNG, JPG or TXT up to 10 MB. A CSV/TXT Blob needs `fileName` ending in `.csv`/`.txt`; a named File keeps its name unless overridden. Returns `{ fileId, fileName, mimeType, size }` |
| `getFile` | `{ fileId }` | `GET /compliance/files/:fileId`; the file bytes as an `ArrayBuffer` |
| `getMeasures` | `{ groupId, scope, id, days, children, childrenSortBy, childrenSortOrder, includeCallingTables }` | `GET /compliance/measures`; one entity's measures against Signal House's lines for `today`, `7`, `30` or `90` days: `messaging` and `voice` counts and judged measures, the 7-day `health`, the `standing` (`good`, `over`, `suspended` or `idle`) and, for your group, `openItems`. `scope` is `group` (default), `subgroup`, `brand`, `campaign` or `number`; `children` adds a breakdown by `subgroup`, `brand`, `campaign` or `number`. `childrenSortBy` sorts it by `name`, `standing`, `outbound`, `spamReportedNumbers`, `optOutRate`, `carrierFilteringRate`, `flaggedRate` or `optOutSends`, in `childrenSortOrder` (`asc`, or `desc` by default). `includeCallingTables: true` adds `calling: { numbers, subgroups, truncated }`, the numbers that placed calls, riskiest first, and the same calls per subgroup |
| `getMeasureSeries` | `{ groupId, scope, id, days }` | `GET /compliance/measures/series`; daily message counts for the entity and your group over `14`, `30` or `90` days, the lines, and the entity's suspensions in the range |
| `getStatuses` | `{ groupId, level, ids, days }` | `GET /compliance/statuses`; the standing of up to 100 subgroups, brands, campaigns or numbers in one request, keyed by id. Numbers also return `calls: { places, blocked, labels }` |
| `getFlaggedMessages` | `{ groupId, days, category, page, limit }` | `GET /compliance/flagged`; the messages the content check stopped before sending, newest first, with the count per reason. The recipient shows only its last 4 digits |

Staff keys with `enableAdmin: true` also get `compliance.admin`: `logAlert`, `liftBlock`, `getAlerts`, `getAlert`, `triageAlert`, `openCase`, `updateCase`, `sendRequirements`, `requestLift`, `closeCase`, `remindCase`, `addCaseNote`, `getStrikes`, `getAccounts`, `getOverview`, `getOverviewSeries`, `getAlertStats`, `getIntakeHealth`, `getIntakeProblems`, `getIntakeProblem`, `matchIntakeProblem`, `attachIntakeProblem` and `dismissIntakeProblem`. `getAccounts` lists every active customer account with its risk, open alert counts, messages over 7, 30 or 90 days, and next step, sorted by `next`, `account`, `risk`, `alerts`, `suspended`, `notices` or `messages`, or by a stored measure: `tier`, `optOutRate`, `carrierFilteringRate`, `flaggedRate`, `optOutSends`, `under6Rate` or `answerRate`. `include: "measures"` adds each row's `standing`, `measures` and `calls`, and `tiers` keeps the accounts in those tiers. Its `search` takes one value or an array, and every value must match: free text matches the Group ID, group name or company name, and `groupId:`, `groupName:` or `groupCompanyName:` before the text searches that field only, for example `search: ["apex", "groupCompanyName:dental"]`. Each term is 3 to 100 characters. `getAlerts` takes `liftedFrom` to list the blocks lifted since a time. They are for `signalhouse_admin` and `signalhouse_user` only.
Only `signalhouse_admin` may log or lift a block, including a reading that would create an automatic hold. Staff cannot submit the system-only `NUMBER_RELEASED` close reason.

A successful number release closes its alerts immediately. Eligible cases return `closeReason: "NUMBER_RELEASED"`; shared cases stay open for other alerts, unanswered requirements or review. Released blocks include `numberReleasedAt` without inventing `liftedAt`. Historical strikes remain; strike periods include `endedAt` for a lift or release.

```javascript
const { data } = await signalHouse.compliance.getCases({ stage: "customer" });
for (const c of data.data) {
  const upload = await signalHouse.compliance.uploadFile({ caseId: c.caseId, requirementId: c.requirements[0].requirementId, file });
  await signalHouse.compliance.answerRequirement({
    caseId: c.caseId,
    requirementId: c.requirements[0].requirementId,
    fileIds: [upload.data.fileId],
  });
}
```

---

### Verify

Carrier phone-number checks under `/verify`. Every check the carrier answers is billed to the group's wallet (`cost`, in microdollars); 402 on insufficient funds. A check the carrier cannot run for the number returns 422 and is not charged. Phone numbers are in international format (e.g. `"+12025550123"`).

| Method | Parameters | Description |
|--------|-----------|-------------|
| `checkSimSwap` | `{ phoneNumber, maxAge, includeSwapDate }` | `POST /verify/sim-swap`; whether the number's SIM changed within `maxAge` hours (1-2400); `includeSwapDate` adds `latestSimChange` (no extra charge). Returns `{ checkId, phoneNumber, swapped, maxAge, latestSimChange?, cost }` |
| `startNumberVerification` | `{ phoneNumber, devicePhoneNumber, redirectUrl }` | `POST /verify/number`; returns `{ checkId, phoneNumber, status: "PENDING", authorizationUrl, expiresAt }`. The end user's phone must open `authorizationUrl` on mobile data (Wi-Fi off) within 10 minutes; `redirectUrl` (https) then receives `?checkId=…` |
| `getNumberVerification` | `{ checkId }` | `GET /verify/number/:checkId`; returns `{ checkId, phoneNumber, status, devicePhoneNumberVerified, failureReason, createdAt, expiresAt, completedAt, cost }`. `status` is `PENDING`, `VERIFIED`, `NOT_VERIFIED`, `FAILED` or `EXPIRED`; `failureReason` is `NOT_COMPLETED`, `NOT_APPLICABLE`, `PROVIDER_ERROR` or `null`. Only `VERIFIED` and `NOT_VERIFIED` are billed |

```javascript
// SIM Swap: did this number's SIM change in the last 72 hours?
const simSwap = await signalHouse.verify.checkSimSwap({
  phoneNumber: "+12025550123",
  maxAge: 72,
});
if (simSwap.success && simSwap.data.swapped) {
  // step up authentication
}

// Number Verify: send the end user's phone to authorizationUrl (on mobile data), then read the result
const started = await signalHouse.verify.startNumberVerification({
  phoneNumber: "+12025550123",
  redirectUrl: "https://example.com/verified",
});
const { checkId, authorizationUrl } = started.data;

const result = await signalHouse.verify.getNumberVerification({ checkId });
console.log(result.data.status); // "VERIFIED" | "NOT_VERIFIED" | ...
```

---

### Subgroups

| Method | Parameters | Description |
|--------|-----------|-------------|
| `getSubgroups` | `{ id, groupId, search, page, limit, sortBy, sortOrder, includeTotal }` | List subgroups with filters. With `groupId`, `sortBy` takes `subgroupId`, `subgroupName`, `createdAt` or `status`, and `sortOrder` takes `asc` or `desc` (default). With `groupId`, `page` and `limit`, `includeTotal: true` returns `{ data, total, page, limit, totalPages }` instead of the array. `search` takes a string or an array; each value is sent as its own `search` key and every value must match. Free text matches `subgroupId`, `subgroupName` and `subgroupCompanyName`; `field:term` searches one of them. Each term is 3 to 100 characters, at most 5 terms. |
| `createSubgroup` | `{ subgroupData }` | Create a new subgroup |
| `updateSubgroup` | `{ id, updateData }` | Update subgroup details |
| `deleteSubgroup` | `{ id }` | Delete (deactivate) a subgroup |

```javascript
// List subgroups
const subgroups = await signalHouse.subgroups.getSubgroups({
  groupId: "G0000001",
  page: 1,
  limit: 25,
});

// Create a subgroup. carrierIdFamily/carrierIdRegion are deprecated: accepted
// and stored, with no effect on billing.
const newSubgroup = await signalHouse.subgroups.createSubgroup({
  subgroupData: {
    groupId: "G0000001",
    subgroupName: "Marketing Team",
  },
});

// Update a subgroup
await signalHouse.subgroups.updateSubgroup({
  id: "SG0000001",
  updateData: {
    subgroupName: "Updated Marketing Team",
  },
});

// Delete a subgroup
await signalHouse.subgroups.deleteSubgroup({
  id: "SG0000001",
});
```

---

### Subscriptions

| Method | Parameters | Description |
|--------|-----------|-------------|
| `getSubscriptions` | `{ groupId, onlyActive }` | Get subscription history for a group |
| `subscribe` | `{ groupId, templateId }` | Subscribe a group to a plan |
| `unsubscribe` | `{ groupId }` | Unsubscribe a group from their current plan |

```javascript
// Get subscriptions
const subscriptions = await signalHouse.subscriptions.getSubscriptions({
  groupId: "G0000001",
  onlyActive: true,
});

// Subscribe to a plan
await signalHouse.subscriptions.subscribe({
  groupId: "G0000001",
  templateId: "tmpl_abc123",
});

// Unsubscribe
await signalHouse.subscriptions.unsubscribe({
  groupId: "G0000001",
});
```

---

### Users

| Method | Parameters | Description |
|--------|-----------|-------------|
| `getUsers` | `{ id, groupId, userType, page, limit, search, sortBy, sortOrder, groupIds, subgroupIds, status }` | List users with filters (`groupIds`, `subgroupIds`, `status` are Signal House staff only) |
| `createUser` | `{ data }` | Create a new user |
| `createServiceUser` | `{ data }` | Create a service user (API key) |
| `updateUser` | `{ id, data }` | Update user information |
| `deleteUser` | `{ id }` | Delete (deactivate) a user |
| `getNotificationPreferences` | `{ id }` | Get user notification preferences |
| `updateNotificationPreferences` | `{ id, notificationPreferences }` | Update notification preferences |

```javascript
// List users
const users = await signalHouse.users.getUsers({
  groupId: "G0000001",
  userType: "standard",
});

// Create a user
const newUser = await signalHouse.users.createUser({
  data: {
    email: "newuser@example.com",
    firstName: "Jane",
    lastName: "Doe",
    role: "user",
  },
});

// Create a service user (API key)
const serviceUser = await signalHouse.users.createServiceUser({
  data: {
    groupId: "G0000001",
    name: "My API Integration",
    role: "api",
  },
});

// Create an API key that only works from your servers in the US.
// Requests from anywhere else get a 403 naming the caller's IP and country.
const lockedKey = await signalHouse.users.createServiceUser({
  data: {
    groupId: "G0000001",
    name: "Production backend",
    role: "api",
    allowedIps: ["203.0.113.0/24", "2001:db8::/32"],
    allowedCountries: ["US"],
  },
});

// Limit where a key can send. A send to any other country is rejected with a 403
// (details.code "DESTINATION_COUNTRY_NOT_ALLOWED") and nothing goes out.
const domesticKey = await signalHouse.users.createServiceUser({
  data: {
    groupId: "G0000001",
    name: "US and Canada only",
    role: "api",
    allowedDestinationCountries: ["US", "CA"],
  },
});

// Change or remove a key's restrictions ([] removes one). Needs a portal login
// with the admin or developer role: an API key cannot change its own restrictions.
await signalHouse.users.updateUser({
  id: "507f1f77bcf86cd799439022",
  data: { allowedIps: [], allowedCountries: ["US", "CA"], allowedDestinationCountries: ["US"] },
});

// Update a user
await signalHouse.users.updateUser({
  id: "507f1f77bcf86cd799439011",
  data: {
    firstName: "Updated Name",
  },
});

// Get notification preferences
const prefs = await signalHouse.users.getNotificationPreferences({
  id: "507f1f77bcf86cd799439011",
});

// Update notification preferences
await signalHouse.users.updateNotificationPreferences({
  id: "507f1f77bcf86cd799439011",
  notificationPreferences: {
    emailEnabled: true,
    smsEnabled: false,
  },
});
```

---

### Webhooks

| Method | Parameters | Description |
|--------|-----------|-------------|
| `getWebhooks` | `{ id, groupId, endpointType, phoneNumber, agentId, page, limit }` | List webhooks with filters |
| `createWebhook` | `{ webhookData }` | Create a new webhook |
| `updateWebhook` | `{ id, updateData }` | Update webhook configuration, including auth type and credentials |
| `rotateWebhookSecret` | `{ id, graceSeconds }` | Rotate the signing secret (returns the new one once) |
| `deleteWebhook` | `{ id }` | Delete a webhook |

```javascript
// List webhooks
const webhooks = await signalHouse.webhooks.getWebhooks({
  groupId: "G0000001",
  page: 1,
  limit: 25,
});

// Create a webhook
const newWebhook = await signalHouse.webhooks.createWebhook({
  webhookData: {
    url: "https://example.com/webhook",
    endpointType: "DELIVERY_STATUS",
    phoneNumber: "11234567890",
  },
});

// Update a webhook
await signalHouse.webhooks.updateWebhook({
  id: "wh_abc123",
  updateData: {
    url: "https://example.com/new-webhook-url",
  },
});

// Delete a webhook
await signalHouse.webhooks.deleteWebhook({
  id: "wh_abc123",
});

// Rotate the signing secret. The old secret keeps working for 24h so you can switch without
// dropping deliveries. Store the new secret now: it is only returned this once.
const rotated = await signalHouse.webhooks.rotateWebhookSecret({ id: "wh_abc123", graceSeconds: 86400 });
const newSecret = rotated.data.signingSecret;
```

#### Verifying deliveries (Node.js)

Every delivery is signed. Verify it on your server with the Node-only helper. It is a separate import
because it uses `node:crypto`, which the browser build of the SDK can't load.

```javascript
import express from "express";
import { verifyWebhookSignature } from "@signalhouse-sms/sdk/webhooks";

const app = express();
// Keep the raw body: the signature covers the exact bytes Signal House sent
app.post("/signalhouse", express.raw({ type: "application/json" }), (req, res) => {
  const { valid, reason } = verifyWebhookSignature({
    rawBody: req.body, // Buffer
    headers: req.headers,
    secret: process.env.SIGNALHOUSE_WEBHOOK_SECRET,
    // While rotating, accept both: secrets: [process.env.NEW_SECRET, process.env.OLD_SECRET]
  });
  if (!valid) return res.status(401).send(reason);
  const event = JSON.parse(req.body.toString("utf8"));
  // ...handle event
  res.sendStatus(200);
});
```

---

## Multipart Requests

The following methods use a multipart client that handles `FormData` construction automatically:

- `messages.sendMMS(...)` -- Media message with file uploads or media URLs
- `messages.sendGroupMessage(...)` -- Group MMS with file uploads or media URLs
- `landings.createLanding(...)` -- Landing page with image uploads
- `landings.updateLanding(...)` -- Landing page update with image uploads
- `templates.uploadMedia(...)` -- Template media upload

You do not need to construct `FormData` manually. Pass parameters as a normal object and the SDK builds the form data internally.

For multipart requests, the SDK omits the `Content-Type: application/json` header and lets the HTTP client set the appropriate `multipart/form-data` boundary.

---

## Query String Helpers

The SDK automatically constructs query strings from method parameters. Any parameter with an `undefined` value is excluded from the query string, so you only need to pass the filters you care about:

```javascript
// Only sends ?status=FAILED&page=1&limit=50
// groupId and direction are excluded because they are undefined
const messages = await signalHouse.messages.getMessages({
  status: "FAILED",
  groupId: undefined,
  direction: undefined,
  page: 1,
  limit: 50,
});
```

This means you can safely spread objects or pass optional parameters without worrying about `undefined` values appearing in the URL.

---

## Validation

The SDK validates required parameters client-side before making any HTTP request. If a required parameter is missing, `null`, or an empty string, the SDK throws a `SignalHouseValidationError` immediately -- no network request is made.

```javascript
try {
  // This throws SignalHouseValidationError because messageBody is missing
  await signalHouse.messages.sendSMS({
    senderPhoneNumber: "11234567890",
    recipientPhoneNumbers: ["10987654321"],
    messageBody: "", // empty string triggers validation
  });
} catch (error) {
  if (error.name === "SignalHouseValidationError") {
    console.error("Validation failed:", error.message);
    // "Missing required parameter: messageBody"
    console.error("Status:", error.status);
    // 400
  }
}
```

Validation errors have:
- `name`: `"SignalHouseValidationError"`
- `message`: `"Missing required parameter: <fieldName>"`
- `status`: `400`

This is distinct from API errors, which are returned as response objects (not thrown).

---

## Error Handling

The SDK uses a standardized response format for all API calls. Errors are **not thrown** -- they are returned as response objects with `success: false`.

### Success Response

```javascript
{
  success: true,
  data: { /* API response data */ },
  status: 200
}
```

### Error Response

```javascript
{
  success: false,
  error: "Error message or error object from the API",
  status: 400, // HTTP status code
  details: { /* present only when the API error body has a details field */ }
}
```

Non-2xx responses carry `details` when the API returns one. Connector tokens get `429` with `details.code` `CONNECTOR_CAP_EXCEEDED` (and `details.cap`, `details.limit`, `details.retryAfterSeconds`) or `503` with `details.code` `CONNECTOR_CAP_UNAVAILABLE` (and `details.retryAfterSeconds`). Wait `details.retryAfterSeconds` before retrying.

### Recommended Pattern

```javascript
async function safeSendSMS(sender, recipient, body) {
  try {
    // Validation errors are thrown
    const response = await signalHouse.messages.sendSMS({
      senderPhoneNumber: sender,
      recipientPhoneNumbers: [recipient],
      messageBody: body,
    });

    // API errors are returned, not thrown
    if (!response.success) {
      console.error(`API error (${response.status}):`, response.error);
      return null;
    }

    return response.data;
  } catch (error) {
    // Only SignalHouseValidationError is thrown
    if (error.name === "SignalHouseValidationError") {
      console.error("Invalid parameters:", error.message);
    } else {
      console.error("Unexpected error:", error);
    }
    return null;
  }
}
```

### Error Types Summary

| Source | Behavior | How to Handle |
|--------|----------|---------------|
| Missing required param | Throws `SignalHouseValidationError` | `try/catch` |
| HTTP 4xx/5xx from API | Returns `{ success: false, error, status }` | Check `response.success` |
| Network failure | Returns `{ success: false, error, status: null }` | Check `response.success` |

---

## Complete Integration Example

A real-world Express.js server that uses the SDK to manage a messaging workflow:

```javascript
import express from "express";
import { SignalHouseSDK } from "@signalhouse-sms/sdk";

const app = express();
app.use(express.json());

// Initialize the SDK once
const signalHouse = new SignalHouseSDK({
  apiKey: process.env.SIGNALHOUSE_API_KEY,
  baseUrl: "https://v2.signalhouse.io",
});

// Send an SMS notification
app.post("/api/notify", async (req, res) => {
  const { recipientNumber, message, senderNumber } = req.body;

  try {
    const response = await signalHouse.messages.sendSMS({
      senderPhoneNumber: senderNumber,
      recipientPhoneNumbers: [recipientNumber],
      messageBody: message,
      statusCallbackUrl: `${process.env.BASE_URL}/api/delivery-status`,
    });

    if (!response.success) {
      return res.status(response.status || 500).json({
        error: response.error,
      });
    }

    return res.json({
      messageId: response.data.messageId,
      status: response.data.status,
    });
  } catch (error) {
    if (error.name === "SignalHouseValidationError") {
      return res.status(400).json({ error: error.message });
    }
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Receive delivery status callbacks
app.post("/api/delivery-status", (req, res) => {
  const { messageId, status } = req.body;
  console.log(`Message ${messageId} status: ${status}`);
  res.status(200).json({ received: true });
});

// List phone numbers with per-request token override
app.get("/api/numbers", async (req, res) => {
  const userToken = req.headers.authorization?.replace("Bearer ", "");

  const response = await signalHouse.numbers.getPhoneNumbers({
    page: parseInt(req.query.page) || 1,
    limit: parseInt(req.query.limit) || 20,
    options: { token: userToken },
  });

  if (!response.success) {
    return res.status(response.status || 500).json({
      error: response.error,
    });
  }

  return res.json(response.data);
});

// Get message analytics
app.get("/api/analytics", async (req, res) => {
  const { startDate, endDate, campaignId } = req.query;

  const response = await signalHouse.messages.getAnalytics({
    startDate,
    endDate,
    campaignId,
  });

  if (!response.success) {
    return res.status(response.status || 500).json({
      error: response.error,
    });
  }

  return res.json(response.data);
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});
```
