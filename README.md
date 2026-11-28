# SayBill — Voice-First Kirana Billing & Udhaar Assistant

SayBill is a multilingual, voice-first shop management prototype built for Indian kirana store owners. Speak naturally in **Hinglish, Hindi (हिन्दी), or Bengali (বাংলা)** to create bills, record udhaar (credit), log repayments, check low stock, and generate WhatsApp/UPI receipts.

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

## Local Development (Without Docker)
```bash
npm install
npm run dev
```

*(Optional: Copy `.env.example` to `.env` if you want to supply a `VITE_GEMINI_API_KEY` locally.)*