<div align="center">

# Developer Portfolio with a Real-Time Visitor Analytics & Content Management Dashboard

A public portfolio website for showcasing my projects, skills, and professional experience. A private admin dashboard lets me monitor visitor traffic in real time and update portfolio content without editing the source code.

[![React](https://img.shields.io/badge/React-Framework-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-Build%20Tool-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)
[![Firebase](https://img.shields.io/badge/Firebase-Firestore%20%2B%20Auth-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com)
[![PNPM](https://img.shields.io/badge/PNPM-Workspaces-F69220?style=for-the-badge&logo=pnpm&logoColor=white)](https://pnpm.io)
[![License](https://img.shields.io/badge/License-MIT--Style_with_Attribution-green?style=for-the-badge)](LICENSE)
[![Repository: Open Source](https://img.shields.io/badge/Repository-Open%20Source-111827?style=for-the-badge)](https://github.com/YashMishra0101/portfolio-website-with-analytics-dashboard)
<br/>
[![Free of Cost: 100%](https://img.shields.io/badge/Free%20of%20Cost-100%25-4c1?style=for-the-badge)](LICENSE)
[![Dashboard PWA: Enabled](https://img.shields.io/badge/PWA-Enabled-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)](apps/dashboard/vite.config.js)


*“The goal is to turn data into information, and information into insight.”*

</div>

---

## 🎬 Visual Preview




https://github.com/user-attachments/assets/237ed570-190f-4ce9-976d-83641f062389




---

## 📖 Overview

I built this project to publish my developer portfolio, monitor its traffic, and manage its content. Both apps live in a pnpm workspace and use the same Firebase project.

- **Public portfolio** (`apps/portfolio`) displays profile information, experience, projects, GitHub activity, and contact links. It also records visits in Firestore.
- **Private dashboard** (`apps/dashboard`) shows real-time traffic, manages visitor records and portfolio content, and displays admin session history.

---

## ✨ Key Features

### 🛡️ The Dashboard (Control Center)
A private admin panel for monitoring traffic and editing your portfolio. Access is protected by Firebase Email/Password login, a **server-verified security key** (`/api/verify-mfa`), and strict Firestore database rules.

- **📱 Install as an App (PWA)** — Install the dashboard on your phone or computer so it opens like a native app.
  - **Mobile:** Open the hosted link in your browser, open the browser menu, and tap **Add to Home screen**.
  - **Desktop/Laptop:** Click the **Install** icon in your browser's address bar.
  - > **Note:** Currently, use **Google Chrome** for the best experience. Some browsers (like Brave) may hide the install prompt.

#### A. Analytics Dashboard

- **Real-Time Traffic Overview**
  - **Live / Offline** shows the connection status.
  - Date ranges run from the last 24 hours to one year, with an all-time option.
  - **Total Views** counts every visit in the selected date range.

- **Traffic Categories and Counts**
  - Each visit is counted once, in the first matching category below.
  - **Localhost** counts local development visits in their own category, including older visits recorded with a local source.
  - **Detected Bots** takes priority when the dashboard finds a signal such as browser automation, a known scanner, or invalid screen dimensions.
  - **VPN / Proxy** covers visits from an IP flagged as a VPN or proxy.
  - **Hosting Network** covers visits from an IP associated with a server provider.
  - **Regular Visits** covers visits with recognizable browser signals after the categories above are checked.
  - **Unclassified** covers visits with insufficient browser signals and no match above.
  - All six counts follow the selected date range.
  - Background lookups can move a visit between categories while **Total Views** stays the same.

- **Regular Visit Breakdown**
  - **Desktop & Laptop** counts regular visits from desktops and laptops.
  - **Mobile** counts regular visits from mobile devices.
  - **Other / Unknown** appears when regular visits lack a recognized desktop or mobile operating system.
  - **Top Country** shows the country with the most regular visits.

- **Operating Systems**
  - The donut appears below the traffic overview and shows visits by operating system, with markers for hosting and VPN traffic.
  - The table lists all six traffic categories by operating system, including Localhost.
  - The compact row shows visit totals for **Windows**, **macOS**, **Android**, **iOS**, **Linux**, and **Unknown** across all traffic categories.

- **Visitor Trend**
  - The chart shows how many visits were recorded per day across all six traffic categories, using the dashboard browser's time zone.
  - It displays up to the 30 most recent days with recorded visits in the selected date range.

- **Top Locations**
  - The chart shows up to eight countries ranked by total visits in the selected date range.
  - Each country has a stacked bar and a table row showing the counts for all six traffic categories. Localhost has its own location row when present.

- **Regular Visit Sources**
  - Groups regular visits by referring site, app, or campaign tag, including sources such as LinkedIn, X, GitHub, Google, and WhatsApp.
  - **Localhost** appears separately for comparison when present. Missing or unrecognized sources appear as **Source Unknown**.

#### B. Recent Visitors

- **Live Visit Feed.** Shows the live connection status and each visit's date/time, IP address, approximate city and country, operating system, traffic source, visitor ID, and traffic badge. Hover over any bot badge to see why it was flagged.
- **Network Badges.** Recent Visitors shows one category per row, with **VPN / Proxy** or **Hosting Network** displayed next to the IP for those categories. Lookups run in the background, and the dashboard can recognize known hosting providers from saved visit data when a lookup is unavailable.
- **Quick Filters with Counts.** Filter by date range or any of the six traffic categories. **All Visits** counts every visit in the selected date range. **Recent Visitors** and **Analytics** remember their date ranges independently.

#### C. Content Management

- **Live Portfolio Editor.** Choose your profile photo from authenticated Cloudinary images and preview it before saving. Edit your name, role, bio, highlighted keywords, availability, footer tagline, resume, social links, GitHub settings, labels, and section visibility.
- **Easy List Editing.** Add, edit, delete, and reorder **Experience** (with job/internship/freelance and remote/office/hybrid options), **Projects** (with status badges, description, link, and tech tags), and **Open Source Contributions**.
- **Project Images.** Choose an authenticated Cloudinary image for each project. A 16:9 image fits the preview area. Missing or unavailable images use a code illustration.
- **Safe Publishing.** Tracks unsaved changes, checks links and email addresses before saving, shows clear success/error alerts, and updates the live portfolio right after you click **Save Configuration**.

#### D. Visitor Management

- **Traffic Badges and Filters.** Each visit shows the same traffic category as Recent Visitors. Filter by traffic type, date range, country, OS, source, or IP. Calendar filters use the dashboard browser's time zone.
- **Single & Bulk Delete.** Select a visit to show the bulk actions. **Select all matching** selects the current filtered results, and **Unselect all** clears the selection. Confirm to start a 10-second countdown. Cancel before it finishes to keep the selected visits. Visits arriving after selection are outside the deletion request.

#### E. Session History

- **Privacy controls.** Session History hides email addresses, IP addresses, and locations by default. Use **Privacy** to reveal each field independently or **Hide all** to mask them again.
- **Sign-In Logs & Active Devices.** Tracks successful sign-ins, sign-outs, and failed security-key attempts (**KEY FAILED**), and estimates how many devices are currently signed in.
- **Device & Location Details.** Displays OS, browser, device model, whether the session used a normal **Browser**, **Installed App**, or **Minimal UI**, and Google Maps links for approximate IP-based locations.

---

### 🌐 The Public Portfolio

- **Profile and Navigation.** The introduction brings together your photo, availability, location, bio, resume link, and social profiles. The navigation links to visible sections and collapses into a menu on smaller screens.
- **Experience and Projects.** The timeline follows the order saved in the dashboard. Project cards appear two per row on desktop and one per row on mobile. Each card can show a preview, status, description, technology tags, and a project link.
- **Tech Stack and Open Source.** The dashboard controls the Tech Stack heading and visibility. Edit the technology list in [techStack.js](apps/portfolio/src/techStack.js). Open Source Contributions appears when you publish a named entry.
- **Live Updates.** The portfolio reuses a recent published snapshot on reload within the same browser tab. Without a recent snapshot, it shows the loading placeholder for up to two seconds before displaying bundled defaults. Firestore updates replace either version automatically.
- **GitHub Activity Cards.** Displays **GitHub Stats**, **Most Used Languages**, and **GitHub Streak** directly from the configured user's GitHub profile repository, with loading placeholders and a fallback profile link if an image is unavailable.
- **Privacy-Friendly Visit Tracking.** Records visit time, a visitor ID (preventing duplicate counts on quick refreshes), browser/OS, screen size, approximate location (with backup lookup APIs if one fails), and where the visitor came from — saving only the site domain or app name instead of full referral URLs. Also recognizes campaign links (`utm_source`, `source`, `ref`), social click tags, in-app browsers, and reloads.
- **Lightweight Bot Detection Checks.** Runs quick browser checks to spot headless or automated tools and tags those visits for the dashboard — without slowing down or blocking any visitor.

> [!TIP]
> **Easy UI Customization:** Don't love the frontend design? You can freely redesign or tweak the UI in `apps/portfolio` using any AI tool and simple prompts. The Firebase backend, database setup, and analytics work independently — just include an instruction in your prompt to keep the new UI synced and working with the existing dashboard and Firebase backend (keeping the Firestore connection, config fields, and visit-tracking calls intact).

---

## 💻 Tech Stack

| Category | Technology | Purpose |
|----------|------------|---------|
| **Core Framework** | React 19 & Vite | Lightning-fast HMR and minimal bundle footprint. |
| **Workspace** | PNPM | Shared local dependencies and parallel script execution. |
| **Styling** | Tailwind CSS v4 | Utility-first rapid UI development. |
| **Backend & Database** | Firebase Authentication, Cloud Firestore & Vercel Functions | Admin sign-in, real-time data, and server-side security key verification. |
| **Portfolio Images** | Cloudinary | Authenticated storage and server-side delivery of profile and project previews. |
| **Data Visualization** | Recharts | Visit trends, OS donut chart, and location stacked bar chart. |
| **PWA & Caching** | `vite-plugin-pwa` (Workbox) | Dashboard installability, service worker updates, and offline caching. |
| **Device & Visit Tracking** | `ua-parser-js`, browser signals & IP geolocation APIs | OS/device detection, approximate location, referral source, and multi-signal bot classification. |

---

## 🏗️ How It Works

1. The public portfolio writes a visit event to the `visits` collection. Referrer URLs are reduced to the referring origin or app identifier before being stored.
2. The private dashboard listens for Firestore updates and recalculates the selected traffic metrics as new records arrive.
3. **Save Configuration** writes to `portfolio/config`. The public portfolio listens to that document and displays the published changes without a reload.

---

## 🔐 Security Information

- **Admin Account.** Provision the email/password account in the Firebase Console and configure its UID in the dashboard environment and Firestore rules.
- **Server-Verified Two-Step Login.** After email/password sign-in, the dashboard sends your Firebase token and security key to `apps/dashboard/api/verify-mfa.js`. The server checks that the request comes from the same site, limits repeated failed attempts (5 tries per 15 minutes with a short delay), verifies the key safely, logs failed attempts, and issues the custom login token required by the database rules. Incomplete logins are signed out automatically.
- **Network Lookups.** The dashboard sends lookup requests through its admin-only `/api/visit-networks` endpoint. Only public visitor IP addresses are sent to the lookup provider. The public portfolio does not make these requests.
- **Browser Security & Search Privacy.** Both apps include modern security headers via `vercel.json` (content rules, clickjacking protection, HTTPS enforcement, and strict referrer/permission defaults). The dashboard also tells search engines not to index or archive it (`noindex, nofollow, noarchive`).
- **Environment Variables.** `VITE_FIREBASE_*` values are public browser configuration. Keep the dashboard's server-side settings and credentials in the deployment environment or an uncommitted local `.env` file, without the `VITE_` prefix.
- **Database Rules.** Admin reads and writes require the configured UID and `sign_in_provider == 'custom'`. Public clients can read the published portfolio configuration and submit schema-validated visit events. Admin audit logs are append-only. [Firestore rules](firestore.rules)

---

## 🧑‍💻 Installation & Setup Guide

You’ll need Node.js, pnpm, a Firebase project with Firestore, and a Vercel environment for the dashboard’s security-key endpoint.

### 1. Clone the Repository
```bash
git clone https://github.com/YashMishra0101/portfolio-website-with-analytics-dashboard.git
cd portfolio-website-with-analytics-dashboard
```

### 2. Configure Environment Variables
This system consists of two distinct applications that are designed to be deployed separately:
- **The Frontend Portfolio:** The public-facing website your visitors see.
- **The Admin Dashboard:** The private monitoring and content management system.

Copy the [portfolio template](apps/portfolio/.env.example) to `apps/portfolio/.env` and the [dashboard template](apps/dashboard/.env.example) to `apps/dashboard/.env`. Point both apps at the same Firebase project.

Open both `.env` files and add your Firebase project details:
```bash
VITE_FIREBASE_API_KEY="..."
VITE_FIREBASE_AUTH_DOMAIN="..."
VITE_FIREBASE_PROJECT_ID="..."
VITE_FIREBASE_STORAGE_BUCKET="..."
VITE_FIREBASE_MESSAGING_SENDER_ID="..."
VITE_FIREBASE_APP_ID="..."
```

### 3. Enable Authentication
1. Open your Firebase project dashboard in your web browser.
2. Looking at the menu on the left side, click on the **Build** dropdown and select **Authentication**.
3. Go to the "Sign-in method" tab and turn on the **Email/Password** feature.
4. **Create Your Account**: You must create your login email and password directly inside the Firebase Authentication console (in the "Users" tab). For security reasons, the app only has a "Login" page and does not have a public "Create Account" page. You will use these Firebase credentials to log into your Admin Dashboard.

### 4. Configure Server-Side Security Key (Vercel Environment Variables)
The dashboard verifies the security key with the Vercel Function at `/api/verify-mfa`.

1. In **Firebase Console > Project Settings > Service accounts**, click **Generate new private key** to download your service account JSON *(keep it private — never commit it to Git)*.
2. In **Firebase Console > Authentication > Users**, copy your admin account **UID**.
3. Add these **server-only** environment variables to **Vercel Dashboard > Dashboard Project > Settings > Environment Variables** (and your local `apps/dashboard/.env` for `pnpm run dev` or `vercel dev`). **Do NOT add a `VITE_` prefix:**
```bash
ADMIN_UID="your_firebase_auth_admin_uid"
ADMIN_SECURITY_KEY="your_strong_random_security_key"
FIREBASE_PROJECT_ID="your_project_id"
FIREBASE_CLIENT_EMAIL="firebase-adminsdk-xxxxx@your_project_id.iam.gserviceaccount.com"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```
4. **If upgrading from the old setup:** Once the new Vercel deployment and rules are live and verified, manually **delete the `adminSecurityKey` collection** from Firestore.

**Optional network lookup key.** Set `PROXYCHECK_API_KEY` in the dashboard's Vercel environment or local `apps/dashboard/.env` to raise the free daily limit from 100 to 1,000 IP checks. Keep the key server-side, without a `VITE_` prefix. [ProxyCheck API docs](https://proxycheck.io/api/)

### 5. Configure Firestore Database Rules
1. In the Firebase console, go to **Build > Firestore Database**.
2. Click on the **Rules** tab.
3. Open [`firestore.rules`](firestore.rules), replace `<YOUR_ADMIN_UID>` inside `isAdmin()` with your exact UID from **Authentication > Users**, paste the entire file into the editor, and click **Publish**.

> [!WARNING]
> **Never** use `allow read, write: if true;` in production — it exposes your entire database to the public internet. Always use the strict schema-validated, default-deny rules in [`firestore.rules`](firestore.rules).

> [!IMPORTANT]
> Under **Authentication > Settings > User actions**, keep **Enable create (sign-up)** and **Enable delete** **unchecked**, and keep **Email enumeration protection** **checked**.

```javascript
// isAdmin() in firestore.rules blocks password-only logins — requires /api/verify-mfa:
function isAdmin() {
  return request.auth != null
    && request.auth.uid == '<YOUR_ADMIN_UID>'
    && request.auth.token.firebase.sign_in_provider == 'custom';
}
```

### 6. Install Dependencies
```bash
pnpm install
```

### 7. Start Development Servers
Run this from the repository root to start both Vite apps. Use the URLs printed in the terminal.
```bash
pnpm run dev
```

The portfolio runs at `http://localhost:5173` and the dashboard at `http://localhost:5174`. The dashboard serves `/api/verify-mfa`, `/api/visit-networks`, and `/api/portfolio-images` locally using the server-side variables in `apps/dashboard/.env`. The portfolio's local image endpoint uses the local dashboard. You can also run `vercel dev` from `apps/dashboard` or test on your Vercel deployment. [Vercel local development](https://vercel.com/docs/cli/dev)

### Build Both Apps

```bash
pnpm run build
```

---

## 📖 Usage Instructions

1. **Sign In.** Use your Firebase email and password, then enter the configured security key.
2. **Publish Content.** Open **Content Management**, edit your portfolio data, and select **Save Configuration**.
3. **Check Traffic.** Open the portfolio in another tab, then check **Recent Visitors** for the recorded visit or **Analytics Dashboard** for totals. For a source check, open a deployed portfolio URL with a tag such as `?utm_source=linkedin`. The source chart shows **Localhost** separately for comparison and counts it outside regular sources.

### Manage portfolio images

Set up the connection once before publishing managed images:

1. In Cloudinary, create the **signed** upload preset `authenticated-images` with delivery type **Authenticated** and overwrite disabled.
2. In Cloudinary **Settings → API Keys**, use a key with the **Viewer** role for image browsing. Copy the complete API Environment Variable value, in the form `cloudinary://API_KEY:API_SECRET@CLOUD_NAME`. Save it as `CLOUDINARY_URL` in the **dashboard** Vercel project's server-side environment. For localhost, add it to `apps/dashboard/.env` and restart the dev server. The dashboard uses its existing Firebase Admin credentials. [Cloudinary API key roles](https://cloudinary.com/documentation/dam_admin_role_management#assign_roles_to_api_keys)
3. In the **portfolio** Vercel project's environment, set `MEDIA_DASHBOARD_ORIGIN` to the dashboard's stable production origin, for example `https://your-dashboard.vercel.app`. Use the scheme and domain only. Deploy both apps. The existing [Firestore rules](firestore.rules) give the admin write access to the portfolio configuration and deny client access to private media records.

Upload images in Cloudinary using the `authenticated-images` preset. In **Content Management → Cloudinary Images**, click **Browse Cloudinary images**, select a Cloudinary image in the profile or project field, and click **Save Configuration**. The first save removes legacy image URLs from the published configuration. The updated portfolio displays placeholders for legacy images until you select replacements. To replace or unpublish a photo, choose a different image or **No image** and save. Manage the source files in Cloudinary.

The public portfolio serves resized WebP previews from its own origin, with a smaller version for the profile photo. Original delivery URLs and credentials stay on the server. Published previews can be copied and may remain cached briefly after an image is removed.

---

## 🤝 Contribution Guidelines

This project was built primarily for personal use. However, if you find bugs or have suggestions for improvements:

1. Fork the repository.
2. Create a feature branch (`git checkout -b feature/AmazingFeature`).
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`).
4. Push to the branch (`git push origin feature/AmazingFeature`).
5. Open a Pull Request.

**Important:** Please ensure any contributions align with the existing workspace architecture and do not compromise the security or performance of the dashboard.

---

## 📜 License

- **Attribution.** If you use, modify, or distribute this software, credit Yash RK Mishra and link to the [original GitHub repository](https://github.com/YashMishra0101/portfolio-website-with-analytics-dashboard) in your README, documentation, About page, or credits, as required by the [license](LICENSE).

**Forking for your own portfolio.** Use your own Firebase project and replace the original author's personal information, including bundled defaults and personal media, before deploying. Use **Content Management** to publish your own profile, projects, links, and GitHub settings.

Read the [full license](LICENSE) before using or distributing this project.

<br/>

<div align="center">

### Built by [Yash RK Mishra](https://github.com/YashMishra0101) with AI tools 👨‍💻

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/yash-mishra-356280223/)
[![X](https://img.shields.io/badge/X-000000?style=for-the-badge&logo=x&logoColor=white)](https://x.com/YashRKMishra1)

</div>
