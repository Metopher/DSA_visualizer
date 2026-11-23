import { useEffect, useState } from "react";
import { SAMPLES } from "./samples.js";
import { describeStep } from "./trace.js";
import EditorPanel from "./components/EditorPanel.jsx";
import Controls from "./components/Controls.jsx";
import StepMessage from "./components/StepMessage.jsx";
import Visualizer from "./components/Visualizer.jsx";
import CodeTrace from "./components/CodeTrace.jsx";
import VariablesPanel from "./components/VariablesPanel.jsx";
import CallStack from "./components/CallStack.jsx";
import Console from "./components/Console.jsx";
import Guide from "./components/Guide.jsx";

export default function App() {
  // Which page is open: "visualizer" or "guide"
  const [page, setPage] = useState("visualizer");

  // What the user typed
  const [selected, setSelected] = useState("0"); // "custom" or an example's index
  const [code, setCode] = useState(SAMPLES[0].code);
  const [argsText, setArgsText] = useState(SAMPLES[0].args);
  const [expectedText, setExpectedText] = useState(SAMPLES[0].expected);

  // What Flask sent back
  const [run, setRun] = useState(null);

  // Playback
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(700);

  // Request state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Pick an example, or "custom" for an empty editor
  function selectCode(value) {
    const sample = value === "custom" ? { code: "", args: "", expected: "" } : SAMPLES[Number(value)];
    setSelected(value);
    setCode(sample.code);
    setArgsText(sample.args);
    setExpectedText(sample.expected);
    setRun(null);
    setError("");
  }

  // "Open in editor" on a guide example
  function openExample(example) {
    setSelected("custom");
    setCode(example.code);
    setArgsText(example.args);
    setExpectedText(example.expected);
    setRun(null);
    setError("");
    setPage("visualizer");
    window.scrollTo(0, 0);
  }

  async function runCode() {
    setError("");
    setLoading(true);
    setPlaying(false);

    try {
      const response = await fetch("/api/trace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, args: argsText, expected: expectedText }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Something went wrong.");
        return;
      }

      // If the app picked the arguments, put them in the box so the user can edit them
      if (data.guessed_args) setArgsText(data.guessed_args);

      setRun({ ...data, codeLines: code.split("\n") });
      setCurrent(0);
      setPlaying(data.steps.length > 1);
    } catch {
      setError("Can't reach the server. Is Flask running on port 5000?");
    } finally {
      setLoading(false);
    }
  }

  const steps = run ? run.steps : [];

  // Move forward one step at a time while playing
  useEffect(() => {
    if (!playing) return;
    if (current >= steps.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setCurrent((c) => c + 1), speed);
    return () => clearTimeout(timer);
  }, [playing, current, steps.length, speed]);

  function goTo(index) {
    setPlaying(false);
    setCurrent(Math.max(0, Math.min(steps.length - 1, index)));
  }

  function togglePlay() {
    if (current >= steps.length - 1) setCurrent(0);
    setPlaying((p) => !p);
  }

  // Everything the screen needs for the current step
  const step = steps[current];
  const prevStep = current > 0 ? steps[current - 1] : null;
  const isLast = current === steps.length - 1;
  const message = step ? describeStep(step, prevStep, isLast, run, run.codeLines) : null;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <rect x="1" y="9" width="4" height="8" rx="1" fill="currentColor" />
            <rect x="7" y="3" width="4" height="14" rx="1" fill="currentColor" />
            <rect x="13" y="6" width="4" height="11" rx="1" fill="#2f6fed" />
          </svg>
          DSA Visualizer
        </div>
        <nav className="tabs">
          <button className={page === "visualizer" ? "tab active" : "tab"} onClick={() => setPage("visualizer")}>
            Visualizer
          </button>
          <button className={page === "guide" ? "tab active" : "tab"} onClick={() => setPage("guide")}>
            Guide
          </button>
        </nav>
      </header>

      {page === "guide" && <Guide onTry={openExample} />}

      <main className="layout" hidden={page !== "visualizer"}>
        <EditorPanel
          code={code}
          setCode={setCode}
          argsText={argsText}
          setArgsText={setArgsText}
          expectedText={expectedText}
          setExpectedText={setExpectedText}
          selected={selected}
          onSelect={selectCode}
          onRun={runCode}
          loading={loading}
          error={error}
        />

        <section className="panel viewer">
          <div className="panel-header">
            <h2>Execution</h2>
            {message && <span className={`status status-${message.tone}`}>{statusLabel(message.tone)}</span>}
          </div>

          {step ? (
            <>
              {run.guessed_args && (
                <p className="notice">
                  No arguments were given, so the app picked <code>{run.guessed_args}</code> by reading your code.
                  Change them in Arguments to try your own.
                </p>
              )}
              {run.converted?.length > 0 && (
                <p className="notice">
                  <code>{run.converted.join(", ")}</code> {run.converted.length === 1 ? "was" : "were"} given as a plain list,
                  so {run.converted.length === 1 ? "it was" : "they were"} turned into a tree or linked list to match the function.
                </p>
              )}
              {run.mode === "script" && (
                <p className="notice">Running your code as a program, from top to bottom.</p>
              )}
              <Controls
                current={current}
                total={steps.length}
                playing={playing}
                speed={speed}
                onPrev={() => goTo(current - 1)}
                onNext={() => goTo(current + 1)}
                onSeek={goTo}
                onTogglePlay={togglePlay}
                onSpeedChange={setSpeed}
              />
              <StepMessage tone={message.tone} text={message.text} />
              <Visualizer step={step} prevStep={prevStep} codeLines={run.codeLines} />
              <div className="details">
                <CodeTrace lines={run.codeLines} activeLine={step.line} isError={step.error} />
                <div className="side">
                  <VariablesPanel variables={step.locals} />
                  <CallStack stack={step.stack} depth={step.depth} />
                  <Console text={run.stdout.slice(0, step.out)} />
                </div>
              </div>
            </>
          ) : (
            <div className="empty">
              <p className="empty-title">Nothing to show yet</p>
              <p className="empty-text">Pick an example or write your own function, then press Run.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function statusLabel(tone) {
  if (tone === "error") return "Error";
  if (tone === "success") return "Passed";
  if (tone === "warning") return "Wrong answer";
  if (tone === "done") return "Finished";
  return "Running";
}
