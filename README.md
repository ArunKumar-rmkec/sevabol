# SevaBol (சேவாபோல் • सेवाबोल)

Voice-first public services prototype for the **India Runs on Voice** hackathon (Scaler × Wispr Flow, Round 2).

SevaBol helps residents in Tamil Nadu with low or mother-tongue-only literacy—daily-wage workers, farmers, elderly pensioners, and homemakers—check and pay TANGEDCO electricity bills and check e-Sevai government certificate status **just by speaking** in **Tamil (தமிழ்)**, **Hindi (हिन्दी)**, **English**, or **Tanglish / Hinglish** code-mixed speech.

---

## Key Features

- **Zero API keys, zero backend, zero login (no keys needed)**: Runs 100% client-side in the browser with custom intent detection, multilingual number extraction, and a deterministic dialog state machine (no LLM calls).
- **Voice-first language choice**: On first launch (when no language is saved in `localStorage`), speaks a short multilingual prompt (`தமிழ், ஹிந்தி, அல்லது English - சொல்லுங்கள்`) and listens to pick Tamil, Hindi, or English by voice (or by tapping one of the three buttons, or typing in `?demo=1`). Returning users skip the picker and can switch languages anytime from the top bar.
- **Hands-free listening mode**: Automatically plays a short WebAudio beep (~150ms) and starts listening after SevaBol finishes asking a question (with a reading-delay fallback when TTS voices or `onend` are unavailable), stops auto-listening on terminal replies or after 2 consecutive silent/`no-speech` rounds, and includes a persisted **Hands-free** toggle plus tap-to-talk / interrupt support.
- **Localized names & replies**: Consumer and certificate applicant names render in Tamil script (`nameTa`), Devanagari (`nameHi`), or English across spoken replies, Bill/Receipt/Certificate cards, and activity history.
- **End-to-end voice flows**:
  1. **Electricity Bill Status**: Speaks 12-digit consumer number (in words, digits, double/triple, or mixed) -> reads back in groups of 3 to confirm -> speaks bill amount, due date, and paid/unpaid status.
  2. **UPI Bill Payment**: For unpaid bills, asks *"Shall I pay it with UPI?"* -> pays **only** on a clear spoken yes -> shows mock UPI screen (`~1.5s` auto-complete or instant **Confirm UPI Pay** button) -> shows SMS receipt card. *"No"* or 8s silence cancels safely.
  3. **Certificate Status**: Accepts 8-digit application number or 10-digit Aadhaar-linked mobile -> reads back to confirm -> speaks status in one concise sentence -> shows certificate card.
- **Robust mic error handling & fallbacks**:
  - Maps speech recognition errors (`not-allowed`, `no-speech`, `audio-capture`, `network`, `aborted`, `not-supported`) to clear icon-led banners (`data-testid="mic-error"`) in Tamil, Hindi, and English with spoken alerts, lock-icon/retry guidance, Chrome recommendation for unsupported browsers, and automatic text-input + numeric keypad fallbacks.
  - Large high-contrast captions for both user speech and SevaBol replies, plus a replay-speaker button.
  - 8-second silence detection (repeats question once, or cancels payment confirmation).
  - Big numeric keypad appears automatically after 2 failed spoken number attempts (or during digit entry when mic fails).
- **Installable offline-capable PWA**: Includes web app manifest (`/sevabol/manifest.webmanifest`), generated PNG icons (`192`, `512`, and maskable `512`), and a production service worker (`public/sw.js`) that precaches the app shell and hashed build assets so offline reloads still open the app.
- **Persistent Activity History**: Completed tasks are saved in `localStorage` and shown below the mic dock.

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

This adds a text input bar (`data-testid="demo-input"` + `data-testid="demo-send"`, Enter key supported) on both the language picker and main screen that feeds typed Tamil, Hindi, Tanglish, Hinglish, or English utterances directly into the **exact same** language-detection, intent/number, and dialog pipeline as live speech recognition.

On the mock UPI payment screen (`data-testid="upi-screen"`), payment auto-completes after **~1.5 seconds**, or you can click **`Confirm UPI Pay`** (`data-testid="upi-confirm"`) to complete immediately.

### Build & Unit Tests

```bash
npm run build
npx vitest run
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
| [`src/core/intent.ts`](src/core/intent.ts) | Multilingual keyword/phrase intent detector (`bill_status`, `bill_pay`, `certificate_status`, `yes`, `no`, `unknown`) + script/code-mix language detector (`detectSpokenLang`) |
| [`src/core/numbers.ts`](src/core/numbers.ts) | Extracts digits from Tamil script (`ஒன்று`/`ஒண்ணு`…), Tanglish (`onnu`/`rendu`…), Hindi Devanagari (`एक`/`दो`…), Hinglish (`ek`/`do`/`teen`…), English (`double`/`triple`, tens), native Unicode digits (`௦-௯`, `०-९`), and mixed utterances; formats digits in groups of 3 |
| [`src/core/dialog.ts`](src/core/dialog.ts) | Pure deterministic state machine `(state, utterance, lang) -> { state, reply, ui, expectsAnswer }`, plus 8s silence handling and keypad submission |
| [`src/core/strings.ts`](src/core/strings.ts) | Concise localized prompts, confirmations, mic error mappings/copy, name/date/certificate localizers, and UI labels in `ta`, `hi`, and `en` |
| [`src/speech/`](src/speech/stt.ts) | Thin wrappers over `SpeechRecognition` (`stt.ts`), `speechSynthesis` with reading-delay fallback (`tts.ts`), and WebAudio listen beep (`audio.ts`) |
| [`src/data/`](src/data/consumers.json) | Mock JSON datasets with localized Tamil and Hindi names (pending official TANGEDCO / e-Sevai API integration) |
| [`scripts/`](scripts/generate-icons.mjs) | Dependency-free PNG icon generator (`generate-icons.mjs`) and post-build SW precache injector (`inject-sw-assets.mjs`) |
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
