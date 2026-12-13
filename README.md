# Cement Delivery Manager

A web app for managing cement truck deliveries: drivers, cement companies, production origins (plants and ports), clients, and delivery approvals with a signed-off photo and actual weight.

Built as a single-page app with vanilla HTML, CSS and JavaScript on top of Firebase (Firestore + Storage). The UI is in Hebrew and right-to-left.

**Status: in progress.** The MVP was demoed to the owner of a family-run cement delivery business with a fleet of semi trucks. After reviewing it together, he asked for changes, and the next version is being built around them (see [Roadmap](#roadmap)). Manager sign-in and owner-only database rules are in place; driver access by time-limited links comes next.

## Screenshots

*Test data only.*

**Deliveries:** today's deliveries, with status, driver, cement company, source and address

![Deliveries list](docs/screenshots/deliveries.png)

**New delivery:** pick driver → cement company → source → client; the client's address fills in automatically

<img src="docs/screenshots/new-delivery.png" alt="New delivery form" width="360">

**Completing a delivery:** proof of delivery with the approval ID, actual weight (tons) and a photo of the signed delivery note

<img src="docs/screenshots/complete-delivery.png" alt="Completing a delivery with approval ID, weight and signed note" width="360">

**Managing the business data:** clients, drivers, cement sources and cement companies

<img src="docs/screenshots/management-forms.png" alt="Client, driver, source and cement company forms" width="720">

<!-- Coming soon: -->
<!-- ![Dashboard](docs/screenshots/dashboard.png) -->
<!-- ![Completed delivery](docs/screenshots/completed-delivery.png) -->

---

## The customer and the problem

The owner coordinated trucks, drivers, cement suppliers and clients mostly by phone, WhatsApp and paper. It was hard to see at a glance what had been delivered, what was still pending, and which delivery notes had been signed.

He needed one place to see the day's deliveries and close each one with proof, without IT staff, servers or training.

## How I approached it

1. **Discovery:** mapped a real working day with the owner: who books a delivery, which details never change, and what has to be proven at the end.
2. **Scope to value:** built only what the workflow needs: deliveries, drivers, companies, origins, clients and a dashboard.
3. **Fit the user:** Hebrew, right-to-left, works on a phone, with input checks where mistakes are common (for example, truck numbers).
4. **Proof of delivery:** closing a delivery records the approval ID, actual weight and a photo of the signed note.
5. **Low maintenance:** no servers to run. Firebase holds the data and photos, Cloudflare hosts the app, and configuration is kept out of the code.
6. **Review the MVP with the owner:** once he tried it in a live demo, we reviewed it together, and his requests became the roadmap for the next version.

## Features

- **Manager sign-in**: email and password or Google. Only listed manager accounts can read or change data and photos.
- **Dashboard**: total, completed and pending delivery counts.
- **Deliveries**: create a delivery by choosing driver → cement company → origin → client. Each client has a fixed address, so no address is typed per delivery. Search by client or driver name. Completing a delivery records an approval ID, actual weight, and a photo of the signed delivery note.
- **Drivers**: name, phone and a truck number (8 digits, displayed as `123-45-678`), validated on input.
- **Cement companies**: name, approval reviewer and phone.
- **Origins**: each origin belongs to one cement company.
- **Clients**: each client belongs to a company and an origin, with phone and address. Dropdowns filter as you go.
- **Feedback**: non-blocking toast notifications for success and errors.

## Roadmap

**From the owner's MVP review (in progress)**

- [ ] Simplify the delivery flow, based on the owner's feedback
- [ ] Driver access by personal, time-limited links, so drivers don't need an account
- [ ] Remove cement clients from the dashboard
- [ ] Owner-only button to send approved delivery photos to the selected client
- [ ] Notify drivers about new deliveries by WhatsApp or SMS (e.g. Twilio)

**Before daily use**

- [x] Manager sign-in (email and password, or Google)
- [x] Owner-only Firestore and Storage rules
- [ ] Roles for drivers and cement companies

**Planned**

- [ ] Typeahead search in forms
- [ ] Replace native `confirm()` dialogs with in-app modals

## Tech stack

- HTML, CSS, vanilla JavaScript (no framework, no build step beyond config generation)
- Firebase 9 (Firestore, Storage), loaded from the CDN
- Cloudflare Pages for hosting, GitHub for source control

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

## Project structure

```
docs/screenshots/           README images (test data)
index.html                  Page markup
css/styles.css              Styles
js/app.js                   Application logic (sign-in, Firestore, Storage, UI)
js/firebase-config.js       Generated from environment variables; gitignored
scripts/generate-config.js  Writes js/firebase-config.js
.env.example                Lists the required environment variables
firestore.rules             Database rules: manager accounts only
storage.rules               Photo storage rules: manager accounts only
```

## Setup

### 1. Create a Firebase project

1. In the [Firebase console](https://console.firebase.google.com), create a project.
2. Enable **Cloud Firestore** and **Storage**.
3. Under *Project settings → Your apps*, register a web app and copy its config values.
4. Under *Authentication → Sign-in method*, turn on **Email/Password** and **Google**, then add the manager accounts under *Users*.
5. Publish `firestore.rules` and `storage.rules` from the console, replacing `MANAGER_EMAIL_1` and `MANAGER_EMAIL_2` with the managers' real emails. Keep the real emails out of this repo.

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
- Only signed-in manager accounts listed in the rules can read or write data and photos. The real addresses are set in the Firebase console, not in this repo.
- Drivers don't sign in yet. Access by personal, time-limited links is planned.

## License

All rights reserved. Contact the author before reuse.
