# TAAL — Voice-First Restaurant Operations for Bharat

A responsive, browser-only restaurant command center built with React, Vite and Tailwind CSS. It starts with two sample kitchen tickets and runs without a backend, `.env` file, paid service or API key.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). To make a production build:

```bash
npm run build
npm run preview
```

## Included workflows

- **Voice input:** Uses the browser's `SpeechRecognition` / `webkitSpeechRecognition` API with `en-IN`, interim transcript display and a typed command fallback for Wispr Flow.
- **Local Hinglish parser:** `src/utils/voiceParser.js` detects new orders, ready notifications and bill generation. It understands English/Hinglish item names, digit quantities, common Hindi number words and the `kam teekha`, `less spicy`, `extra butter` and `jain` notes.
- **Live floor and KDS:** Eight tables, seeded Tables 1 and 3, elapsed ticket timers, per-table order totals and manual ready controls.
- **GST billing:** Calculates subtotal, 5% GST (rounded to the nearest rupee) and grand total, then opens a printable receipt. Billed tables can be cleared from the floor panel.
- **Voice confirmation:** Uses the browser's Speech Synthesis API. The speaker control mutes or unmutes confirmations.

## Demo commands

```text
Table 4 pe do butter naan aur ek paneer tikka bhej do
Table 2 pe ek masala dosa aur do filter coffee add karo
Table 4 ka order ready hai
Table 4 ka bill bana do
```

## Environment variables

No environment variables are required. `.env.example` documents the optional names from the requested integration surface. In this standalone build, the presence of `VITE_LLM_API_KEY` switches the parser status badge to **AI Parser Active**, but order parsing still runs locally and no LLM request is made. Supabase variables are reserved for a future persistence adapter; this build keeps its live state in the browser session. Do not place private server API keys in `VITE_*` variables in a production app because Vite exposes them to browser code.

## Browser notes

Speech recognition availability depends on the browser and its microphone permission. Chrome-based browsers generally expose `webkitSpeechRecognition`; when speech recognition is unavailable, use the command field or click one of the four demo pills. Speech synthesis also depends on browser support and installed voices.
