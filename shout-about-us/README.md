# Vendor Assessment: Shout About Us

**Date:** 8 December 2026
**Prepared by:** Zviad Gvilava
**Purpose:** Decide if Shout About Us can be the review data provider for the client's review management SaaS.

## Verdict

**Strong product, but not ready to sign yet.** Features match what the client needs: 80+ review sites including Google, Facebook and Uber Eats, plus replies, AI drafts and review requests. We found **6 blockers** in security and API reliability. Issues 1–4 must be fixed or covered in the contract before we connect real client data.

## What we tested

| Area | How | Result |
|---|---|---|
| API vs documentation | Called 37 read endpoints and 6 write endpoints in the vendor sandbox and compared real answers with the docs | Only 13 of 37 matched the documented format |
| Security | Checked encryption, response headers, browser access rules, webhooks, data separation between clients | Good basics, 3 serious gaps |
| Login and API keys | Reviewed API key and OAuth sign-in rules, and tested them live | Main key lasts a year or more and is too powerful |
| Docs for AI agents | Checked AI-ready index files (llms.txt), Markdown pages, the vendor's MCP server, the OpenAPI spec | Very good, best part of the vendor |
| Demo app | Built a small review inbox on the sandbox: list reviews, AI draft, approve and post, plus a read-only assistant using the vendor's MCP server ([demo-app](demo-app/README.md)) | Works end to end; 5 more findings, [see below](#findings-from-the-demo-app) |

## Blockers

| # | Issue | Risk | Evidence | What we need from the vendor |
|---|---|---|---|---|
| 1 | **Main API key lives too long, is too powerful and can be read back** | High | The main key (Personal access token) lasts 1 year according to the endpoint reference, but the sign-in guide says it "does not expire": the vendor's docs contradict each other. A partner Owner or Admin key reaches every client on the platform and has no read-only option. The full key can be read back at any time with `GET /app/personal-access-token`, so a 24-hour sign-in token is enough to fetch the 1-year key. The key keeps working after the account is locked. In production `GET /verify-token` returns the key in its response, so it can end up in logs. Source: vendor docs (these endpoints are not in the sandbox). | Short key life (e.g. 90 days), read-only keys, key shown only once, lock = keys stop working, one clear expiry rule in the docs |
| 2 | **The website review widget needs a secret key on a public web page** | High | The docs say a key is required for the widget, and **any** key can read **any** company's widget. The API allows calls from any website, so a key placed on a client's site can be copied and used against the whole API (see issue 1). | A public widget link with no key, or a separate widget-only key |
| 3 | **Webhooks (review alerts) are not secure enough** | High | The sandbox accepted an unencrypted `http://` address, so review and customer data can travel unencrypted. The signature has no timestamp, so an old message can be replayed. The signing secret is "shown only once" but can be viewed again at any time. | HTTPS only, timestamped signatures, secret not viewable after creation |
| 4 | **Responses don't match the documentation** | High | Only 13 of 37 read endpoints matched the docs. We saw 4 different error formats (the docs promise one) and 3 different list formats. Many fields return empty (null) where the docs promise text or numbers, which crashes strict apps. Broken JSON input is silently ignored and returns success (200). Without an `Accept` header the dev server returns a login web page instead of an error. Requests without a `User-Agent` header are blocked by the vendor's firewall, and the docs don't mention it. | One error format, one list format, accurate OpenAPI spec, reject invalid input |
| 5 | **Risky actions are too easy to trigger** | Medium | Deleting a reply is a simple link (`GET /response/delete`) and worked in our test: link previews, crawlers or logs can trigger or expose it. Updating a site connection without its URL silently stops review collection. DoorDash replies of 250 characters were accepted although the docs say the max is 230, and the live reply rules for the same reviews say 280. Some reviews say "can reply: yes" and "can reply: no" at the same time. | Delete via `DELETE` only, partial updates must not wipe data, one source of truth for reply rules |
| 6 | **Vendor stores clients' review-site passwords and seems to scrape some sites** | Medium | Some sites (e.g. Yelp) connect with a saved username and password, applied to many locations at once. The docs only need a page URL to read reviews. This means a security and legal risk for our client if a site blocks access or a password leaks. | List of sites using official APIs vs scraping, how passwords are protected, who is liable |

## Where API keys come from

