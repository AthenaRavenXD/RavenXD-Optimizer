<div align="center">

<img src="public/assets/aistudio/IMG_20261109_232825_12f6f1f8.png" alt="RavenXD Optimizer emblem" width="180" />

# RAVENXD OPTIMIZER

### PLAY SMART. TEST YOUR TOUCH. OWN YOUR SETUP.

A mobile-first gaming utility built for touch diagnostics, reflex practice, custom profiles, and a focused gaming experience.

<br/>

[![Version](https://img.shields.io/badge/version-2.1.0-8b5cf6?style=for-the-badge)](package.json)
[![React](https://img.shields.io/badge/React-19-61dafb?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5+-3178c6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PWA](https://img.shields.io/badge/PWA-Ready-7c3aed?style=for-the-badge&logo=pwa&logoColor=white)](https://web.dev/explore/progressive-web-apps)

<br/>

**Designed for mobile. Built around transparency. Made to keep improving.**

</div>

---

## THE RAVEN EXPERIENCE

RavenXD Optimizer brings practical touch-testing tools, customizable gaming profiles, and a responsive dashboard together in one mobile-friendly app.

It is designed to help players explore their device's browser-level touch interaction, practice reaction timing, organize game-specific preferences, and keep their settings backed up.

> **A note on honesty:** RavenXD includes both functional browser features and simulated performance telemetry. Simulated CPU, RAM, FPS, temperature, and network values are visual estimates for the app experience, not measurements from Android system services. The app does not promise to increase hardware performance.

## SCREEN GALLERY

*Updated app screenshots will be added here soon.*

## CORE FEATURES

<table>
<tr>
<td width="50%" valign="top">

### TOUCH LAB
- Multi-touch and pointer tracking
- Tap-speed test
- Swipe-velocity measurement
- Timed reflex target practice
- Saved test history

</td>
<td width="50%" valign="top">

### CUSTOM PROFILES
- Create and manage profiles
- Per-game configuration
- Sensitivity and pointer preferences
- Preset selection
- Local profile persistence

</td>
</tr>
<tr>
<td width="50%" valign="top">

### GAMING DASHBOARD
- Responsive mobile interface
- Visual performance dashboard
- Gaming modes and preferences
- In-app floating HUD
- Night Gaming Mode

</td>
<td width="50%" valign="top">

### BACKUP & PWA
- Export settings to JSON
- Restore local backups
- Installable PWA experience
- Service Worker asset caching
- Offline app-shell support

</td>
</tr>
</table>

## FUNCTIONALITY, WITHOUT THE HYPE

RavenXD separates features that interact with real browser capabilities from visual simulations.

| Capability | Current behavior |
|:--|:--|
| Multi-touch diagnostics | Real browser pointer-event tracking |
| Tap and swipe tests | Measured from user interaction and elapsed time |
| Reflex practice | Interactive timed in-app exercise |
| Profiles and preferences | Saved locally in browser storage |
| Backup and restore | JSON export/import |
| Vibration feedback | Uses browser vibration support where available |
| CPU, RAM, FPS and temperature cards | Simulated dashboard telemetry |
| Boost and emergency-fix feedback | UI-level simulation, not Android system optimization |
| Ping and DNS panels | Preset-based visual estimates, not live network diagnostics |
| Floating HUD | Displayed inside the RavenXD app, not over other apps |

**Platform boundary:** A standard browser/PWA cannot independently change Android CPU/GPU governors, system pointer speed, hardware touch sampling, other apps' memory, or device-wide DNS routing. RavenXD does not modify third-party game files or memory.

## TECHNOLOGY STACK

<div align="center">

[![Tech Stack](https://skillicons.dev/icons?i=react,typescript,vite,tailwind,html,css,capacitor,git,github&perline=5)](https://skillicons.dev)

</div>

| Layer | Technology |
|:--|:--|
| UI framework | React 19 |
| Language | TypeScript |
| Build system | Vite |
| Styling | Tailwind CSS |
| Icons & motion | Lucide React, Motion |
| Visual effects | Canvas Confetti |
| Local persistence | Browser localStorage |
| PWA | Web App Manifest + Service Worker |
| Native bridge dependencies | Capacitor 7 |

## PROJECT STRUCTURE

```text
RavenXD-Optimizer/
├── public/
│   ├── assets/aistudio/     # App artwork and screen captures
│   ├── manifest.json        # PWA manifest
│   └── sw.js                # Service Worker and offline caching
├── src/
│   ├── components/          # App interface and feature components
│   ├── hooks/               # Reusable React hooks
│   ├── types/               # TypeScript types
│   ├── utils/               # Storage, calculations and helpers
│   ├── App.tsx              # Main application state and layout
│   ├── index.css            # Global styles
│   └── main.tsx             # Application entry point
├── capacitor.config.json
├── index.html
├── package.json
└── vite.config.ts
```

## RUN LOCALLY

### Requirements
- Node.js 20 or newer
- npm (or Bun)

### Setup

```bash
# Clone the repository
git clone https://github.com/Athena-Prime-Git/RavenXD-Optimizer.git

# Enter the project folder
cd RavenXD-Optimizer

# Install dependencies
npm install

# Start the development server
npm run dev
```

### Useful commands

```bash
# TypeScript validation
npm run lint

# Production build
npm run build

# Preview the production build
npm run preview
```

## PWA INSTALLATION

1. Open the deployed HTTPS app URL in a supported browser.
2. Open the browser menu or use the app's installation prompt when available.
3. Choose **Install app** or **Add to Home screen**.
4. Launch RavenXD from your home screen.

Offline availability depends on the app shell and assets having been cached successfully during a previous online visit. Some external resources may remain unavailable without an internet connection.

## PRIVACY & DATA

- Profiles, preferences, and test history are stored locally in browser storage.
- The app provides JSON backup and restore for supported local data.
- Keep exported backup files somewhere private and secure.
- Browser storage can be cleared by the user or the operating system.
- The Android hardware identifier is a SHA-256 digest; the raw Android ID is not exposed to the web layer.

## ACCOUNT & PRO SETUP

- Without Supabase settings, email sign-in and the device trial run in local sandbox mode; sandbox state is stored on-device and is not a server-enforced entitlement.
- To enable Google/Facebook/email authentication and enforce the once-per-device trial, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then apply the SQL migration in `supabase/migrations/` to the Supabase project. Configure Google and Facebook OAuth providers in Supabase Auth.
- Grant Pro membership only after verifying a purchase by updating `public.ravenxd_memberships` from a trusted administrative process. A TON transaction hash submitted in the app is not payment verification and does not unlock Pro by itself.
- Set `VITE_TON_WALLET_ADDRESS` (also available as the `VITE_TON_WALLET_ADDRESS` GitHub Actions secret) to enable the non-Iran Tonkeeper transfer flow. Iran storefront checkout currently displays IRR pricing and requires a payment-provider integration.

## ROADMAP

RavenXD is an evolving project. Areas of continued development include:

- More reliable cross-device touch testing
- Clearer separation of live measurements and estimated values
- Improved accessibility and responsive layouts
- Better profile and backup management
- Responsible Android integration using supported platform APIs

## CONTRIBUTING

Ideas, bug reports, and constructive feedback are welcome. If you find an issue, please include:
- Device and operating-system version
- Browser and app version
- Steps to reproduce the issue
- Screenshots or logs when relevant

Please avoid sharing passwords, API keys, personal information, or private account data in public issues.

## PROJECT PRINCIPLES

**Transparency. Compatibility. Responsible development.**

RavenXD is intended to be useful across a broad range of devices, without requiring root access or tampering with third-party games. Features should be described according to what they actually do, not what a dashboard animation might suggest.

---

<div align="center">

### 🦅 RAVENXD OPTIMIZER

**TEST YOUR TOUCH. TUNE YOUR EXPERIENCE.**

Built by **Athena Raven XD**

[![Repository](https://img.shields.io/badge/GitHub-Explore%20Repository-181717?style=for-the-badge&logo=github)](https://github.com/Athena-Prime-Git/RavenXD-Optimizer)

<sub>Independent project · Built to learn, tested to improve.</sub>

</div>
