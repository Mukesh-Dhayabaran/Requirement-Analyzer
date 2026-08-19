# AI Requirement Analyzer

Capture live client requirements, analyze them with AI (Google Gemini API), and generate a developer-ready prompt.

## Stack

- **Frontend**: React 18 + Vite + Tailwind CSS
- **Backend**: Python FastAPI + Google Gemini API (`gemini-2.5-flash` / `gemini-1.5-flash`)

---

## Setup

### 1. Prerequisites

- [Node.js LTS](https://nodejs.org) (v18+)
- Python 3.10+

### 2. Google Gemini API key (Free)

Get a 100% free API key from [Google AI Studio](https://aistudio.google.com/).

Copy `.env.example` to `.env` and fill in your key:

```bash
cp .env.example .env
# edit .env and set GEMINI_API_KEY=AIzaSy...
```

### 3. Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 4. Frontend

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

> The Vite dev server proxies `/analyze` and `/generate-prompt` to `http://localhost:8000`,
> so no CORS issues in development.

---

## Usage

1. **Add Requirement** — type a client requirement, press Enter or click Add. Repeat as new requirements surface.
2. **Analyze** — sends all captured messages to AI and returns a Project Summary + Actors list.
   - Can be clicked multiple times as new requirements arrive; uses the previous result as context.
   - A **Re-analyzed** badge appears when updated after a first analysis.
3. **Generate Prompt** — produces a single, paste-ready developer prompt for any AI coding tool.
   - Incorporates the latest analysis if one was already run.

---

## Project Structure

```
.
├── .env.example
├── backend/
│   ├── main.py          # FastAPI app
│   └── requirements.txt
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    └── src/
        ├── main.jsx
        ├── index.css
        └── App.jsx      # Main React component
```
