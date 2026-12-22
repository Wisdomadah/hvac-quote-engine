# Apex Climate Pro — Instant-Quote & Booking Engine

A commercial-ready React/TypeScript concept for high-ticket local service businesses. It combines a conversion-focused landing page, a 4-step instant-quote calculator, and a lead pipeline designed to move prospects from first interest to a booked appointment.

This repository demonstrates a practical, configurable alternative to “request a callback” funnels: visitors receive a useful preliminary estimate, identify their needs, and submit contact details in one guided flow.

## Case Study

### Problem

High-value local services often lose momentum when a website makes prospects wait for a call or fill out a generic contact form. For buyers researching HVAC, roofing, solar, or wellness services, uncertainty around scope and price can delay action. The business also has limited visibility into where leads stopped or whether estimates were followed up.

### Solution

Apex Climate Pro gives the prospect a fast, transparent starting point:

1. Select a service.
2. Choose property size and scope.
3. Add optional work and scheduling urgency.
4. Review a live estimate range and submit booking details.

The estimate is clearly presented as preliminary, with final pricing subject to inspection and service-provider validation. Submitted leads feed a Lead Pipeline Dashboard:

- **New Lead**
- **Estimate Sent**
- **Booked**

### Commercial value

The system is intended to improve lead capture and sales follow-up—not promise guaranteed conversion or revenue. It can help a contractor:

- answer common pricing questions before a call;
- qualify the job and collect useful details;
- reduce repetitive back-and-forth;
- give the sales team a concise follow-up queue;
- make service options and add-ons easy to understand.

Actual ROI depends on current traffic, lead quality, close rate, average ticket, implementation, and follow-up. A simple planning model is:

`monthly value = qualified leads generated or recovered × close rate × average contribution margin`

Set targets from the client's baseline rather than assuming uplift. For example, a proposal can compare expected monthly qualified leads and margin with the system's fixed project fee and ongoing maintenance cost.

## Tech Stack

- React
- TypeScript
- Vite
- CSS
- Local lead/pipeline state (adapt persistence and integrations as needed)

## Run Locally

```bash
npm install
npm run dev
```

For a production build:

```bash
npm run build
```

## Shareable Preset Links

Open or share a demo directly in a specific industry preset:

- `?preset=hvac` — HVAC demo
- `?preset=roofing` — Roofing demo
- `?preset=solar` — Solar demo

For a deployed demo at `https://your-domain.example`, append the query to the base URL, for example `https://your-domain.example/?preset=roofing`. Preset switches also update the query string in place, so the resulting URL can be copied and shared directly.

### Netlify deployment

#### GitHub import

Create and push the repository, then in Netlify choose **Add new project → Import an existing project** and connect the GitHub repository:

```bash
git init
git add .
git commit -m "Add instant quote and booking demo"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/hvac-quote-engine.git
git push -u origin main
```

Use these build settings when prompted:

- Build command: `npm run build`
- Publish directory: `dist`

The included `netlify.toml` and `public/_redirects` provide the SPA fallback. Netlify will normally detect `netlify.toml` automatically.

#### Manual upload at app.netlify.com/drop

Build the project locally:

```bash
npm install
npm run build
```

Then open `https://app.netlify.com/drop` and drag the generated `dist/` folder onto the page. Rebuild `dist/` after source changes and upload it again.

## Email Notifications with Web3Forms

