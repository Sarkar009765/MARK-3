# 🌌 DevFlow AI Notebook (Powered by Aura Pro AI)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Engine: Gemini 3.5](https://img.shields.io/badge/Engine-Google%20Gemini%203.5-orange.svg)](https://deepmind.google/technologies/gemini/)
[![Database: Firebase](https://img.shields.io/badge/Database-Firestore--Active-yellow.svg)](https://firebase.google.com/)

An elite, high-performance, developer-focused AI Notebook & workspace dashboard. Designed with a custom-engineered dark cosmic visual palette, it combines full-scale markdown logging with **Aura Pro AI**, a professional software engineering companion that "reads" your workspace to deliver contextual answers, code reviews, and architectural advice.

---

## 📸 Interactive Workspace Preview

Below is a futuristic visualization of the active dashboard, highlighting the multi-note workspace, live telemetry parameters, and the conversational companion console:

![DevFlow Dev Dashboard Preview](src/assets/images/dashboard_preview_1779396755760.png)

---

## ⚡ Core Pillars & Capabilities

### 🧠 1. Aura Pro AI Engine
Aura Pro AI operates at an elite, human-equivalent engineering competency level. Instead of dry, mechanical responses, it provides comprehensive, production-ready code blocks, multi-step structural blueprints, and context-informed suggestions.
*   **Workspace Reading Eye:** Automatically ingests currently open notebooks, files, and templates to render customized code transformations.
*   **Contextual Task Extraction:** Reads note streams, extracting checklists (e.g., `- [ ] action item`) dynamically into your action items column.

### 🔑 2. Dynamic, Decoupled API Key System (_New!_)
No developer wants their API quotas rate-limited. We have designed a highly dynamic, robust **Personal Key Configurator** so users can bring their own credentials instantly.
*   **Setting Option Panel:** Visit the "System Settings" to plug in your private personal key. It parses immediately into secure browser-encrypted storage.
*   **Free & Paid Tier Compatibility:** Explicitly toggle between the standard **Free Tier** or high-capacity **Paid Premium Tier** to optimize request pacing.
*   **Workspace Default Fallback:** If blank, the applet automatically falls back gracefully to standard workspace credential proxies.
*   **Connection Test Diagnostics:** Includes a physical "Test Connection" trigger that verifies latency, validity, and API handshake directly with Google GenAI.

### 📊 3. High-Fidelity Developer Dashboard
*   **Simulation Metrics:** Monitor simulated GPU active loads, compiler threads, and cache refresh rates.
*   **System Activity Stream:** Log live events, note modifications, custom key changes, and active telemetry updates.
*   **Firestore Sync Engine:** Persistent real-time server synchronizations for projects, milestones, notebooks, and checklists.

---

## 🛠️ Architecture Stack

*   **Frontend:** [React 18+](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) + [Vite](https://vitejs.dev/)
*   **Animations:** [Framer Motion](https://www.framer.com/motion/) for fluid tactile layouts
*   **Styles:** [Tailwind CSS Custom Dark Cosmic Theme](https://tailwindcss.com/)
*   **AI Protocol:** [@google/genai](https://www.npmjs.com/package/@google/genai) SDK
*   **Backend Support:** [Express](https://expressjs.com/) & [tsx/esbuild Node bundles](https://esbuild.github.io/) (Ready for production)
*   **Database:** [Firebase Web SDK](https://firebase.google.com/) for FireStore

---

## 🚀 Easy Quickstart & Installation

To run this workspace locally on your system, follow these steps:

### 1. Clone & Download Dependencies
Install all required modules from the `package.json` descriptor:
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to a new `.env` file at the root:
```bash
cp .env.example .env
```
Fill in the fallback keys (such as `GEMINI_API_KEY` or your Firebase parameters if using standard workspace sharing):
```env
GEMINI_API_KEY=your_main_secret_api_key_here
```

### 3. Start the High-Performance Dev Server
Run the local server on the default ingress port:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to inspect the workspace!

### 4. Build & Production Start
Compile your frontend assets and combine the backend bundle using the self-contained production bundle commands:
```bash
npm run build
npm start
```

---

## 🔐 Privacy & Security Best Practices
Your API keys are of the utmost value. We ensure maximum system isolation:
1. **Zero-Session Server Tracking:** Custom user API keys inputted in UI settings do NOT persist on the Express backend server filesystem. They are transmitted directly inside ephemeral HTTP header boundaries (`x-gemini-key`) on a per-request basis.
2. **Local Caching:** Your keys stay encrypted locally inside your standard browser sandbox (`localStorage`). They are never shared publicly or exposed to third parties.

---

*Curated with 💙 by the DevFlow AI Development Team.*
