# Cement Delivery Manager

A web app for managing cement truck deliveries: drivers, cement companies, production origins (plants and ports), clients, and delivery approvals with a signed-off photo and actual weight.

Built as a single-page app with vanilla HTML, CSS and JavaScript on top of Firebase (Firestore + Storage). The UI is in Hebrew and right-to-left.

**Live demo:** https://cement-delivery-app.imrisat.workers.dev *(requires a Firebase project; see setup below)*

---

## Features

- **Dashboard**: total, completed and pending delivery counts.
- **Deliveries**: create a delivery by choosing driver → cement company → origin → client. Each client has a fixed address, so no address is typed per delivery. Search by client or driver name. Completing a delivery records an approval ID, actual weight, and a photo of the signed delivery note.
- **Drivers**: name, phone and a truck number (8 digits, displayed as `123-45-678`), validated on input.
- **Cement companies**: name, approval reviewer and phone.
- **Origins**: each origin belongs to one cement company.
- **Clients**: each client belongs to a company and an origin, with phone and address. Dropdowns filter as you go.
- **Feedback**: non-blocking toast notifications for success and errors.

## Data model

```
cementCompanies ──< origins ──< clients ──< deliveries
                                             │
drivers ─────────────────────────────────────┘
```

| Collection | Fields |
|---|---|
| `drivers` | `name`, `phone`, `carNumber` |
| `cementCompanies` | `name`, `reviewer`, `phone` |
| `origins` | `name`, `cementCompanyId` |
| `clients` | `name`, `cementCompanyId`, `originId`, `phone`, `address` |
| `deliveries` | `driverId`, `driverName`, `driverPhone`, `clientId`, `clientName`, `locationAddress`, `cementCompanyId`, `originId`, `status`, `completed`, `createdAt`, and after completion `approvalId`, `actualWeight`, `approvalImage`, `completedAt` |

Approval photos are stored in Firebase Storage under `deliveries/{deliveryId}/`.

## Tech stack

- HTML, CSS, vanilla JavaScript (no framework, no build step beyond config generation)
- Firebase 9 (Firestore, Storage), loaded from the CDN
- Cloudflare Pages for hosting, GitHub for source control

## Project structure

```
index.html                  Page markup
css/styles.css              Styles
js/app.js                   Application logic (Firestore, Storage, UI)
js/firebase-config.js       Generated from environment variables; gitignored
scripts/generate-config.js  Writes js/firebase-config.js
.env.example                Lists the required environment variables
```

## Setup

### 1. Create a Firebase project

1. In the [Firebase console](https://console.firebase.google.com), create a project.
2. Enable **Cloud Firestore** and **Storage**.
3. Under *Project settings → Your apps*, register a web app and copy its config values.

### 2. Generate the config locally

```bash
# Fill in the values from your Firebase web app config
export FIREBASE_API_KEY=...
export FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
export FIREBASE_PROJECT_ID=your-project
export FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
export FIREBASE_MESSAGING_SENDER_ID=...
export FIREBASE_APP_ID=...

node scripts/generate-config.js
```

Copy `.env.example` to `.env`, fill in the values, and load them (for example `set -a; source .env; set +a`). Then open `index.html` in a browser, or serve the folder with any static server, for example `npx serve .`.

### 3. Deploy to Cloudflare Pages

1. Connect the GitHub repository in Cloudflare Pages.
2. Set the **build command** to `node scripts/generate-config.js`, and leave the output directory as the repository root.
3. Add the six `FIREBASE_*` variables under *Settings → Environment variables*.

Every push to `main` then rebuilds and deploys the app.

## Security notes

- A Firebase web `apiKey` identifies the project. It is not a secret, and any web app exposes it to the browser. Security comes from the rules below, not from hiding the key.
- Restrict the API key to the app's domains in the Google Cloud console (*APIs & Services → Credentials*).
- Firestore and Storage rules must restrict reads and writes to authenticated users. The current prototype is open for development and is **not production-ready**.
- The app does not yet authenticate users. Driver access via one-time links is planned.

## Roadmap

- [ ] Authentication and role-based access (owner, driver, cement company)
- [ ] Tightened Firestore and Storage security rules
- [ ] Typeahead search in forms
- [ ] WhatsApp notifications to drivers (Twilio)
- [ ] One-time, expiring links for drivers without sign-in
- [ ] Replace native `confirm()` dialogs with in-app modals

## License

All rights reserved. Contact the author before reuse.
