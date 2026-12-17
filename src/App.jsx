import { useEffect, useRef, useState } from "react";
import {
  cancelLocalHumanizer,
  getLocalSupport,
  humanizeLocally,
  LOCAL_INPUT_LIMIT,
  LOCAL_MODEL,
} from "./lib/localHumanizer";

const API_URL = import.meta.env.VITE_API_URL || "/api/chat";
const CLOUD_INPUT_LIMIT = 1500;

const MODES = {
  paraphrase: {
    label: "Paraphraser",
    heroTitle: "Free AI Paraphraser",
    description: "Rewrite ideas in your own voice without losing the original meaning.",
    placeholder: "Paste or type your text here to paraphrase, pre…",
    styles: ["Standard", "Fluency", "Formal", "Creative", "Academic", "Shorten", "Expand"],
  },
  humanizer: {
    label: "AI Humanizer",
    heroTitle: "Free AI Humanizer",
    description: "Turn stiff drafts into natural writing, with an optional desktop-only private mode.",
    placeholder: "Paste text you want to make clearer and more natural…",
  },
  detector: {
    label: "AI Detector",
    heroTitle: "AI Writing Pattern Check",
    description: "Review writing patterns with a cautious, transparent estimate.",
    placeholder: "Paste text to review its writing patterns…",
  },
  grammar: {
    label: "Grammar Checker",
    heroTitle: "Free AI Grammar Checker",
    description: "Fix grammar, spelling, punctuation, and awkward phrasing in one pass.",
    placeholder: "Enter or paste text to get grammar corrections…",
  },
  summarizer: {
    label: "Summarizer",
    heroTitle: "Free AI Summarizer",
    description: "Condense long passages into the format you need.",
    placeholder: "Paste or type your text to summarize…",
    styles: ["Key Points", "Paragraph", "Bullet Points"],
  },
  translate: {
    label: "Translate",
    heroTitle: "Free AI Translator",
    description: "Translate while preserving names, numbers, links, and technical terms.",
    placeholder: "Paste or type your text to translate…",
    styles: ["Filipino", "Spanish", "French", "Japanese", "Korean", "Chinese", "German", "Portuguese", "Arabic", "Hindi"],
  },
};

const ACTION_LABELS = {
  paraphrase: "Paraphrase",
  humanizer: "Humanize",
  detector: "Check patterns",
  grammar: "Check grammar",
  summarizer: "Summarize",
  translate: "Translate",
};

function KuyabotLogo({ size = 36 }) {
  return <img className="brand-logo" src="/kuyabot-logo.png" alt="Kuyabot" width={size} height={size} />;
}

function ToolIcon({ name, size = 20 }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  if (name === "paraphrase") {
    return <svg {...common}><path d="M21 7v5h-5"/><path d="M3 17v-5h5"/><path d="M6.2 8.3A7 7 0 0 1 18.7 7L21 12"/><path d="m3 12 2.3 5A7 7 0 0 0 17.8 15.7"/></svg>;
  }
  if (name === "humanizer") {
    return <svg {...common}><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21.2l7.8-7.8 1.1-1.1a5.5 5.5 0 0 0-.1-7.7Z"/><path d="M8.5 12h2l1-2.3 1.8 4.6 1-2.3h1.8"/></svg>;
  }
  if (name === "detector") {
    return <svg {...common}><circle cx="12" cy="12" r="9"/><path d="M9 9h.01M15 9h.01"/><path d="M8.5 15c1.1-1 2.2-1.5 3.5-1.5s2.4.5 3.5 1.5"/></svg>;
  }
  if (name === "grammar") {
    return <svg {...common}><path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/><path d="m16 14 2 2 4-4"/></svg>;
  }
  if (name === "summarizer") {
    return <svg {...common}><path d="M4 6h16M4 10h12M4 14h16M4 18h9"/></svg>;
  }
  return <svg {...common}><path d="M5 8l6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6"/></svg>;
}

function Spinner({ size = 18 }) {
  return <svg className="spinner" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.2-8.6"/></svg>;
}

