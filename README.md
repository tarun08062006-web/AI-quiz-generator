# AI Edu — Demo

This workspace contains a simple AI-powered educational web app with a Node/Express backend and a React + Vite + Tailwind frontend.

Structure:

- `server/` — Express API that exposes `POST /generate`.
- `client/` — Vite + React frontend.

Quick start:

1. Start the server

```bash
cd "c:\Users\MARUTHI\Desktop\New folder (5)\server"
npm install
# Copy `.env.example` to `.env` and set `GEMINI_API_KEY` before starting (optional)
cp .env.example .env
npm start
```

2. Start the client

```bash
cd "c:\Users\MARUTHI\Desktop\New folder (5)\client"
npm install
npm run dev
```

Notes:
- The server will use `process.env.GEMINI_API_KEY` (or `GOOGLE_API_KEY`) if present to call the Gemini API (`gemini-2.5-flash` by default). If no key is configured, a deterministic fallback generator is used (with a demo for "Photosynthesis").

Environment file:

Create a `.env` file in `server/` by copying `.env.example` and set your `GEMINI_API_KEY`. Optionally change `GEMINI_MODEL` or `PORT`.
- The frontend expects the server at `http://localhost:4000`.
