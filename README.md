<div align="center">

# Portfolio-Website-With-Analytics-Dashboard
**A professional, dual-application system combining a high-speed public portfolio with a secure, real-time analytics and content management dashboard.**

[![React](https://img.shields.io/badge/React-Framework-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-Build%20Tool-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)
[![Firebase](https://img.shields.io/badge/Firebase-Firestore%20%2B%20Auth-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com)
[![PNPM](https://img.shields.io/badge/PNPM-Workspaces-F69220?style=for-the-badge&logo=pnpm&logoColor=white)](https://pnpm.io)
[![License](https://img.shields.io/badge/License-MIT--Style_with_Attribution-green?style=for-the-badge)](LICENSE)


*“The goal is to turn data into information, and information into insight.”*

</div>

---

## 📸 Visual Preview

<div align="center" style="display: flex; flex-wrap: wrap; gap: 2%; justify-content: center;">
  <img src="./assets/1.png" width="49%" alt="Dashboard Analytics Overview" style="border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.3); margin-bottom: 2%;" />
  <img src="./assets/2.png" width="49%" alt="Visitor Traffic Graph" style="border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.3); margin-bottom: 2%;" />
  
  <img src="./assets/3.png" width="49%" alt="Content Manager Interface" style="border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.3); margin-bottom: 2%;" />
  <img src="./assets/4.png" width="49%" alt="Public Portfolio View" style="border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.3); margin-bottom: 2%;" />

  <img src="./assets/5.png" width="49%" alt="Security & Login" style="border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.3); margin-bottom: 2%;" />
  <img src="./assets/6.png" width="49%" alt="Live Visitor Feed" style="border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.3); margin-bottom: 2%;" />

  <img src="./assets/7.png" width="49%" alt="Mobile Responsive View" style="border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.3); margin-bottom: 2%;" />
  <img src="./assets/8.png" width="49%" alt="Project Management View" style="border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.3); margin-bottom: 2%;" />

  <img src="./assets/9.png" width="49%" alt="Experience Editor" style="border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.3); margin-bottom: 2%;" />
  <img src="./assets/10.png" width="49%" alt="Settings Configuration" style="border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.3); margin-bottom: 2%;" />
</div>

---

## 📖 Overview

I built this project to publish my developer portfolio, monitor its traffic, and manage its content. Both apps live in a pnpm workspace and use the same Firebase project.

- **Public portfolio** (`apps/portfolio`) displays profile information, experience, projects, GitHub activity, and contact links. It also records visits in Firestore.
- **Private dashboard** (`apps/dashboard`) shows real-time traffic, manages visitor records and portfolio content, and displays admin session history.

---

## ✨ Key Features

### 🌐 The Public Portfolio

- **Portfolio Content.** The responsive portfolio shows a bio, resume, tech stack, experience, projects, open-source contributions, and social links. Published profile and project content syncs from Firestore.
- **GitHub Cards.** GitHub Stats, Most Used Languages, and GitHub Streak load `profile/stats.svg`, `profile/top-langs.svg`, and `profile/streak.svg` from the configured user's GitHub profile repository. Each card offers a profile link if its image is unavailable.
- **Visit Tracking.** The site records visit time, browser and OS information, screen resolution, approximate IP-based location, and referral information when available.

---

### 🛡️ The Dashboard (Control Center)
A private control panel built to monitor and manage the entire portfolio. It is protected by Firebase Authentication (Email/Password), a **server-verified security key** via Vercel Serverless Function (`/api/verify-mfa`), and strict default-deny Firestore security rules.

- **📱 Install Anywhere (Progressive Web App)** — Engineered with PWA support, allowing native-like installation. 
  - **Mobile:** Open the hosted link in your browser, tap the browser menu, and select "**Add to Home screen**".
  - **Desktop/Laptop:** Click the **Install** icon located directly inside the browser's URL address bar.
  - > **⚠️ Browser Compatibility Note:** It is highly recommended to use **Google Chrome** for installation. Some browsers (like Brave) may occasionally block PWA prompts or hide the install buttons on both mobile and desktop platforms.

#### A. Analytics Dashboard

- **Traffic Overview.** Choose a date range from the last 24 hours to a year, or select all history. See total views and the visit trend, plus desktop and mobile counts and the top country for regular visits.
- **Bot Detection.** The dashboard reads recorded user-agent strings to identify signals associated with crawlers and automated browsers. It classifies logged views as **Regular Visits**, **Detected Bots**, or **Unclassified**. These counts are estimates based on the available signals. The OS and location charts show regular and bot counts side by side.
- **Visit Sources.** The source chart groups web and app referrals under platform names such as LinkedIn and X. Tagged links, referrers, and app signals help identify the source. Visits without enough information appear as **Source Unknown**.

#### B. Recent Visitors

- **Live Visit Feed.** Shows the time, IP address, approximate city and country, OS, source, visitor ID, and traffic category for each recorded visit.
- **Independent Filters.** Filter by date range and traffic category. Recent Visitors and Analytics remember their own time ranges within the browser tab.

#### C. Content Management

Edit your profile and photo URL, resume, experience, project entries, contribution links, social links, GitHub settings, section labels, and visibility. Select **Save Configuration** to publish the changes to the portfolio.

#### D. Visitor Management

Filter visit records by date, country, OS, source, or IP address. Delete individual records or selected records in bulk.

#### E. Session History

Review recent sign-in and sign-out events, including available device and location details. The dashboard estimates the active-device count from the latest session events and their expiry times.

---

## 💻 Tech Stack

| Category | Technology | Purpose |
|----------|------------|---------|
| **Core Framework** | React 19 & Vite | Lightning-fast HMR and minimal bundle footprint. |
| **Workspace** | PNPM | Shared local dependencies and parallel script execution. |
| **Styling** | Tailwind CSS v4 | Utility-first rapid UI development. |
| **Backend & Database** | Firebase Authentication, Cloud Firestore & Vercel Functions | Admin sign-in, real-time data, and server-side security key verification. |
| **Data Visualization** | Recharts | Visit trends and operating-system and location charts. |
| **Visit Tracking** | Browser signals & IP geolocation APIs | OS, approximate location, referral source, and bot classification. |

---

## 🏗️ How It Works

1. The public portfolio writes a visit event to the `visits` collection. Referrer URLs are reduced to the referring origin or app identifier before being stored.
2. The private dashboard listens for Firestore updates and recalculates the selected traffic metrics as new records arrive.
3. **Save Configuration** writes to `portfolio/config`. The public portfolio listens to that document and displays the published changes without a reload.

---

## 🔐 Security Information

- **Admin Account.** Provision the email/password account in the Firebase Console and configure its UID in the dashboard environment and Firestore rules.
- **Server-Verified Two-Step Login.** After email/password sign-in, the dashboard sends the Firebase ID token and entered security key to `apps/dashboard/api/verify-mfa.js`. The server checks the account and key before issuing the Firebase custom token required by the admin rules.
- **Environment Variables.** `VITE_FIREBASE_*` values are public browser configuration. Keep the dashboard's server-side settings and credentials in the deployment environment or an uncommitted local `.env` file, without the `VITE_` prefix.
- **Database Rules.** Admin reads and writes require the configured UID and `sign_in_provider == 'custom'`. Public clients can read the published portfolio configuration and submit schema-validated visit events. Admin audit logs are append-only. [Firestore rules](firestore.rules)

---

## 🧑‍💻 Installation & Setup Guide

You’ll need Node.js, pnpm, a Firebase project with Firestore, and a Vercel environment for the dashboard’s security-key endpoint.

### 1. Clone the Repository
```bash
git clone https://github.com/YashMishra0101/Portfolio-Website-With-Analytics-Dashboard.git
cd Portfolio-Website-With-Analytics-Dashboard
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
3. Add these **server-only** environment variables to **Vercel Dashboard > Dashboard Project > Settings > Environment Variables** (and your local `apps/dashboard/.env` if running `vercel dev`). **Do NOT add a `VITE_` prefix:**
```bash
ADMIN_UID="your_firebase_auth_admin_uid"
ADMIN_SECURITY_KEY="your_strong_random_security_key"
FIREBASE_PROJECT_ID="your_project_id"
FIREBASE_CLIENT_EMAIL="firebase-adminsdk-xxxxx@your_project_id.iam.gserviceaccount.com"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```
4. **If upgrading from the old setup:** Once the new Vercel deployment and rules are live and verified, manually **delete the `adminSecurityKey` collection** from Firestore.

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

For the full dashboard sign-in flow, run `vercel dev` for the configured dashboard project from `apps/dashboard`, or open its Vercel deployment. The plain Vite dashboard server serves the UI. The sign-in flow also needs the `/api/verify-mfa` function. [Vercel local development](https://vercel.com/docs/cli/dev)

### Build Both Apps

```bash
pnpm run build
```

---

## 📖 Usage Instructions

1. **Sign In.** Use your Firebase email and password, then enter the configured security key.
2. **Publish Content.** Open **Content Management**, edit your portfolio data, and select **Save Configuration**.
3. **Check Traffic.** Open the portfolio in another tab, then check **Recent Visitors** for the recorded visit or **Analytics Dashboard** for totals. For a source check, open a deployed portfolio URL with a tag such as `?utm_source=linkedin`. Localhost visits appear as **Local Testing** and are excluded from the source chart.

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

- **Attribution.** If you use, modify, or distribute this software, credit Yash RK Mishra and link to the [original GitHub repository](https://github.com/YashMishra0101/Portfolio-Website-With-Analytics-Dashboard) in your README, documentation, About page, or credits, as required by the [license](LICENSE).

**Forking for your own portfolio.** Use your own Firebase project and replace the original author's personal information, including bundled defaults and personal media, before deploying. Use **Content Management** to publish your own profile, projects, links, and GitHub settings.

Read the [full license](LICENSE) before using or distributing this project.

<br/>

<div align="center">

### Built by [Yash RK Mishra](https://github.com/YashMishra0101) with AI tools 👨‍💻

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/yash-mishra-356280223/)
[![X](https://img.shields.io/badge/X-000000?style=for-the-badge&logo=x&logoColor=white)](https://x.com/YashRKMishra1)

</div>
