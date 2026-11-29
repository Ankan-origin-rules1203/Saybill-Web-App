# SayBill — Voice-First Kirana Billing & Udhaar Assistant

SayBill is a multilingual, voice-first shop management prototype built for Indian kirana store owners. Speak naturally in **Hinglish, Hindi (हिन्दी), or Bengali (বাংলা)** to create bills, record udhaar (credit), log repayments, check low stock, and generate WhatsApp/UPI receipts.

## Architecture Flow

```text
Voice Input (Web Speech API / Text)
   │
   ▼
Multilingual Normalization (Indic digits ०-९ / ০-৯, spoken numbers, fractional units, phonetic aliases)
   │
   ▼
Local Offline Parser (~2.76 ms avg, 0 API keys)  ──[optional]──▶  Gemini 2.5 Flash Fallback
   │
   ▼
React State Store + 1-Tap / Voice Undo Snapshot Stack
   │
   ▼
Browser LocalStorage + Dynamic UPI QR (qrcode.react) & WhatsApp (wa.me)
```

## Why SayBill? (30-Second Comparison)

| Solution | Billing & Udhaar Speed | Offline & Code-Mixed Voice | Receipts, Stock & Safety |
| :--- | :--- | :--- | :--- |
| **Manual Register** | Slow handwritten entry during rush hours | No voice; manual calculation errors | No auto-stock alerts, no WhatsApp/UPI QR, no undo |
| **Khatabook** | Tap-heavy forms; manual item & amount typing | No offline code-mixed Hinglish/Hindi/Bengali billing | Good udhaar ledger, but not voice-first itemized billing |
| **SayBill** | **~2.76 ms** offline parse; 1-sentence multi-item bills | **100% offline-first** Hinglish, Hindi & Bengali (with fractions & split pay) | Auto-stock deduction, **1-tap/voice Undo**, dynamic **UPI QR** & **wa.me** export |

## Quick Start (Docker — Recommended)

No API keys or `.env` file are required. SayBill runs completely out-of-the-box using its built-in offline local voice parser.

```bash
docker compose up --build
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser.

To stop the container:
```bash
docker compose down
```

## Key Features
- **Full Multilingual UI & Voice:** First-launch language picker and Settings switcher for **English/Hinglish**, **Hindi**, and **Bengali**.
- **Offline-First Parsing:** Works locally with zero external API keys; optional Gemini API key can be added in **Settings (⚙️)** for enhanced natural-language parsing.
- **Voice Billing & Udhaar (Khata):** Create itemized bills, log direct udhaar entries, record cash/UPI repayments, and confirm or cancel by voice.
- **Inventory & Low-Stock Alerts:** Ask for low-stock items by voice and track stock levels in real time.
- **Digital Receipts:** Instant receipt generation with demo WhatsApp sharing and UPI payment flows.

## Sample Commands to Try
- **Hinglish:** `"Ramesh uncle 2 kg sugar 1 litre mustard oil udhaar"`
- **Hindi:** `"रमेश काका के 200 रुपए उधार"` or `"कौन-कौन से स्टॉक कम है"`
- **Bengali:** `"রমেশ কাকু 200 টাকা ধার"` (then say `"হ্যাঁ"` to confirm)
- **Repayment:** `"Ramesh uncle paid 200 cash"`

## Automated Parser Test Suite & Benchmark

Run the 60-utterance multilingual Vitest suite locally (`EN`, `Hinglish`, `Hindi`, and `Bengali` across single-item, comma-free multi-item, Indian fractional units, split payments, udhaar/repayments, low-stock queries, and voice undo):

```bash
npm test
```

Verified local benchmark (`src/utils/voiceParser.spec.ts`):
- **60/60 test cases passed (100.0%)** • **Avg offline parse time: ~2.7 ms** (Vitest suite duration ~373 ms)

## Local Development (Without Docker)
```bash
npm install
npm run dev
```

*(Optional: Copy `.env.example` to `.env` if you want to supply a `VITE_GEMINI_API_KEY` locally.)*