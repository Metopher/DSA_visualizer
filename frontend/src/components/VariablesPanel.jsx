import { formatValue } from "../trace.js";

export default function VariablesPanel({ variables }) {
  const entries = Object.entries(variables);

  return (
    <div className="sub-panel">
      <div className="sub-title">Variables</div>
      {entries.length === 0 ? (
        <p className="muted">No variables yet</p>
      ) : (
        <table className="vars">
          <tbody>
            {entries.map(([name, value]) => (
              <tr key={name}>
                <td className="var-name">{name}</td>
                <td className="var-value" title={formatValue(value)}>{formatValue(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
