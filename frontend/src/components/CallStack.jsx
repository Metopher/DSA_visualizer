import { frameLabel } from "../trace.js";

// Shows which functions are running right now. The newest call is on top.
// Very deep recursion only sends the newest calls, so `depth` can be bigger than stack.length.
export default function CallStack({ stack, depth = stack.length }) {
  if (stack.length === 0) return null;
  const frames = [...stack].reverse();
  const hidden = depth - stack.length;

  return (
    <div className="sub-panel">
      <div className="sub-title">Call stack · {depth} {depth === 1 ? "call" : "calls"}</div>
      <ol className="stack">
        {frames.map((frame, i) => (
          <li key={i} className={i === 0 ? "active" : ""}>
            <span className="stack-call">{frameLabel(frame.func, frame.args)}</span>
            <span className="stack-line">line {frame.line}</span>
          </li>
        ))}
        {hidden > 0 && <li className="stack-more">… {hidden} earlier {hidden === 1 ? "call" : "calls"}</li>}
      </ol>
    </div>
  );
}
