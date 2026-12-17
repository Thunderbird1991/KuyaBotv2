# Kuyabot — Your AI Writing Kuya

Kuyabot is a free writing toolkit built with React and Vite. All six tools use Groq through a protected Netlify Function. The API key remains server-side, and every cloud request is validated and capped before it reaches Groq.

**Created by [Net Route](https://www.youtube.com/@NetRoute).**

## Tools

| Tool | Capabilities |
| --- | --- |
| Paraphraser | Standard, Fluency, Formal, Creative, Academic, Shorten, and Expand |
| AI Humanizer | Natural rewriting while preserving names, facts, numbers, citations, and technical terms |
| AI Detector | Heuristic writing-pattern estimate with an explicit reliability notice |
| Grammar Checker | Corrected text plus a list of changes |
| Summarizer | Key Points, Paragraph, or Bullet Points |
| Translate | Ten target languages, including Filipino |

## Cloud processing

- Uses `openai/gpt-oss-20b` through Groq.
- Keeps `GROQ_API_KEY` inside the Netlify Function environment.
- Accepts up to **1,500 raw characters** per request.
- Uses low, hidden reasoning for clean GPT-OSS responses.
- Enforces server-side tool, style, input, and output limits.
- Sends submitted text to Groq for real-time processing.
- Does not download or run an AI model in the visitor's browser.

## Deploy on Netlify

Kuyabot includes `netlify.toml`, so Netlify reads the build, Functions, redirects, and security-header configuration automatically.

1. Push this project to a Git provider.
2. In [Netlify](https://www.netlify.com/), choose **Add new project → Import an existing project**.
3. Select the repository. The build command should be `npm run build`, and the publish directory should be `dist`.
4. Open **Project configuration → Environment variables** and add:

   ```text
   GROQ_API_KEY=gsk_your_private_key
   ```

5. Mark the value as secret, make it available to Functions, and deploy again.

Do not use a variable beginning with `VITE_` for the Groq key. Vite exposes `VITE_` variables in browser JavaScript.

The frontend calls `/api/chat`. Netlify internally rewrites that path to `netlify/functions/chat.js`.

## Local development

```bash
npm install
npx netlify dev
```

Copy `.env.example` to `.env` and insert your Groq key before starting Netlify Dev. Plain `npm run dev` starts only Vite, so `/api/chat` is not provided locally.

## Limits and abuse protection

The Netlify Function enforces the 1,500-character cap even if someone bypasses the interface. It also includes best-effort limits of 10 requests per minute and 50 requests per day per IP.

Those time-based counters live in serverless memory. Netlify can restart or run multiple Function instances, so they are not a durable global quota. Use a shared atomic store such as Redis if exact per-user limits become necessary. Groq's account limits remain the final cloud-usage boundary.

## Privacy

Submitted text is sent through the Netlify Function to Groq. Kuyabot does not intentionally save submissions in application storage.

Do not enter passwords, API keys, financial details, medical records, or other sensitive information.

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
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example
├── index.html
├── netlify.toml
├── package.json
└── vite.config.js
```

## Important note

The AI Detector is a writing-pattern estimate. It cannot prove whether a human or an AI system wrote a passage. The Humanizer improves clarity and natural flow; it does not guarantee any detector result.

## Content and tutorials

Watch tutorials from [Net Route Academy](https://www.youtube.com/@NetRoute).

## License

MIT
