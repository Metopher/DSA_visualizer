import { useRef } from "react";
import { SAMPLES } from "../samples.js";
import { detectFunction, looksLikeScript } from "../trace.js";

const PLACEHOLDER = `Paste any Python code here and press Run.

• A function: leave Arguments empty and the app
  picks inputs for you by reading your code.

• A program: code that prints or calls things at
  the top level runs from top to bottom.`;

export default function EditorPanel({
  code, setCode, argsText, setArgsText, expectedText, setExpectedText,
  selected, onSelect, onRun, loading, error,
}) {
  const gutterRef = useRef(null);
  const lineCount = code.split("\n").length;
  const isScript = looksLikeScript(code);
  const funcName = detectFunction(code);

  // Keep line numbers lined up when the code box scrolls
  function syncScroll(e) {
    gutterRef.current.scrollTop = e.target.scrollTop;
  }

  // Tab key inserts 4 spaces instead of leaving the box
  function handleKeyDown(e) {
    if (e.key !== "Tab") return;
    e.preventDefault();
    const box = e.target;
    const start = box.selectionStart;
    setCode(code.slice(0, start) + "    " + code.slice(box.selectionEnd));
    requestAnimationFrame(() => {
      box.selectionStart = box.selectionEnd = start + 4;
    });
  }

  // Group the examples by topic in the dropdown
  const groups = [...new Set(SAMPLES.map((s) => s.group))];

  return (
    <section className="panel editor">
      <div className="panel-header">
        <h2>Code</h2>
        <select className="select" value={selected} onChange={(e) => onSelect(e.target.value)}>
          <option value="custom">Custom code</option>
          {groups.map((group) => (
            <optgroup key={group} label={group}>
              {SAMPLES.map((sample, i) =>
                sample.group === group ? <option key={sample.name} value={i}>{sample.name}</option> : null
              )}
            </optgroup>
          ))}
        </select>
      </div>

      <div className="code-editor">
        <div className="gutter" ref={gutterRef}>
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onScroll={syncScroll}
          onKeyDown={handleKeyDown}
          placeholder={PLACEHOLDER}
          spellCheck="false"
        />
      </div>

      <p className="hint">
        {!code.trim() && "Paste a function or a small program."}
        {code.trim() && isScript && "Runs your whole program from top to bottom."}
        {code.trim() && !isScript && funcName && (
          /^def\s/m.test(code)
            ? <>Runs <code>{funcName}()</code>, the last function in your code.</>
            : <>Runs <code>Solution().{funcName}()</code>.</>
        )}
      </p>

      {/* Programs don't take arguments, so only show these for functions */}
      {!isScript && (
        <>
          <label className="field">
            <span>Arguments <em>leave empty to pick automatically</em></span>
            <textarea
              className="small-input"
              rows={2}
              value={argsText}
              onChange={(e) => setArgsText(e.target.value)}
              placeholder="Picked automatically"
              spellCheck="false"
            />
          </label>

          <label className="field">
            <span>Expected output <em>optional</em></span>
            <input value={expectedText} onChange={(e) => setExpectedText(e.target.value)} placeholder="Leave empty to skip the check" spellCheck="false" />
          </label>

          <p className="hint">
            Write arguments as Python, separated by commas. For trees use <code>build_tree([1, 2, 3])</code>,
            for linked lists use <code>build_list([1, 2, 3])</code>.
          </p>
        </>
      )}

      {error && <p className="form-error">{error}</p>}

      <button className="btn btn-primary" onClick={onRun} disabled={loading}>
        {loading ? "Running…" : "Run"}
      </button>
    </section>
  );
}
