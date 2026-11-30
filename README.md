# SevaBol (சேவாபோல் • सेवाबोल)

Voice-first public services prototype for the **India Runs on Voice** hackathon (Scaler × Wispr Flow, Round 2).

SevaBol helps residents in Tamil Nadu with low or mother-tongue-only literacy—daily-wage workers, farmers, elderly pensioners, and homemakers—check and pay TANGEDCO electricity bills, check e-Sevai government certificate status, and report power cuts **just by speaking** in **Tamil (தமிழ்)**, **Hindi (हिन्दी)**, **English**, or **Tanglish / Hinglish** code-mixed speech.

---

## Run with Docker

No API keys, no `.env` file, and no backend are required:

```bash
docker compose up --build
```

Then open `http://localhost:3000` (or `http://localhost:3000/?demo=1` for typed/chip demo mode). On subsequent runs without code changes, `docker compose up` works directly.

- **Base path handling**: `vite.config.ts` and `scripts/inject-sw-assets.mjs` read `VITE_BASE` at build time (normalizing the trailing slash). GitHub Pages builds use the default `/sevabol/`, while Docker builds with `VITE_BASE=/` so assets, `sw.js`, and `manifest.webmanifest` are served from `/` on port `3000`.

---

## Key Features

- **Zero API keys, zero backend, zero login (no keys needed)**: Runs 100% client-side in the browser with custom intent detection, multilingual number extraction, and a deterministic dialog state machine (no LLM calls).
- **Voice-first language choice & audio unlock**: On first launch (when no language is saved in `localStorage`), speaks a short multilingual prompt (`தமிழ், ஹிந்தி, அல்லது English - சொல்லுங்கள்`) and runs recognition in the saved or device locale (`ta-IN`/`hi-IN`/`en-IN`, rotating on re-prompt) to pick Tamil, Hindi, or English by voice (or by tapping one of the three buttons, or typing in `?demo=1`). If browser autoplay blocks `speechSynthesis` before a tap, a localized **`Tap to start`** button (`data-testid="tap-to-start"`) unlocks speech and hands-free listening. Returning users skip the picker and can switch languages mid-flow from the top bar (re-asking the current prompt in the chosen language while keeping pending data).
- **Hands-free listening mode**: Automatically plays a short WebAudio beep (~150ms) and starts listening after SevaBol finishes speaking (waiting for utterance `onend` with a proportional safety timeout, or a reading-delay fallback when no TTS voice exists), stops auto-listening on terminal replies or after 2 consecutive silent/`no-speech` rounds, and includes a persisted **Hands-free** toggle plus tap-to-talk / interrupt support.
- **Global navigation, closings & language stability**: Multilingual menu commands (`"menu"`, `"go back"`, `"cancel"`, `"மெனு"`, `"திரும்ப"`, `"मेनू"`, `"वापस"`, etc.) return to the 4-option greeting from any step; mid-flow intent switching lets users jump between flows without expected digits; multilingual closing phrases (`"thank you"`, `"done"`, `"நன்றி"`, `"போதும்"`, `"धन्यवाद"`, `"बस"`, etc.) say goodbye at `greeting` and `anything_else`; and romanized confirmations (`"haan"`, `"aama"`, `"ji"`) never flip the active language.
- **Localized names, copy & timestamps**: Consumer and certificate applicant names render in Tamil script (`nameTa`), Devanagari (`nameHi`), or English across spoken replies, Bill/Receipt/Certificate/Complaint cards, and activity history with localized real local timestamps.
- **End-to-end voice flows**:
  1. **Electricity Bill Status**: Speaks 12-digit consumer number (in words including Hindi 11–99 and Tamil tens, spaced/hyphenated/comma/dot-separated digits, Tamil/Devanagari numerals, `double`/`triple`, context-aware `oh`/`o`/`ஓ`/`ओ`) -> reads back as `3-3-3-3` to confirm (with partial corrections and a 3-try not-found guard showing keypad + bill-check hint) -> speaks bill amount, due date, and paid/unpaid status.
  2. **UPI Bill Payment**: For unpaid bills, asks *"Shall I pay it with UPI?"* -> pays **only** on a clear spoken yes (including `"pay"`, `"pay it"`, `"கட்டு"`, `"கட்டுங்க"`, `"भरो"`, `"भर दो"`, `"कर दो"`, etc.) and re-asks up to 3 times on unclear answers before returning to the menu -> shows mock UPI screen (`~1.5s` auto-complete or instant **Confirm UPI Pay**) -> shows SMS receipt card. *"No"* or 8s silence cancels safely.
  3. **Certificate Status**: Accepts 8-digit application number (`4-4` read-back) or 10-digit Aadhaar-linked mobile (`5-5` read-back) -> confirms -> speaks status in one concise sentence -> shows certificate card (e-Sevai / இ-சேவை / ई-सेवा).
  4. **Power Cut Complaint**: Understands power-cut reports (*"power cut"*, *"current illa"*, *"current poiduchu"*, *"கரண்ட் கட்"*, *"கரண்ட் போச்சு"*, *"மின்சாரம் போச்சு"*, *"बिजली गई"*, *"बिजली चली गई"*, *"शिकायत"*, etc.) -> validates area/locality (known areas or ≥3-letter non-greeting/non-intent text, showing a tappable `data-testid="area-picker"` list after 3 failed tries) -> generates a deterministic ticket (`TN-PC-XXXXX`), speaks natural Tamil/Hindi/English ETA, and renders `data-testid="complaint-card"`.
