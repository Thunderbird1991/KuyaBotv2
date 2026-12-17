# Kuyabot — Your AI Writing Kuya

Kuyabot is a free writing toolkit built with React and Vite. Short cloud requests use Groq through a protected Netlify Function. The Humanizer also has a private on-device mode powered by [WebLLM](https://webllm.mlc.ai/) for longer documents.

**Created by [Net Route](https://www.youtube.com/@NetRoute).**

## Processing modes

### Groq Cloud

- Available to all six writing tools.
- Uses the site owner's `GROQ_API_KEY`, stored only in the Netlify Function environment.
- Accepts up to **1,500 raw characters** per request.
- Applies server-side tool, style, input, and output limits.
- Sends submitted text to Groq for real-time processing.

### Private Humanizer

- Chooses a desktop model based on GPU support: Gemma 3 1B when `shader-f16` is available or Qwen 2.5 0.5B compatibility mode otherwise.
- Is intentionally disabled on phones because mobile browsers can reload under model memory pressure and very small models produce unreliable rewrites.
- Does not call Groq or the Netlify Function.
- Accepts up to **20,000 characters** and processes paragraphs in smaller, low-memory sections.
- Downloads approximately 350–700 MB on first use and caches the selected model in browser storage.
- Requires HTTPS, WebGPU, browser graphics acceleration, and at least 1.5 GB of free device memory. Groq Cloud remains the recommended mode for quality and all mobile devices.

Private mode is loaded only after the visitor selects it and starts a rewrite.

## Tools

| Tool | Capabilities |
| --- | --- |
| Paraphraser | Standard, Fluency, Formal, Creative, Academic, Shorten, and Expand |
| AI Humanizer | Capped Groq mode or private long-document mode |
| AI Detector | Heuristic writing-pattern estimate with an explicit reliability notice |
| Grammar Checker | Corrected text plus a list of changes |
| Summarizer | Key Points, Paragraph, or Bullet Points |
| Translate | Ten target languages, including Filipino |

## Deploy on Netlify

Kuyabot includes `netlify.toml`, so Netlify reads the build, Functions, redirects, and security-header configuration automatically.

1. Push this project to a Git provider.
2. In [Netlify](https://www.netlify.com/), choose **Add new project → Import an existing project**.
3. Select the repository. The build command should be `npm run build`, and the publish directory should be `dist`.
4. Open **Project configuration → Environment variables** and add:

   ```text
   GROQ_API_KEY=gsk_your_private_key
   ```

5. Make sure the variable is available to Functions, then deploy again.

Do not use a variable beginning with `VITE_` for the Groq key. Vite exposes `VITE_` variables in browser JavaScript.

The frontend calls `/api/chat`. Netlify internally rewrites that path to `netlify/functions/chat.js`.

## Local development

```bash
npm install
npx netlify dev
```

Copy `.env.example` to `.env` and insert your Groq key before starting Netlify Dev. Plain `npm run dev` starts only Vite, so the browser UI works but `/api/chat` is not provided locally.

## Limits and abuse protection

The Netlify Function enforces the 1,500-character cloud cap even if someone bypasses the interface. It also includes best-effort limits of 10 requests per minute and 50 requests per day per IP.

Those time-based counters live in serverless memory. Netlify can restart or run multiple Function instances, so they are not a durable global quota. Use a shared atomic store such as Redis if exact per-user limits become necessary. Groq's own account limits remain the final cloud-usage boundary.

## Privacy

- **Private Humanizer:** submitted text stays in the browser during inference. Model files are downloaded from the model host and cached by the browser.
- **Cloud mode:** submitted text is sent through the Netlify Function to Groq.
- Kuyabot does not intentionally save submissions in application storage.

Do not enter passwords, API keys, financial details, medical records, or other sensitive information into cloud mode.

## Project structure

```text
kuyabot/
├── netlify/
│   └── functions/
│       └── chat.js
├── public/
│   ├── favicon.svg
│   └── kuyabot-logo.png
├── src/
│   ├── lib/
│   │   ├── chunkText.js
│   │   └── localHumanizer.js
│   ├── workers/
│   │   └── humanizer.worker.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example
├── index.html
├── netlify.toml
├── package.json
└── vite.config.js
```

## Important notes

- Local generation speed and quality depend on the visitor's hardware.
- Browser storage can be cleared or evicted, which requires downloading the local model again.
- The AI Detector is an estimate. It cannot prove whether a human or an AI system wrote a passage.
- The Humanizer improves clarity and natural flow; it does not guarantee any AI-detector result.

## Content and tutorials

Watch tutorials from [Net Route Academy](https://www.youtube.com/@NetRoute).

## License

MIT
