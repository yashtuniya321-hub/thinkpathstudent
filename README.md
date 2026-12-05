# ThinkPath — Teach, Don't Tell

## Project Description

ThinkPath is an AI learning companion that teaches Binary Search through Socratic reasoning rather than immediate answers. Learners trace a sorted zero-based array using free text or a structured trace builder while an application-controlled state machine enforces a strict three-turn, two-hint, and one-clarification flow. Gemini evaluates natural-language reasoning against the official Concept Card to identify misconceptions and deliver targeted guidance. Once a learner solves the problem or unlocks the worked solution, ThinkPath presents a personalized summary with a Reasoning Fingerprint and an interactive three-step Search Replay.

---

## Setup & Environment Variables

### Prerequisites
- Node.js 20+ and npm
- Google Gemini API key (free tier via Google AI Studio)

### Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
- `GEMINI_API_KEY`: Server-side Gemini API key (never prefix with `VITE_`).
- `GEMINI_MODEL`: Optional Gemini model override (defaults to `gemini-2.5-flash`).
- `SESSION_SECRET`: Optional HMAC-SHA256 signing secret for session tokens.

### Local Commands
```bash
npm install
npm run dev        # Starts Vite + /api/tutor dev middleware on http://127.0.0.1:5173
npm test           # Runs Vitest suite
npm run typecheck  # Runs tsc --noEmit
npm run build      # Runs typecheck + Vite production build to dist/
```

---

## Architecture

- **Frontend (`src/`)**: React + TypeScript + Vite + Tailwind CSS + Framer Motion. Routes between `/` (branded homepage) and `/practice` (two-column Binary Search workspace) using the History API, with a slide-over Concept Card drawer and optional `"Build my trace"` structured input.
- **Serverless API (`api/tutor.ts`)**: Node.js serverless handler accepting `new_run`, `submit_attempt`, and `show_solution`. Validates payloads with Zod and signs `SessionState` with HMAC-SHA256 (`api/_lib/sessionToken.ts`).
- **Server-Only Solution Data (`api/_lib/solutionData.ts`)**: The worked 3-step solution is stored strictly on the server and returned in `state.solutionSteps` only when `solutionUnlocked === true`—never bundled into the frontend.

---

## AI Rubric & Turn Rules

- **Rubric**: Gemini (`api/_lib/geminiTutor.ts`) evaluates reasoning strictly against `OFFICIAL_CONCEPT_CARD` and returns structured JSON (`AIModelOutputSchema`) covering classification, misconceptions, strengths, evidence quote, Reasoning Fingerprint, and next step.
- **Leakage Guard**: Any model-generated hint that mentions `index 5` or all three steps together is rejected and replaced by an app-controlled hint.
- **Turn Rules (`api/_lib/tutorController.ts`)**:
  - Maximum 3 learner turns, 2 progressive hints, and 1 neutral clarification.
  - Every submitted input consumes a turn, including blank, off-topic, and prompt-override attempts.
  - Neutral clarification is permitted only on Turn 1 when essential steps are missing (app-controlled wording, zero clues) and limits the run to 1 hint.
  - Blank, off-topic, and prompt-override attempts receive an app-controlled redirect without charging a hint.
  - **Turn 3 Redirect + Terminal Reveal**: If Turn 3 is blank, off-topic, or a prompt-override attempt, the controller emits a short redirect message first and then reveals the terminal worked solution and summary.
  - Understanding labels: `Demonstrated Understanding` (correct with 0 hints), `Developing` (correct after ≥1 hint), `Getting Started` (worked solution required).

---

## Tests

21 automated tests in `tests/tutorController.test.ts` cover:
- Correct first turn, incorrect then correct, partial/incomplete trace, neutral clarification, and 3-turn exhaustion.
- Show Solution button and plain-text request.
- Blank, off-topic, and prompt-override redirects (including Turn 3 redirect-before-reveal).
- Hint leakage guard, duplicate submission deduplication, fourth-turn blocking, signed token tampering, and full reset.
- Provider timeout, malformed JSON schema failure, quota failure, and structured trace formatting.

---

## Limitations

- Focuses on the official Binary Search practice problem (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31`).
- Stateless HMAC-signed session tokens mean refreshing the browser starts a new run.
- When `GEMINI_API_KEY` is unconfigured or unavailable, the app switches to a clearly labeled rule-based fallback mode.

---

## Deployment

`vercel.json` routes `/api/*` to `api/tutor.ts` and all SPA paths (`/` and `/practice`) to `index.html`. Configure `GEMINI_API_KEY`, `GEMINI_MODEL`, and `SESSION_SECRET` in Vercel Environment Variables before publishing.