- **Accessibility & responsive UI**:
  - Persisted **`A+` large-text toggle** (`data-testid="large-text-toggle"`) scaling caption and button text by ~1.3×.
  - Zero horizontal overflow at `320px`, `360px`, and `390px` viewports across `ta`/`hi`/`en` and normal/large text, with `>= 40px` touch targets, verified WCAG AA colour contrast (`npm run test:a11y`), `aria-live="polite"` captions, `role="status"` listening state, `role="alert"` error banners, localized `aria-label`s on every button, and high-contrast focus rings.
- **Robust mic error handling & fallbacks**:
  - Maps speech recognition errors (`not-allowed`, `no-speech`, `audio-capture`, `network`, `aborted`, `not-supported`) to clear icon-led banners (`data-testid="mic-error"`) in Tamil, Hindi, and English with spoken alerts, lock-icon/retry guidance, Chrome recommendation for unsupported browsers, and automatic text-input + numeric keypad fallbacks.
  - Large high-contrast captions for both user speech and SevaBol replies, plus a replay-speaker button.
  - 8-second silence detection (repeats question once, or cancels payment confirmation).
  - Big numeric keypad appears automatically after 3 failed spoken number attempts or 3 not-found results (or during digit entry when mic fails).
- **Installable offline-capable PWA**: Includes web app manifest (`manifest.webmanifest`), generated PNG icons (`192`, `512`, and maskable `512`), and a production service worker (`public/sw.js`, `sevabol-v4-20261130`) that fetches navigations/shell network-first (`cache: 'no-store'`, never runtime-caching query-string URLs) with offline cache fallback, cache-first `/assets/`, and one-time reload on `controllerchange`.
- **Persistent Activity History**: Completed tasks are saved in `localStorage` and shown below the mic dock; clearing history also resets paid consumer state.

---

## Quick Start (Zero Keys Required)

```bash
npm install
npm run dev
```

Open `http://localhost:5173/sevabol/` in your browser.

### Testing Without a Microphone (`?demo=1`)

Append `?demo=1` to the URL:

```text
http://localhost:5173/sevabol/?demo=1
```

This adds:
- A text input bar (`data-testid="demo-input"` + `data-testid="demo-send"`, Enter key supported) on both the language picker and main screen that feeds typed Tamil, Hindi, Tanglish, Hinglish, or English utterances directly into the **exact same** language-detection, intent/number, and dialog pipeline as live speech recognition.
- A compact **"How SevaBol Works"** strip (`data-testid="how-it-works"`) with 3 steps (`Voice / Text` → `Intent & Number Engine` → `Spoken Reply`) and clickable sample phrase chips (`data-testid="sample-chip"`) per language.
- A live **Engine Trace** line (`data-testid="engine-trace"`) below the captions showing the detected intent, extracted digits, and current dialog state from the pure core functions.
- A **Reset demo** button (`data-testid="reset-demo"`) in the header (and automatic fresh paid-state clearing on `?demo=1` page load) to reset history, paid bills, cards, and dialog back to the greeting while preserving the chosen language.

On the mock UPI payment screen (`data-testid="upi-screen"`), payment auto-completes after **~1.5 seconds**, or you can click **`Confirm UPI Pay`** (`data-testid="upi-confirm"`) to complete immediately.

### Build, Unit Tests & Accessibility Check

```bash
npm run build
npx vitest run
npm run test:a11y
```

### End-to-End Tests (Playwright)

Install the Chromium browser binary once, then build and run the Playwright suite (uses `vite preview`, or set `PLAYWRIGHT_BASE_URL` to test a deployed URL):

