# SevaBol (சேவாபோல் • सेवाबोल)

Voice-first public services prototype for the **India Runs on Voice** hackathon (Scaler × Wispr Flow, Round 2).

SevaBol helps residents in Tamil Nadu with low or mother-tongue-only literacy—daily-wage workers, farmers, elderly pensioners, and homemakers—check and pay TANGEDCO electricity bills and check e-Sevai government certificate status **just by speaking** in **Tamil (தமிழ்)**, **Hindi (हिन्दी)**, **English**, or **Tanglish / Hinglish** code-mixed speech.

---

## Key Features

- **Zero API keys, zero backend, zero login**: Runs 100% client-side in the browser with custom intent detection, multilingual number extraction, and a deterministic dialog state machine (no LLM calls).
- **First-launch native language picker**: `தமிழ்`, `हिन्दी`, `English` with clear icons and high-contrast phone-first UI.
- **End-to-end voice flows**:
  1. **Electricity Bill Status**: Speaks 12-digit consumer number (in words, digits, double/triple, or mixed) -> reads back in groups of 3 to confirm -> speaks bill amount, due date, and paid/unpaid status.
  2. **UPI Bill Payment**: For unpaid bills, asks *"Shall I pay it with UPI?"* -> pays **only** on a clear spoken yes -> shows mock UPI screen (`~1.5s` auto-complete or instant **Confirm UPI Pay** button) -> shows SMS receipt card. *"No"* or 8s silence cancels safely.
  3. **Certificate Status**: Accepts 8-digit application number or 10-digit Aadhaar-linked mobile -> reads back to confirm -> speaks status in one concise sentence -> shows certificate card.
- **Accessibility fallbacks**:
  - Large high-contrast captions for both user speech and SevaBol replies, plus a replay-speaker button.
  - Voice-unavailable indicator when a device lacks Tamil/Hindi TTS voices.
  - 8-second silence detection (repeats question once, or cancels payment confirmation).
  - Big numeric keypad appears automatically after 2 failed spoken number attempts.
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

This adds a text input bar (`data-testid="demo-input"` + `data-testid="demo-send"`, Enter key supported) that feeds typed Tamil, Hindi, Tanglish, Hinglish, or English utterances directly into the **exact same** intent/number/dialog pipeline as live speech recognition.

On the mock UPI payment screen (`data-testid="upi-screen"`), payment auto-completes after **~1.5 seconds**, or you can click **`Confirm UPI Pay`** (`data-testid="upi-confirm"`) to complete immediately.

### Build & Test

```bash
npm run build
npx vitest run
```

---

## Browser Support

- **Best experience**: **Google Chrome** on Desktop or **Android Chrome** (full Web Speech API `SpeechRecognition` + `speechSynthesis` support for `ta-IN`, `hi-IN`, `en-IN`).
- **Other browsers** (Firefox / Safari / headless browsers without Web Speech API or local `ta-IN`/`hi-IN` TTS voices): SevaBol gracefully displays an unavailable-voice notice, keeps large readable captions, offers the `?demo=1` text mode, and triggers the numeric keypad after 2 failed number attempts.

---

## Architecture

| Module | Responsibility |
| --- | --- |
| [`src/core/intent.ts`](src/core/intent.ts) | Multilingual keyword/phrase intent detector (`bill_status`, `bill_pay`, `certificate_status`, `yes`, `no`, `unknown`) + script/code-mix language detector (`detectSpokenLang`) |
| [`src/core/numbers.ts`](src/core/numbers.ts) | Extracts digits from Tamil script (`ஒன்று`/`ஒண்ணு`…), Tanglish (`onnu`/`rendu`…), Hindi Devanagari (`एक`/`दो`…), Hinglish (`ek`/`do`/`teen`…), English (`double`/`triple`, tens), native Unicode digits (`௦-௯`, `०-९`), and mixed utterances; formats digits in groups of 3 |
| [`src/core/dialog.ts`](src/core/dialog.ts) | Pure deterministic state machine `(state, utterance, lang) -> { state, reply, ui }`, plus 8s silence handling and keypad submission |
| [`src/core/strings.ts`](src/core/strings.ts) | Concise (<15-word) localized prompts, confirmations, and UI labels in `ta`, `hi`, and `en` |
| [`src/speech/`](src/speech/stt.ts) | Thin wrappers over `SpeechRecognition` (`stt.ts`) and `speechSynthesis` (`tts.ts`) |
| [`src/data/`](src/data/consumers.json) | Mock JSON datasets (pending official TANGEDCO / e-Sevai API integration) |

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