function CopyIcon() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>;
}

function WordCount({ text, limit }) {
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const overLimit = limit && text.length > limit;

  return (
    <div className="word-count">
      <span><strong>{words}</strong> words</span>
      <span className={overLimit ? "count-over" : ""}>
        <strong>{text.length.toLocaleString()}</strong>{limit ? ` / ${limit.toLocaleString()}` : ""} characters
      </span>
    </div>
  );
}

function AIScoreBar({ score, verdict }) {
  const normalized = Math.max(0, Math.min(100, score));
  const level = normalized < 30 ? "low" : normalized < 60 ? "medium" : "high";

  return (
    <div className={`score-card score-${level}`}>
      <div className="score-heading">
        <div>
          <span className="eyebrow">Pattern estimate</span>
          <strong>{verdict}</strong>
        </div>
        <span className="score-value">{normalized}%</span>
      </div>
      <div className="score-track" aria-label={`AI-like pattern estimate ${normalized}%`}>
        <span style={{ width: `${normalized}%` }} />
      </div>
      <p>This is a writing-pattern estimate, not proof of who or what wrote the text.</p>
    </div>
  );
}

function EmptyResult({ mode }) {
  return (
    <div className="empty-result">
      <div className="result-skeleton" aria-hidden="true">
        <span /><span /><span />
      </div>
      <div className="empty-result-icon"><ToolIcon name={mode} size={22} /></div>
      <strong>Your result will appear here</strong>
      <p>Enter text, choose your settings, then run Kuyabot.</p>
    </div>
  );
}

function StatusProgress({ status }) {
  if (!status) return null;
  const progress = Math.max(0, Math.min(1, status.progress ?? 0));

  return (
    <div className={`process-status status-${status.phase || "working"}`} role="status" aria-live="polite">
      <div className="process-status-copy">
        {status.phase !== "complete" && status.phase !== "ready" ? <Spinner size={16} /> : <span className="status-check">✓</span>}
        <span>{status.label}</span>
        {status.phase === "downloading" && <strong>{Math.round(progress * 100)}%</strong>}
      </div>
      {(status.phase === "downloading" || status.phase === "processing") && (
        <div className="process-track"><span style={{ width: `${Math.max(3, progress * 100)}%` }} /></div>
      )}
    </div>
  );
}

function ResourceCard({ href, title, subtitle }) {
  const initials = title.split(/\s+/).map((word) => word[0]).join("").slice(0, 2);

  return (
    <a className="resource-card" href={href} target="_blank" rel="noopener noreferrer">
      <div className="resource-image" aria-hidden="true">
        <span className="resource-mark">{initials}</span>
        <span className="play-button">▶</span>
      </div>
      <div><strong>{title}</strong><span>{subtitle}</span></div>
    </a>
  );
}