```bash
npx playwright install chromium
npm run build
npm run e2e
# or
npm run test:e2e
```

---

## Browser Support

- **Best experience**: **Google Chrome** on Desktop or **Android Chrome** (full Web Speech API `SpeechRecognition` + `speechSynthesis` support for `ta-IN`, `hi-IN`, `en-IN`, plus PWA installability).
- **Other browsers** (Firefox / Safari / headless browsers without Web Speech API or local `ta-IN`/`hi-IN` TTS voices): SevaBol displays an unsupported-browser Chrome banner and unavailable-voice notice, keeps large readable captions, automatically exposes the text input + numeric keypad fallback, and supports `?demo=1` text mode.

---

## Architecture

| Module | Responsibility |
| --- | --- |
| [`src/core/langDetect.ts`](src/core/langDetect.ts) | Pure multilingual language-choice detector for Tamil, Hindi, and English across Tamil/Devanagari/Latin scripts |
| [`src/core/intent.ts`](src/core/intent.ts) | Multilingual keyword/phrase intent detector (`bill_status`, `bill_pay`, `certificate_status`, `complaint`, `yes`, `no`, `unknown`) + script/code-mix language detector (`detectSpokenLang`) |
| [`src/core/complaint.ts`](src/core/complaint.ts) | Multilingual locality matcher (Anna Nagar, T. Nagar, Adyar, Madurai, Coimbatore + free-text fallback) and deterministic `TN-PC-XXXXX` complaint ticket generator |
| [`src/core/numbers.ts`](src/core/numbers.ts) | Extracts digits from Tamil/Hindi/English number words, Tanglish/Hinglish, Tamil/Hindi `double`/`triple`, context-aware `oh`/`o`/`ஓ`/`ओ`, native Unicode digits (`௦-௯`, `०-९`), spaced/punctuated digits, and parses partial digit corrections (`last four`/`first three`) |
| [`src/core/dialog.ts`](src/core/dialog.ts) | Pure deterministic state machine `(state, utterance, lang) -> { state, reply, ui, expectsAnswer }`, plus 8s silence handling and keypad submission |
| [`src/core/strings.ts`](src/core/strings.ts) | Concise localized prompts, confirmations, mic error mappings/copy, name/date/certificate/complaint localizers, and UI labels in `ta`, `hi`, and `en` |
| [`src/speech/`](src/speech/stt.ts) | Thin wrappers over `SpeechRecognition` (`stt.ts`), `speechSynthesis` with reading-delay fallback (`tts.ts`), and WebAudio listen beep (`audio.ts`) |
| [`src/data/`](src/data/consumers.json) | Mock JSON datasets with localized Tamil and Hindi names (pending official TANGEDCO / e-Sevai API integration) |
| [`scripts/`](scripts/generate-icons.mjs) | Dependency-free PNG icon generator (`generate-icons.mjs`), post-build SW precache injector (`inject-sw-assets.mjs`), and WCAG AA contrast checker (`check-contrast.mjs`) |
| [`e2e/`](e2e/sevabol.spec.ts) | Playwright specs with scriptable `SpeechRecognition` and `speechSynthesis` mocks plus PWA offline reload checks |

---

## Mock Data (For Judges & Demo Testing)

> **Note**: All records below are **mock data** pending official **TANGEDCO** and **Tamil Nadu e-Sevai** API access.

### Electricity Consumers (`src/data/consumers.json`)

| Consumer Number | Name | Amount | Due Date | Initial Status |
| --- | --- | --- | --- | --- |
| `041234567890` | Ravi Kumar | ₹640 | 5 December | Unpaid |
| `059876543210` | Lakshmi Sundaram | ₹420 | 28 November | Paid |
| `012233445566` | Murugan Velu | ₹1180 | 10 December | Unpaid |
| `078112233445` | Meena Devi | ₹310 | 12 December | Unpaid |
| `031020304050` | Karthik Raja | ₹890 | 20 November | Paid |

### Certificate Applications (`src/data/certificates.json`)

| Application Number | Aadhaar Mobile | Applicant | Certificate Type | Status |
| --- | --- | --- | --- | --- |
| `20260101` | `9840123456` | Ravi Kumar | Income Certificate | Approved |
| `20260202` | `9443210987` | Lakshmi Sundaram | Community Certificate | Pending |
| `20260303` | `9789011223` | Murugan Velu | Nativity Certificate | Ready |
| `20260404` | `9841556677` | Meena Devi | Senior Citizen Certificate | Approved |
| `20260505` | `9003112233` | Karthik Raja | First Graduate Certificate | Pending |
