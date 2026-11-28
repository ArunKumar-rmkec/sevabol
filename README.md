# SevaBol

SevaBol is a voice-first way for people in Tamil Nadu to check an electricity bill, pay it, and check a government certificate without typing or reading English. You speak Tamil, Hindi, English, Tanglish, or Hinglish. SevaBol talks back in the language you just used, and the screen shows the same words in large type.

It is a one-screen prototype for the Scaler x Wispr Flow hackathon, Round 2 ("India Runs on Voice"). It is not a full product. One flow works from greeting to receipt.

## Who it is for

Daily-wage workers, farmers, elderly pensioners, and homemakers who are comfortable speaking their mother tongue and are not comfortable with English forms. Consumer numbers can be spoken as digits or as number-words, including mixed languages in one sentence.

## Run it with no keys

Nothing to sign up for. No API key, no `.env`, no backend.

```bash
npm install
npm run dev
```

Open [http://localhost:5173/sevabol/](http://localhost:5173/sevabol/). The Vite base path is `/sevabol/` so the same build deploys to GitHub Pages.

```bash
npm test
npm run build
```

`npm test` runs Vitest on the intent detector and the number extractor, plus the dialog (including "never pay without a clear yes"). `npm run build` typechecks and writes a static `dist/`.

### Try the whole flow without a microphone

Add `?demo=1` (and `?fresh=1` if you want the language picker again):

[http://localhost:5173/sevabol/?demo=1&fresh=1](http://localhost:5173/sevabol/?demo=1&fresh=1)

Type into the box at the bottom. Those utterances go through the same intent, number, and dialog code as the microphone. The mic still pulses while SevaBol is waiting.

| You type | What happens |
| --- | --- |
| `என் மின்சார பில் சொல்லுங்க` | Asks for the 12-digit consumer number, in Tamil |
| `பூஜ்யம் நான்கு இரண்டு ஒன்று ஒன்று எட்டு ஒன்பது பூஜ்யம் மூன்று நான்கு ஐந்து ஆறு` | Reads `042 118 903 456` back |
| `ஆமா` | Bill is ₹640, due 5 December, unpaid |
| `பில் கட்டணும்` | Asks to pay that bill with UPI |
| `ஆமா` | Mock UPI, then a receipt. `இல்லை`, silence, or "maybe" does not pay |
| `आय प्रमाण पत्र का स्टेटस बताओ` | Switches to Hindi and asks for an application number or mobile |
| `नौ आठ चार एक शून्य एक दो तीन चार पांच` | Reads `9841012345` back |
| `हाँ` | Income certificate is approved |

`no` on a read-back asks for that number again. It does not restart the conversation.

## Browser support

Chrome on Android is the best real-voice target. The app uses the Web Speech API:

- `SpeechRecognition` / `webkitSpeechRecognition` with `ta-IN`, `hi-IN`, or `en-IN`
- `speechSynthesis` in the same language

Safari and Firefox often have no recognition, or no Tamil/Hindi voice. The screen still works: captions stay large, and a speaker-off icon (with த, हि, or A) shows when that language has no installed voice. There is no English-only error paragraph. On a machine with no microphone, use `?demo=1`. If recognition is missing or permission is denied, the same text box appears on its own.

The language you pick is remembered on this device. `?fresh=1` shows the picker again.

## What you can say

After the greeting, ask for one thing at a time.

- **Bill:** "என் மின்சார பில் எவ்வளவு", "current bill evlo nu sollunga", "मेरा बिजली का बिल बताओ", "check my electricity bill"
- **Pay:** "பில் கட்டணும்", "bill pay pannunga upi la", "बिल यूपीआई से भर दो", "pay my bill with upi"
- **Certificate:** "வருமான சான்றிதழ் ஸ்டேட்டஸ்", "income certificate check pannunga", "आय प्रमाण पत्र का स्टेटस बताओ"
- **Yes / no:** "ஆமா", "இல்லை", "हाँ", "नहीं", "aama seri", "nahi", "yes", "no"

A consumer number is 12 digits. A certificate lookup takes the 9-digit application number or the 10-digit Aadhaar-linked mobile. Example accounts are listed in `src/data/mock.ts`. Murugan S. (`042118903456`, ₹640, due 5 December, unpaid) and his income certificate (`482910334` / `9841012345`, approved) are the happy path.

## How the voice logic works

No LLM. Three modules in `src/logic/` own the product:

```mermaid
stateDiagram-v2
  [*] --> pick
  pick --> intent: language chosen
  intent --> bill_number: bill or pay
  intent --> cert_number: certificate
  intent --> intent: unclear, offer 3 options
  bill_number --> bill_confirm: 12 digits
  bill_number --> bill_number: miss, up to 2 re-prompts
  bill_number --> keypad: third miss
  bill_confirm --> bill_number: no, ask only that number
  bill_confirm --> pay_confirm: yes, and they asked to pay
  bill_confirm --> more: yes, status only
  pay_confirm --> upi: clear yes
  pay_confirm --> more: no, or a second silence
  upi --> more: mock receipt
  cert_number --> cert_confirm: 9 or 10 digits
  cert_confirm --> more: status in one sentence
  more --> bill_number: anything else, a bill
  more --> cert_number: anything else, a certificate
```

**Intent** (`intent.ts`). Script is checked first (Tamil block, then Devanagari). If the text is Latin, Tanglish particles (`pannunga`, `evlo`, `aama`) and Hinglish particles (`mera`, `batao`, `kar do`) pick the language, so "bill pay pannunga" stays Tamil and "mera bijli bill check karo" stays Hindi. Task words are scored separately from yes/no. "Pay" plus "bill" is payment. Anything that is not a bill, a payment, or a certificate gets the three options, in the language just spoken.

**Numbers** (`numbers.ts`). The extractor walks the utterance and skips ordinary words. It knows digit-words in Tamil (formal and colloquial: ஒன்று / ஒன்னு, இரண்டு / ரெண்டு), Hindi (एक … नौ, plus compounds such as इक्कीस), and English, including code-mixing in one sentence. English tens combine (`twenty three` → 23). Tamil tens combine (`இருபத்தி மூன்று` → 23). `double` / `triple` / இரட்டை / डबल repeat the next digit. Tamil and Devanagari numerals are folded to ASCII. Ambiguous Latin words such as `do` (Hindi 2, English verb) count only when the rest of the line is clearly numeric, so "what do you need" is not the number 2. Leading zeros stay. The read-back shows groups of three (`042 118 903 456`) and speaks the digits one by one so a voice does not turn `042` into "forty-two".

**Dialog** (`dialog.ts`). A pure state machine. Replies are under 15 words except the opening greeting, which introduces the three tasks. One question at a time. The reply language follows the latest utterance; a string of digits does not change it. Two failed attempts to hear a number re-prompt; the third opens a large keypad. Eight seconds of silence repeats the question once. On the payment question, a second silence cancels. UPI opens only for `isClearYes` (yes / ஆமா / हाँ / ok, with no hedge and no "no"). "Maybe", "no", and silence never create a receipt.

Speech in and speech out are browser APIs in `src/speech.ts`. They call `transition()` with the recognized text. The demo box calls that same function.

## Data

Bills and certificates are fictional JSON in `src/data/mock.ts`: 5 TANGEDCO-style consumers (12-digit numbers) and 5 e-Sevai-style applications. This stands in until TANGEDCO and e-Sevai offer an API. Nothing is sent off the device. Paying marks the bill paid only in this browser session.

## GitHub Pages

`.github/workflows/pages.yml` tests, builds, and deploys `dist/` to GitHub Pages on every push to `main`. The site path is `/sevabol/`.

The repository owner has to switch Pages once: **Settings → Pages → Build and deployment → Source → GitHub Actions**. Until that is set, the workflow cannot publish. The optional live URL will be `https://arunkumar-rmkec.github.io/sevabol/`.

## Layout

```
src/logic/intent.ts     what they asked, and in which language
src/logic/numbers.ts    digits from Tamil, Hindi, English, or a mix
src/logic/dialog.ts     the conversation, including the payment rule
src/logic/replies.ts    short lines in three languages
src/data/mock.ts        five bills, five certificates
src/speech.ts           Web Speech in, speech out, missing-voice check
src/App.tsx             one screen: picker, captions, mic, keypad, receipt
```
