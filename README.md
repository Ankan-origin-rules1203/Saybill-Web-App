# SayBill — Voice-First Kirana Billing & Udhaar Assistant

SayBill is a multilingual, offline-first shop management web app built for Indian kirana store owners. Speak or type naturally in **Hinglish, Hindi (हिन्दी), or Bengali (বাংলা)** to create multi-item bills, record udhaar (credit), handle split payments, track inventory, and share real WhatsApp/UPI receipts.

## Quick Start (Docker — Recommended)

No API keys or `.env` file are required. SayBill runs out-of-the-box using its built-in local voice parser.

```bash
docker compose up --build
```

Open **[http://localhost:3000](http://localhost:3000)** in **Chrome or Edge** for live voice input *(browsers without Web Speech API support automatically fall back to typing and 1-tap sample commands)*.

To stop the container:
```bash
docker compose down
```

## Architecture Flow

```text
Voice Input (Web Speech API / Text Input)
   │
   ▼
Multilingual Normalization (Indic digits ०-९ / ০-৯, spoken numbers, fractional units, phonetic aliases)
   │
   ▼
Local Offline Parser (~2.76 ms avg, 0 API keys)  ──[optional]──▶  Gemini 2.5 Flash Fallback
   │
   ▼
React State Store + Guardrailed Math + 1-Tap / Voice Undo Stack
   │
   ▼
Browser LocalStorage + Dynamic UPI QR (qrcode.react), WhatsApp (wa.me) & CSV Export
```

## Why SayBill? (30-Second Comparison)

| Solution | Billing & Udhaar Speed | Offline & Code-Mixed Voice | Receipts, Stock & Safety |
| :--- | :--- | :--- | :--- |
| **Manual Register** | Slow handwritten entry during rush hours | No voice; manual calculation errors | No auto-stock alerts, no WhatsApp/UPI QR, no undo |
| **Khatabook** | Tap-heavy forms; manual item & amount typing | No offline code-mixed Hinglish/Hindi/Bengali billing | Good udhaar ledger, but not voice-first itemized billing |
| **SayBill** | **~2.76 ms** local parse; 1-sentence multi-item bills | **Offline-first** Hinglish, Hindi & Bengali (fractions & split pay) | Auto-stock deduction, **1-tap/voice Undo**, live **UPI QR**, **wa.me** & **Dukaan Band** |

## Key Features
- **Instant Multilingual UI & Voice:** 1-tap `EN | हिं | বাং` switcher right above the command bar (plus first-launch language picker) for **English/Hinglish**, **Hindi**, and **Bengali**, with spoken TTS confirmations.
- **Offline-First Indian Parser:** Runs locally with zero API keys; handles comma-free multi-item bills, Indian fractional units (`aadha`/`आधा`/`আধা`, `paav`/`पाव`/`পোয়া`, `dedh`/`डेढ़`/`দেড়`, `dhai`/`ढाई`/`আড়াই`), and split cash/UPI + udhaar payments. Optional Gemini API key supported in **Settings (⚙️)**.
- **Error-Proof State & Undo:** 5-second 1-tap **Undo** toast + voice undo (`"undo"`, `"galti"`, `"ভুল হয়েছে"`), non-negative stock clamping, overpayment handling, and persistent `localStorage` with a 1-click **Reset Demo Data** option.
- **Real UPI QR & WhatsApp Flows:** Generates scannable dynamic UPI QR codes (`upi://pay?...`) via `qrcode.react`, opens pre-filled localized `wa.me` links for customer bills/udhaar reminders and wholesaler low-stock restock lists.
- **Dukaan Band (End-of-Day Summary):** One-tap closing card summarizing Cash, UPI, new Udhaar, and recovered Udhaar with WhatsApp share and CSV export.

## Sample Commands to Try
- **Multi-Item + Split Pay (Hinglish):** `"Ramesh uncle 2 kg sugar, 50 cash diya, baaki udhaar"`
- **Fractional Units (Hindi):** `"सुनीता दीदी डेढ़ लीटर सरसों तेल और आधा किलो चीनी"`
- **Udhaar + Voice Confirm (Bengali):** `"রমেশ কাকু ২০০ টাকা ধার"` *(then say `"হ্যাঁ"` to confirm)*
- **Stock & Undo:** `"कौन-कौन से स्टॉक कम है"` · `"Ramesh uncle paid 200 cash"` · `"Galti"` *(undo)*

## Automated Parser Test Suite & Benchmark

Run the 60-utterance multilingual Vitest suite locally (`EN`, `Hinglish`, `Hindi`, and `Bengali` across single-item, comma-free multi-item, fractional units, split payments, udhaar/repayments, low-stock queries, and voice undo):

```bash
npm test
```

Verified local benchmark (`src/utils/voiceParser.spec.ts`):
- **60/60 test cases passed (100.0%)** • **Avg offline parse time: ~2.76 ms** (Vitest suite duration ~373 ms)

## Local Development (Without Docker)
```bash
npm install
npm run dev
```

*(Optional: Copy `.env.example` to `.env` if you want to supply a `VITE_GEMINI_API_KEY` locally.)*