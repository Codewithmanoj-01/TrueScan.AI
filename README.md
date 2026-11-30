# TrueScan.AI — AI-Based Fake News Detection System

A full-stack web application for automated news credibility screening and editorial verification, featuring a clean, authoritative, Wikipedia-inspired encyclopedia interface and Google Gemini AI analysis with live Google Search grounding.

## Features

- **Wikipedia-Inspired Editorial Design**: Crisp `#FFFFFF` reading canvas, `#F8F9FA` navigation sidebar and right-hand Verification Infoboxes, classic serif headings paired with sans-serif body typography, `wikitable` archives, and traditional `#3366CC` links.
- **Role-Based Authentication (`/login` & `/register`)**:
  - Dedicated Sign In and Registration pages (`Full Name`, `Email`, `Password`, `Confirm Password`) with `crypto.scryptSync` password hashing and HMAC-SHA256 bearer tokens.
  - Supports **General User** and **Administrator** roles, plus one-click **Demo User** and **Demo Admin** sign-in options for quick evaluation.
- **News Submission & Validation**:
  - Headline (max 200 chars) and article content (max 4,000 chars) with live character counters, optional Source URL/Publisher, and Category selector (`General`, `Politics`, `Technology`, `Health`, `Education`, `Entertainment`, `Business`, `Science`).
  - Inline validation rejecting empty or whitespace-only inputs.
  - Three one-click sample article loaders (`Likely Real`, `Likely Fake`, `Suspicious`).
- **Gemini AI Verification & Google Search Grounding**:
  - Uses `@google/genai` (`gemini-2.5-flash`) with `tools: [{ googleSearch: {} }]` enabled when `GEMINI_API_KEY` is active so live claims are checked against real-time web sources.
  - Returns a three-tier classification (**Likely Real**, **Likely Fake**, or **Suspicious**), confidence percentages summing to 100%, key linguistic/credibility indicators, preprocessing statistics (word count, cleaned tokens, detected tone), and grounded web source citations/URLs.
  - Includes an offline linguistic heuristic fallback if no `GEMINI_API_KEY` is configured.
- **Verification Dossier & Export**:
  - Encyclopedia-style dossier with Table of Contents jump box, right-aligned Verification Infobox, ethical AI disclaimer banner, grounded citation links, printable layout, and `.txt` Verification Report download.
- **Searchable & Filterable Detection History**:
  - Persistent archive table searchable by keyword, title, source, or record ID (`TS-YYYY-NNNN`) and filterable by Category, Classification Result, and Date range.
- **Administrator Portal**:
  - Summary KPI cards, SVG donut chart (classification breakdown), horizontal category distribution bars, user active/inactive toggling, record deletion, and optional runtime Gemini API key configuration.
- **Local Persistence**:
  - Users and detection history persist to a local SQLite database (`data/truescan.db` via Node's built-in `node:sqlite`), automatically seeded on first run and excluded from Git via `.gitignore`.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Lucide Icons, custom CSS
- **Backend**: Node.js (v24+), Express 4, `node:sqlite` (`DatabaseSync`)
- **AI / Grounding**: `@google/genai` (`gemini-2.5-flash` with Google Search grounding)

## Project Structure

```text
├── index.html
├── public/
│   └── favicon.svg
├── server/
│   ├── db.js                          # SQLite schema & migrations (data/truescan.db)
│   ├── index.js                       # Express app & static SPA server
│   ├── seed.js                        # Initial demo accounts, samples & seed history
│   ├── middleware/auth.js             # Password hashing & HMAC token auth guards
│   ├── routes/
│   │   ├── admin.js                   # Stats, user status toggle, record deletion
│   │   ├── articles.js                # Submission, analysis, history & samples
│   │   └── auth.js                    # Register, login, demo login, logout
│   └── services/
│       └── GeminiAnalysisService.js   # Preprocessing, Gemini + googleSearch grounding
└── src/
    ├── App.tsx                        # Client routing (/, /login, /register, etc.)
    ├── components/
    │   ├── AdminDashboard.tsx
    │   ├── Auth.tsx
    │   ├── ClassificationBadge.tsx
    │   ├── DetectionHistory.tsx
    │   ├── DetectionResultView.tsx
    │   ├── Header.tsx
    │   ├── NewsSubmission.tsx
    │   ├── ResultInfobox.tsx
    │   ├── SampleArticles.tsx
    │   ├── Sidebar.tsx
    │   └── VerificationGuidelines.tsx
    ├── services/
    │   ├── api.ts
    │   └── GeminiAnalysisService.ts
    ├── styles/wikipedia.css
    └── types/index.ts
```

## Setup & Running Locally

### Prerequisites
- **Node.js v22.5+ / v24+** (uses built-in `node:sqlite`)
- **npm**

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and add your Gemini API key (optional; without a key, the local heuristic fallback engine runs automatically):
```bash
cp .env.example .env
```
Edit `.env`:
```env
GEMINI_API_KEY=your_gemini_api_key_here
PORT=3001
SESSION_SECRET=change-this-to-a-random-secret
```

### 3. Build & Run (Production)
```bash
npm run build
npm start
```
The app will be available at `http://localhost:3001`.

### Development Mode
Run both the Express API server (`:3001`) and Vite dev server (`:5173`) concurrently:
```bash
npm run dev
```

### Demo Accounts
For quick presentation and testing on `/login`:
- **Demo User**: `user@truescan.ai` (or click **Demo User**)
- **Demo Admin**: `admin@truescan.ai` (or click **Demo Admin**)