1. Get a free access key: open [web3forms.com](https://web3forms.com), create a key, and enter the email address where quote requests should arrive.
2. In Netlify, open **Site settings → Environment variables**, add `VITE_WEB3FORMS_ACCESS_KEY`, and paste the key. For local use, copy `.env.example` to `.env.local` and set the same variable.
3. Redeploy the Netlify site (or trigger a new deploy) so Vite includes the environment variable. If the key is not configured, quote requests continue to save locally without email delivery.

## Customize for a Contractor in About 10 Minutes

The primary configuration is [src/data/services.ts](src/data/services.ts). The shared types live in [src/types/quote.ts](src/types/quote.ts).

1. Copy [src/data/services.ts](src/data/services.ts) or a preset below to replace the active configuration.
2. Update `BRAND_CONFIG` with the company name, tagline, phone, and trust badge.
3. Replace `SERVICES` with the provider's three main offer categories. IDs must remain `repair`, `replacement`, and `maintenance` because they match `ServiceCategory`.
4. Update `SIZE_MULTIPLIERS` labels, ranges, and multipliers.
5. Update `URGENCY_FEES` and scheduling labels.
6. Replace `ADD_ONS` with relevant, realistically priced options.
7. Confirm and calibrate `baseMin`, `baseMax`, and multipliers using local service-provider ranges.
8. Change any visible industry-specific copy in the UI, and verify the estimate disclaimer.

Ready-made alternatives are available at [src/data/services.roofing.ts](src/data/services.roofing.ts) and [src/data/services.solar.ts](src/data/services.solar.ts). To use one:

```bash
# From the repository root
cp src/data/services.roofing.ts src/data/services.ts
```

PowerShell:

```powershell
Copy-Item src\data\services.roofing.ts src\data\services.ts
```

Use `services.solar.ts` in place of `services.roofing.ts` for the solar preset. Review all prices, labels, multipliers, and brand details before publishing.

## Pricing and Estimate Responsibility

The supplied figures are starting examples, not market quotes or a promise. Before launch:

- have the client approve services and price ranges;
- explain that estimates are preliminary;
- require inspection or final validation where appropriate;
- check licensing, insurance, tax, incentive, utility, and financing claims;
- remove urgency/same-day language that the business cannot support.

## Persistence and Integrations

The demo/engine should not be considered production lead storage until persistence, validation, consent handling, notification routing, and CRM/webhook behavior are configured. A production handoff should define CRM destination, field mapping, owner assignment, duplicate handling, retention, and backup/deletion policies.

## Product Scope

- 4-step instant-quote calculator
- Live preliminary estimate ranges
- Preliminary-estimate disclaimer
- Lead capture/booking details
- Lead Pipeline Dashboard
- Configurable brand, services, add-ons, property sizes, and urgency levels

## Prepared Presets

The Roofing and Solar presets match the repository's `ServiceOption`, `AddOn`, `PropertySize`, and `UrgencyLevel` types. They are replacement-ready `services.ts` configurations and include the existing `calculateEstimate` function.

## Cold Outreach Templates

> Personalize each message with the prospect's company, recent review/project, service area, or a specific site observation. Keep claims accurate and ask permission before sending a screen recording.

### Email

**Subject:** A quick quote-flow idea for {Company}

Hi {First Name},

I was reviewing {Company}'s website and noticed it currently sends visitors to a contact form or asks them to call for a quote. For homeowners comparing {HVAC/roofing/solar} providers, a short instant-estimate step can help qualify the job and give prospects a useful starting point.

I built a compact React/TypeScript quote-and-booking demo that shows a preliminary range, captures scope and contact details, and sends qualified leads into a simple pipeline.

Would you be open to a 10-minute look at a version branded for {Company}? No obligation—just a fit check.

{Your Name}
{Your Phone / Website}

### LinkedIn/X DM

Hi {First Name} — I saw {Company} serves {Area}. I noticed your site currently relies on {contact form/callback/phone} for {service} estimates. I made a short quote-and-booking flow that gives visitors a preliminary range and captures the job details before follow-up. Would a 2-minute tailored demo be useful?

### 30-second Loom/video script

**0–5 seconds — Context:** “Hi {First Name}, I'm {Name}. I was looking at {Company}'s {HVAC/roofing/solar} website.”

**5–15 seconds — Specific observation:** “Right now, I saw visitors need to use the contact form or call to get started. That's a reasonable workflow, but it can create friction for people comparing options.”

**15–23 seconds — Product:** “I created a short demo of an instant quote-and-booking flow: visitors choose the service and scope, see a clearly labeled preliminary range, and submit details for follow-up.”

**23–30 seconds — CTA:** “I can tailor this to {Company}'s services and pricing. Is 10 minutes later this week useful for me to show you a branded version?”

## Commercial Delivery Checklist

- confirm scope, fee, and ownership;
- collect approved brand assets and services;
- calibrate estimate ranges with the client;
- configure lead destination and notifications;
- review mobile, accessibility, and form states;
- obtain consent/privacy requirements;
- test end-to-end lead submission;
- document final integrations and handoff.