All paths are under `https://<region>-api.shoutaboutus.com/api/v3`, except the two `/oauth` paths, which are at the server root.

| Endpoint | What it gives | Key life | Who can call it |
|---|---|---|---|
| `POST /app/personal-access-token` (also the dashboard's API Keys page) | Creates the main API key. Calling it again replaces the old key | 1 year (guide says "never expires") | Partner users, and client users with single sign-on |
| `GET /app/personal-access-token` | Returns the existing main key in full, at any time | — | Same as above |
| `GET /oauth/authorize` + `POST /oauth/token` | Sign-in key for a person using our app | 24 hours, renewable for 30 days | Our app, with its client ID and secret |
| `POST /partner/account-owner/token` | Key acting as one client's owner, for that client only | 7 days | Partner key |
| `POST /users/impersonate` | Key acting as any user ranked below the caller | Not stated | Partner or client key |
| `GET /sso/revoking-token` | Cancels the key sent with the request (not its 30-day renewal key) | — | Any key |
| `GET /verify-token` | Checks a key; in production it returns the key itself | — | Any key |
| `POST /sandbox/v1/keys` (sandbox only) | Anonymous test key for sample data, no sign-up | Not stated | Anyone |

The key used in our tests came from the last row: an anonymous sandbox key for the sample company "Forkline", with no access to real data.

## What works well

- **Encryption:** modern TLS 1.3 only; old versions are refused.
- **Data separation:** requests for locations and reviews outside our own account were refused (widget is the exception, see issue 2).
- **Reply rules:** the API blocks links in replies and a second reply on one-reply sites (DoorDash), with clear error messages.
- **OAuth sign-in:** uses a standard secure flow with short-lived tokens (24 hours) and refresh tokens (30 days).
- **Per-client keys exist:** `POST /partner/account-owner/token` gives a 7-day key limited to one client. Our platform should use these for client work and keep the main key on our servers only.
- **AI-agent friendly docs:** AI-ready index files (llms.txt), a Markdown copy of every page, an MCP server for AI coding tools, and ready-made rules for agents. AI agents can build against this API with little help. One caution: the MCP server also includes a tool that sends real API requests, so it can change data. Switch it off for read-only use.

## Gaps in what we could test

- The sandbox covers only **51 of about 300** documented endpoints. Plans, billing, users and SSO need a real (paid) account.
- We did not test production, rate limits under load, or real posting to Google and Facebook.

## Findings from the demo app

We built a small review inbox on the sandbox to see what integrating with the API is like in practice. Full details: [demo-app/README.md](demo-app/README.md). The vendor-side findings:

| Finding | Evidence | Impact | What we need from the vendor |
|---|---|---|---|
| **AI drafts are refused for stars-only reviews** | Of 25 reviews, all 13 with no written text were refused ("no text, so no AI draft can be written"); all 12 with text got a draft. Same result on every site. | About half of reviews can't get an AI draft. The "AI available" flag is set per site, so it says "on" for these reviews too, and you only learn after asking. | A per-review flag, or a short generic reply for stars-only reviews |
| **Three different DoorDash reply limits** | Docs say 230 characters, live reply rules say 280, and 250 was accepted (see issue 5). | A reply that passes our checks may be rejected after the user approved it. | One correct limit, in the docs and in the API |
| **The MCP server can change live data** | Besides its read-only tools, it includes a tool that sends any API request. | An AI agent connected with a real key could post or delete replies. | A read-only mode, or a separate tool set |
| **Posting is not instant** | A posted reply shows as pending and goes live about 8 seconds later. | Apps must check back and show progress, or users click twice. | Document the delay, and offer a webhook for "reply is live" |
| **Sandbox data resets with every new test key** | Each new anonymous key gets a fresh copy of the sample data. | Test replies disappear when a test app restarts. | Document it; offer a fixed test key |

## Recommended next steps

1. Send blockers 1–4 to the vendor and ask for a fix date. Make them part of the contract.
2. Ask for a development (non-sandbox) account to test the remaining 250 endpoints.
3. Plan our integration to defend against issues 4 and 5 (tolerant data parsing, our own safety checks) in case the vendor fixes them late. The demo app already does this.
4. Ask the vendor to fix the DoorDash limit and say how stars-only reviews should get AI replies.
