# Contact data providers: APIs and price per contact

Checked 2026-12-17. All prices are USD.

**Price per contact** means what it costs to reveal one person's contact details. Where the vendor
publishes plans, it is the plan price divided by its credits, assuming every credit is used. Seat
minimums, unused credits and taxes make the real figure higher.

Each cost is marked:

- **Official**: from the vendor's own pricing or documentation page.
- **Derived**: calculated here from official figures.
- **Third-party**: from blogs or procurement estimates, not confirmed by the vendor.

## Summary

| Provider | API | Pricing Link | Cost |
| --- | --- | --- | --- |
| RocketReach (**in use**) | `GET /account`<br>`POST /person/search`<br>`POST /searchCompany`<br>`GET /person/lookup`<br>`GET /person/checkStatus`<br>Base: `https://api.rocketreach.co/api/v2` | https://rocketreach.co/pricing | **About $0.09-0.33** per contact on annual plans, **$0.21-0.69** on monthly plans (third-party; the pricing page refused our request). A lookup uses export credits (official). |
| Apollo.io (**in code, disabled**) | `POST /mixed_people/search`<br>`POST /people/match`<br>Base: `https://api.apollo.io/api/v1` | https://docs.apollo.io/docs/api-pricing | Email: **1 credit**. Mobile: **8 more credits**. People search: **0 credits** (official). A credit is **about $0.02-0.17**, so email is $0.02-0.17 and email plus mobile $0.18-1.53 (third-party). |
| ZoomInfo | Search Contacts, Search Companies, Enrich Contacts (up to 25 per call)<br>Docs: https://docs.gtm.ai/ (exact paths not confirmed) | https://gtm.ai/pricing | Free tier of 1,000 credits, top-ups from $20, teams from $3,000 a year (official). Enrichment is **about 1 credit, $0.25-0.45** per contact (third-party). Mobile numbers are not in the pay-as-you-go tier (official). |
| Cognism | Search, Enrich, Redeem<br>`POST /api/search/contact/search`<br>`POST /api/redeem/contact/redeem`<br>(paths third-party)<br>Docs: https://developers.cognism.com/ | https://www.cognism.com/pricing | Quote only. 1 credit per revealed contact (official). **About $0.30-0.50** per contact; median contract about $32,750 a year (third-party). |
| Lusha | `POST /v3/contacts/search`<br>`POST /v3/contacts/prospecting`<br>Contact enrich (reveal)<br>Base: `https://api.lusha.com` | https://www.lusha.com/pricing/ | Email 1 credit, phone 5 credits (official). **Email $0.09-0.12, phone $0.44-0.62** (derived). Plans $49.90-399.90 a month. API included from Pro ($69.90); lower plans are strictly rate limited. |
| Seamless.AI | `POST /search/contacts`<br>`POST /search/companies`<br>`POST /contacts/research`<br>`POST /contacts/research/poll`<br>Base: `https://api.seamless.ai/api/client/v1` | https://seamless.ai/pricing | Email 1 credit, phone 5 credits, search 1 credit per 50 results (official). Plan price not published. At a reported $147 a month for 250 credits: **email about $0.59, phone about $2.95** (third-party). |
| UpLead | `POST /prospector-search`<br>`POST /person-search`<br>`GET`/`POST /company-search`<br>`POST /combined-search`<br>Base: `https://api.uplead.com/v2` | https://www.uplead.com/pricing/ | **$0.37-0.58** per contact, email and mobile together (derived: $99-199 a month, less if billed annually). Full API access is listed only on the custom Professional plan (official). |
| Hunter.io | `GET /domain-search`<br>`GET /email-finder`<br>`GET /email-verifier`<br>`GET /people/find`<br>`GET /combined/find`<br>`POST /discover`<br>Base: `https://api.hunter.io/v2` | https://hunter.io/pricing | **$0.008-0.025 per email** (derived: $49-299 a month for 2,000-25,000 credits). Verification 0.5 credit, no charge when nothing is found (official). Email only, no phone reveal. |
| SalesIntel | No public API documentation found | https://salesintel.io/pricing/ | Quote only; pricing page lists unlimited enrichment and export credits per user (official). **No per-contact price.** Median contract about $17,599 a year (third-party). |

## What this project uses

| Provider | Call | Purpose | Cost | Code |
| --- | --- | --- | --- | --- |
| RocketReach | `GET /account` | Read remaining allowances | Free | [rocketreach.ts](src/lib/tools/rocketreach.ts) |
| RocketReach | `POST /person/search` | Find people, no contact details | Monthly search allowance | same |
| RocketReach | `POST /searchCompany` | Find companies | Monthly search allowance | same |
| RocketReach | `GET /person/lookup` | Reveal email and phone | 1 lookup/export credit | same |
| RocketReach | `GET /person/checkStatus` | Poll a pending lookup | Free | same |
| Apollo.io | `POST /mixed_people/search` | Find people (disabled) | 0 credits on the current endpoint | [apollo.ts](src/lib/tools/apollo.ts) |
| Apollo.io | `POST /people/match` | Reveal email (disabled) | 1 credit | same |

The other seven providers are not integrated. Their endpoints are listed for comparison.

## Check before relying on this

- **Apollo endpoint may be out of date.** Apollo's documentation now lists people search as
  `POST /mixed_people/api_search`; the code calls `/mixed_people/search`. Change it before
  re-enabling Apollo.
- **Apollo API access is unclear.** Its pricing FAQ says API access is on Custom plans, while other
  pages suggest paid plans have it.
- **RocketReach and Seamless.AI prices are unconfirmed.** Open the pricing pages in a browser.
- **Compare like with like.** A credit means a different thing at each vendor: an email only
  (Hunter), email and mobile together (UpLead), or a separate charge for each (Apollo, Lusha,
  Seamless.AI).

## Third-party sources

- RocketReach: [scalelist](https://scalelist.com/rocketreach-pricing/), [enrich.chat](https://enrich.chat/blog/rocketreach-pricing/)
- Apollo.io: [cleanlist](https://www.cleanlist.ai/blog/2026-10-15-apollo-api-guide), [allegrow](https://www.allegrow.co/knowledge-base/apollo-io-pricing)
- ZoomInfo: [cleanlist](https://www.cleanlist.ai/blog/2026-10-16-zoominfo-api-guide)
- Cognism: [coldiq](https://coldiq.com/blog/cognism-pricing), [markaicode](https://markaicode.com/pricing/cognism-pricing/), [truto](https://truto.one/blog/connect-cognism-to-chatgpt-search-filter-and-redeem-prospect-data/)
- Seamless.AI: [sponasales](https://sponasales.com/blog/seamless-ai-pricing)
- SalesIntel: [landbase](https://www.landbase.com/blog/salesintel-pricing)
