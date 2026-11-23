// Anything the code printed with print(), up to the current step
export default function Console({ text }) {
  if (!text) return null;
  return (
    <div className="sub-panel">
      <div className="sub-title">Output</div>
      <pre className="console">{text}</pre>
    </div>
  );
}