export default function App() {
  const [mode, setMode] = useState("paraphrase");
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [style, setStyle] = useState("Standard");
  const [humanizerEngine, setHumanizerEngine] = useState("cloud");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [aiScore, setAiScore] = useState(null);
  const [corrections, setCorrections] = useState("");
  const [copied, setCopied] = useState("");
  const [processStatus, setProcessStatus] = useState(null);
  const [offerLocal, setOfferLocal] = useState(false);

  const abortRef = useRef(null);
  const runIdRef = useRef(0);
  const config = MODES[mode];
  const isLocalHumanizer = mode === "humanizer" && humanizerEngine === "local";
  const inputLimit = isLocalHumanizer ? LOCAL_INPUT_LIMIT : CLOUD_INPUT_LIMIT;
  const overLimit = input.length > inputLimit;
  const localSupport = getLocalSupport();
  const privateIsMobileBlocked = localSupport.code === "mobile";

  useEffect(() => {
    runIdRef.current += 1;
    abortRef.current?.abort();
    cancelLocalHumanizer().catch(() => {});
    setOutput("");
    setError("");
    setAiScore(null);
    setCorrections("");
    setProcessStatus(null);
    setOfferLocal(false);
    setLoading(false);
    setStyle(MODES[mode].styles?.[0] || "");
  }, [mode]);

  useEffect(() => () => {
    runIdRef.current += 1;
    abortRef.current?.abort();
    cancelLocalHumanizer().catch(() => {});
  }, []);

  function clearResults() {
    setOutput("");
    setError("");
    setAiScore(null);
    setCorrections("");
    setProcessStatus(null);
    setOfferLocal(false);
  }

  async function copyText(value, target) {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(target);
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      setError("Your browser blocked clipboard access. Select the text and copy it manually.");
    }
  }

  async function pasteText() {
    try {
      const value = await navigator.clipboard.readText();
      if (value) {
        setInput(value);
        clearResults();
      }
    } catch {
      setError("Your browser blocked clipboard access. Paste into the editor manually.");
    }
  }

  function applyResult(text, resultMode) {
    if (resultMode === "detector") {
      const scoreMatch = text.match(/SCORE:\s*(\d+)/i);
      const verdictMatch = text.match(/VERDICT:\s*(.+)/i);
      const analysis = text.split("---ANALYSIS---")[1]?.split("---SIGNALS---")[0]?.trim();
      const signals = text.split("---SIGNALS---")[1]?.trim();
      setAiScore({
        score: scoreMatch ? Number.parseInt(scoreMatch[1], 10) : 50,
        verdict: verdictMatch ? verdictMatch[1].trim() : "Mixed",
      });
      setOutput(analysis || text);
      setCorrections(signals || "");
      return;
    }

    if (resultMode === "grammar") {
      const [corrected, details] = text.split("---CORRECTIONS---");
      setOutput(corrected.trim());
      setCorrections(details?.trim() || "No correction details returned.");
      return;
    }

    setOutput(text);
  }

  async function handleProcess() {
    const text = input;
    if (!text.trim()) return;

    if (text.length > inputLimit) {
      setOfferLocal(mode === "humanizer" && humanizerEngine === "cloud" && localSupport.supported);
      const longTextAdvice = mode === "humanizer"
        ? localSupport.supported
          ? "Switch to Desktop Private mode for long text."
          : "Private mode is desktop-only, so shorten the text and try Cloud mode again."
        : "Shorten the text and try again.";
      setError(
        isLocalHumanizer
          ? `Private mode supports up to ${LOCAL_INPUT_LIMIT.toLocaleString()} characters per run.`
          : `Cloud mode accepts up to ${CLOUD_INPUT_LIMIT.toLocaleString()} characters. ${longTextAdvice}`,
      );
      return;
    }

    const requestMode = mode;
    const requestStyle = style;
    const requestEngine = humanizerEngine;
    const runId = runIdRef.current + 1;
    runIdRef.current = runId;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError("");
    setOutput("");
    setAiScore(null);
    setCorrections("");
    setOfferLocal(false);
    setProcessStatus({
      phase: requestMode === "humanizer" && requestEngine === "local" ? "preparing" : "cloud",
      progress: 0,
      label: requestMode === "humanizer" && requestEngine === "local"
        ? "Preparing private processing…"
        : "Sending a protected request to Groq…",
    });

    try {
      let result;

      if (requestMode === "humanizer" && requestEngine === "local") {
        result = await humanizeLocally(text, {
          signal: controller.signal,
          onStatus: (status) => {
            if (runIdRef.current === runId) setProcessStatus(status);
          },
        });
      } else {
        const response = await fetch(API_URL, {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tool: requestMode, style: requestStyle, text }),
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          const apiError = new Error(data.error?.message || `Cloud request failed (${response.status}).`);
          apiError.status = response.status;
          throw apiError;
        }

        result = data.content?.map((block) => block.text || "").join("").trim();
        if (!result) throw new Error("Kuyabot received an empty cloud response. Please try again.");
      }

      if (runIdRef.current !== runId) return;
      applyResult(result, requestMode);
      setProcessStatus(
        requestMode === "humanizer" && requestEngine === "local"
          ? { phase: "complete", progress: 1, label: "Processed privately on this device" }
          : null,
      );
    } catch (caught) {
      if (runIdRef.current !== runId || caught.name === "AbortError") return;
      const canUseLocal =
        requestMode === "humanizer" &&
        requestEngine === "cloud" &&
        localSupport.supported &&
        (caught.status === 429 || caught.status === 503);
      setOfferLocal(canUseLocal);
      setError(caught.message || "Ay, something went wrong. Please try again, pre.");
      setProcessStatus(null);
    } finally {
      if (runIdRef.current === runId) {
        setLoading(false);
        abortRef.current = null;
      }
    }
  }

  async function stopLocalRun() {
    runIdRef.current += 1;
    abortRef.current?.abort();
    await cancelLocalHumanizer().catch(() => {});
    abortRef.current = null;
    setLoading(false);
    setProcessStatus({ phase: "stopped", progress: 0, label: "Private processing stopped" });
  }

  function switchToLocal() {
    if (!localSupport.supported) {
      setError(localSupport.reason);
      return;
    }
    setHumanizerEngine("local");
    setError("");
    setOfferLocal(false);
    setProcessStatus(null);
  }

  const outputLabel = mode === "detector" ? "Pattern analysis" : mode === "grammar" ? "Corrected text" : "Result";

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <button className="brand" type="button" onClick={() => setMode("paraphrase")} aria-label="Open Kuyabot Paraphraser">
            <KuyabotLogo size={42} />
            <span><strong>Kuyabot</strong><small>Your AI Writing Kuya</small></span>
          </button>

          <nav className="top-nav" aria-label="Popular writing tools">
            <button className={mode === "grammar" ? "active" : ""} onClick={() => setMode("grammar")}>Grammar Checker</button>
            <button className={mode === "humanizer" ? "active" : ""} onClick={() => setMode("humanizer")}>AI Humanizer</button>
            <button className={mode === "paraphrase" ? "active" : ""} onClick={() => setMode("paraphrase")}>Paraphraser</button>
          </nav>

          <div className="topbar-badges">
            <span><i className="status-dot" /> Free</span>
            <span className="private-badge">Desktop private</span>
          </div>
        </div>
      </header>

      <main className="page-main">
        <section className="hero" aria-labelledby="page-title">
          <span className="hero-kicker">No sign-up · Six writing tools · Cloud + desktop private AI</span>
          <h1 id="page-title">{config.heroTitle}</h1>
          <p>{config.description}</p>
        </section>

        <section className="workbench" aria-label={`${config.label} workspace`}>
          <aside className="tool-rail" aria-label="Writing tools">
            <div className="tool-rail-heading">Writing tools</div>
            <div className="tool-list">
              {Object.entries(MODES).map(([key, item]) => (
                <button
                  type="button"
                  key={key}
                  className={`tool-button ${mode === key ? "active" : ""}`}
                  onClick={() => setMode(key)}
                  disabled={loading}
                  aria-pressed={mode === key}
                >
                  <span className="tool-icon"><ToolIcon name={key} /></span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            <div className="rail-privacy">
              <span className="privacy-icon">⌾</span>
              <div><strong>Privacy choice</strong><p>Desktop Private mode keeps text on a compatible computer.</p></div>
            </div>
          </aside>

          <div className="workspace">
            <div className="workspace-heading">
              <div className="active-tool-title">
                <span className="tool-icon active"><ToolIcon name={mode} /></span>
                <div><strong>{config.label}</strong><small>{isLocalHumanizer ? "Private on-device processing" : "Protected cloud processing"}</small></div>
              </div>
              <div className="workspace-tags">
                {mode === "detector" && <span className="tag tag-warning">Heuristic estimate</span>}
                <span className={`tag ${isLocalHumanizer ? "tag-private" : ""}`}>
                  {isLocalHumanizer ? "No API used" : `Cloud · ${CLOUD_INPUT_LIMIT.toLocaleString()} max`}
                </span>
              </div>
            </div>

            <div className="editor-grid">
              <section className="editor-pane input-pane">
                <div className="pane-toolbar">
                  <div><span className="pane-label">Your text</span><small>{isLocalHumanizer ? "Long documents welcome" : "Cloud input"}</small></div>
                  <div className="toolbar-actions">
                    <button type="button" onClick={pasteText} disabled={loading} title="Paste from clipboard">Paste</button>
                    <button type="button" className={copied === "input" ? "copied" : ""} onClick={() => copyText(input, "input")} disabled={!input} title="Copy input"><CopyIcon /> {copied === "input" ? "Copied" : "Copy"}</button>
                    <button type="button" onClick={() => { setInput(""); clearResults(); }} disabled={!input || loading} title="Clear input">Clear</button>
                  </div>
                </div>

                <textarea
                  value={input}
                  onChange={(event) => {
                    setInput(event.target.value);
                    if (error || processStatus?.phase === "complete") clearResults();
                  }}
                  placeholder={config.placeholder}
                  aria-label={`${config.label} input`}
                  spellCheck="true"
                  disabled={loading}
                />

                <div className="pane-footer">
                  <WordCount text={input} limit={inputLimit} />
                  {overLimit && mode === "humanizer" && humanizerEngine === "cloud" && (
                    <button type="button" className="inline-switch" onClick={switchToLocal}>Use Private mode</button>
                  )}
                </div>
              </section>

              <section className="editor-pane output-pane" aria-live="polite">
                <div className="pane-toolbar">
                  <div><span className="pane-label">{outputLabel}</span><small>{output ? "Ready to copy" : "Waiting for your text"}</small></div>
                  <button type="button" className={`copy-result ${copied === "output" ? "copied" : ""}`} onClick={() => copyText(output, "output")} disabled={!output || loading}>
                    <CopyIcon /> {copied === "output" ? "Copied" : "Copy"}
                  </button>
                </div>

                <div className={`result-content ${output ? "has-result" : ""}`}>
                  {loading ? (
                    <div className="processing-result"><Spinner size={24} /><strong>{processStatus?.label || "Kuyabot is working…"}</strong><p>Keep this tab open while your text is processed.</p></div>
                  ) : output ? (
                    <>
                      {mode === "detector" && aiScore && <AIScoreBar score={aiScore.score} verdict={aiScore.verdict} />}
                      <div className="output-text">{output}</div>
                      {corrections && (
                        <div className="detail-card">
                          <span className="eyebrow">{mode === "detector" ? "Observed signals" : "Corrections made"}</span>
                          <div>{corrections}</div>
                        </div>
                      )}
                    </>
                  ) : <EmptyResult mode={mode} />}
                </div>

                {output && !loading && <div className="pane-footer"><WordCount text={output} /></div>}
              </section>
            </div>

            <div className="control-deck">
              {mode === "humanizer" && (
                <div className="engine-section">
                  <div className="control-heading"><span>Processing mode</span><small>Choose where the rewrite happens</small></div>
                  <div className="engine-options">
                    <button
                      type="button"
                      className={`engine-card ${humanizerEngine === "cloud" ? "active" : ""}`}
                      onClick={() => { setHumanizerEngine("cloud"); setError(""); setOfferLocal(false); setProcessStatus(null); }}
                      disabled={loading}
                      aria-pressed={humanizerEngine === "cloud"}
                    >
                      <span className="engine-card-icon">☁</span>
                      <span><strong>Groq Cloud</strong><small>Fastest · best quality · 1,500 characters</small></span>
                      <i />
                    </button>
                    {!privateIsMobileBlocked && (
                      <button
                        type="button"
                        className={`engine-card ${humanizerEngine === "local" ? "active" : ""}`}
                        onClick={switchToLocal}
                        disabled={loading || !localSupport.supported}
                        aria-pressed={humanizerEngine === "local"}
                        title={!localSupport.supported ? localSupport.reason : "Process locally on a compatible desktop"}
                      >
                        <span className="engine-card-icon">◆</span>
                        <span><strong>Desktop Private</strong><small>No API · WebGPU required · up to {LOCAL_INPUT_LIMIT.toLocaleString()}</small></span>
                        <i />
                      </button>
                    )}
                  </div>
                  {humanizerEngine === "local" && (
                    <div className="local-note">
                      <strong>{LOCAL_MODEL.name}</strong> downloads once ({LOCAL_MODEL.downloadLabel}) and is cached by your browser. It needs {LOCAL_MODEL.memoryLabel}.
                      {localSupport.warning && <span>{localSupport.warning}</span>}
                    </div>
                  )}
                  {!localSupport.supported && <div className="unsupported-note">Private mode unavailable: {localSupport.reason}</div>}
                </div>
              )}

              {config.styles && (
                <div className="style-section">
                  <div className="control-heading"><span>{mode === "translate" ? "Target language" : "Writing style"}</span><small>Fine-tune the result</small></div>
                  <div className="style-pills" role="group" aria-label={mode === "translate" ? "Target language" : "Writing style"}>
                    {config.styles.map((option) => (
                      <button type="button" key={option} className={style === option ? "active" : ""} onClick={() => setStyle(option)} disabled={loading} aria-pressed={style === option}>{option}</button>
                    ))}
                  </div>
                </div>
              )}

              <div className="action-row">
                <div className="action-feedback">
                  <StatusProgress status={processStatus} />
                  {error && (
                    <div className="error-message" role="alert">
                      <span>!</span><p>{error}</p>
                      {offerLocal && <button type="button" onClick={switchToLocal}>Switch to Private</button>}
                    </div>
                  )}
                </div>

                {loading && isLocalHumanizer && processStatus?.phase === "processing" ? (
                  <button type="button" className="secondary-action" onClick={stopLocalRun}>Stop</button>
                ) : (
                  <button type="button" className="primary-action" onClick={handleProcess} disabled={loading || !input.trim() || overLimit}>
                    {loading ? <><Spinner size={17} /> Processing…</> : <><ToolIcon name={mode} size={18} /> {ACTION_LABELS[mode]}</>}
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="trust-strip" aria-label="Kuyabot processing information">
          <div><span>01</span><strong>Your choice</strong><p>Use capped cloud quality or desktop-only private Humanizer processing.</p></div>
          <div><span>02</span><strong>Meaning preserved</strong><p>Prompts prioritize names, facts, numbers, citations, and technical terms.</p></div>
          <div><span>03</span><strong>No account needed</strong><p>Open Kuyabot, paste your text, choose a mode, and start writing.</p></div>
        </section>

        <section className="resources">
          <div className="section-heading"><span className="eyebrow">From Net Route Academy</span><h2>Learn more and build smarter</h2></div>
          <div className="resource-grid">
            <ResourceCard href="https://youtu.be/1jBWAMiGST8?si=1Hx2QGIPK5tt2enO" title="Diskarte AI Labs" subtitle="AI tools and freemium guides" />
            <ResourceCard href="https://youtu.be/CBgKzrRgNRU?si=qANqLe2YRlUufnvI" title="Network Geek" subtitle="Practical networking tutorials" />
            <ResourceCard href="https://youtu.be/MyOgUN8qHng?si=4i7rAHFlb6flxlrX" title="NetScript Studio" subtitle="Automation and scripting" />
          </div>
          <a className="explore-link" href="https://netroute.vercel.app/" target="_blank" rel="noopener noreferrer">Explore more tools at Net Route <span>→</span></a>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand"><KuyabotLogo size={34} /><div><strong>Kuyabot</strong><span>Created by Net Route</span></div></div>
          <p>Desktop Private mode processes text locally on compatible WebGPU computers. Cloud mode sends submitted text to Groq for real-time processing. Kuyabot does not intentionally store submissions.</p>
          <a href="https://www.youtube.com/@NetRoute" target="_blank" rel="noopener noreferrer">Net Route Academy ↗</a>
        </div>
      </footer>
    </div>
  );
}
