# Compliance

What TruckaMate must and mustn't do, and where the app stands today. These rules come from the guardrails in `CLAUDE.md`. Last reviewed: 22 December 2026.

This is an engineering checklist, not legal advice. Anything marked "needs legal review" goes to a lawyer before launch.

---

## 1. Driver safety

| Rule | Status |
|---|---|
| "I'm parked" gate before the app loads, once per session | ✅ In `App.tsx` (stored in `sessionStorage`) |
| Clear message that TruckaMate is a driver aid, **not** a legal work diary or EWD | ✅ Footer disclaimer on every screen (`disclaimer` string) |
| Fatigue tracker based on the official solo Standard Hours and BFM tables, with a link back to the source | ✅ `src/data.ts` and the Fatigue tab footnote |
| Only post a Heads-Up when parked | ✅ Note on the post form (`alertNote`) |
| Tap targets ≥ 48×48 px, no driver-facing text under 12 px | ⚠️ Mobile nav fixed in Step 3. The header tagline (10 px) and the footer version line (11 px) still need bumping. |
| Dark theme for night driving, `theme-color` `#0c1220` | ✅ |

## 2. Data licences (guardrail A)

- Only CC BY, CC0 or explicit commercial-use data. Each source is logged in [`data-sources.md`](./data-sources.md).
- `stops` and `weighbridges` rows carry `source`, `licence` and `source_pulled_at`.
- Every licensed source shown in the app gets an attribution line.

**Open items:** Open-Meteo needs a commercial plan before the app makes money, the CARTO tiles need an API key, and the FuelWatch licence is unclear. The bundled rest stops and weighbridges have no recorded source. Details are in `data-sources.md`.

## 3. Neutral branding for driver alerts (guardrail B)

- The feature is called **"Heads-Up"** or **"Driver Alerts"** in the app.
- Never use an enforcement agency's name as a label, button, headline or push notification. Alert types are neutral (`roadside_check`, `vehicle_inspection`, `testing`, `incident`, `closure`, `roadworks`, `weather`, `hazard`, `info`). Write "roadside check ahead", not an agency name.
- **Not yet audited:** the alert labels in `src/data.ts` (`ALERT_TYPES`) and the strings in `src/i18n.ts`, in all 5 languages. A quick scan found the regulator's name in source citations (fatigue tables, mass limits, the disclaimer) and the emergency phone line. Those cite where the rules come from rather than label alerts, but the product owner should decide whether they're acceptable.

## 4. Speed cameras (guardrail D)

Excluded. No speed or red-light camera locations, in any form. If anyone asks for them, flag it for legal review.

## 5. Privacy (guardrail E, Australian Privacy Principles)

| Rule | Status |
|---|---|
| Data stored in Australia (Supabase, Sydney region) | ✅ for the Supabase path. The legacy Redis/JSON store goes when Step 2 ships. |
| No personal information in logs | ⚠️ Check the `/api` functions and the Supabase logs when Step 2 lands |
| An alert's reporter id is never shown to other users. The feed returns display name and badge only. | ✅ In the database (column grants plus the `active_alerts()` RPC) |
| "Verified driver" badge is set only by the database (5 alerts confirmed by other drivers), never by the client | ✅ In the database |
| GPS is attached to an alert only when the driver taps "Attach my GPS" | ✅ Opt-in button |
| Privacy policy and collection notice published in the app (APP 1 and APP 5) | ❌ Not written yet. Needs legal review. |
| Account deletion: drivers can delete their account and data | ❌ Not built yet |
| Legacy handle+PIN accounts: tokens never expire | ⚠️ Fixed by Supabase Auth in Step 2 |

## 6. Accessibility

- Target WCAG 2.2 AA and a Lighthouse score of 95+.
- Every string goes through `t()`. Arabic runs right-to-left.
- The mobile nav marks the active tab with `aria-current="page"` (Step 3).
- **Not yet done:** a full audit with a screen reader (VoiceOver/TalkBack) and a contrast check of the slate-500/600 footer text on `#0c1220`.

## 7. Payments and consumer law (later, Step 9)

- Prices in AUD, GST included, shown before checkout.
- Australian Consumer Law: clear cancellation terms for subscriptions, and no "free trial" that rolls into a paid plan without an obvious reminder. Needs legal review before launch.
- No paid identity checks or KYC sign-ups without the owner's approval (guardrail C).
