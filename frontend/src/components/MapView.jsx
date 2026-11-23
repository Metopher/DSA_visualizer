import { formatValue } from "../trace.js";

// Dictionaries as a key → value table, sets as chips. New entries are green.
export default function MapView({ value, changed }) {
  if (value.items.length === 0) return <p className="muted-box">Empty</p>;

  if (value.t === "set") {
    return (
      <div className="chips">
        {value.items.map((item) => {
          const key = JSON.stringify(item);
          return <span key={key} className={changed.has(key) ? "chip is-changed" : "chip"}>{formatValue(item)}</span>;
        })}
      </div>
    );
  }

  return (
    <table className="map">
      <thead>
        <tr><th>Key</th><th>Value</th></tr>
      </thead>
      <tbody>
        {value.items.map((pair) => {
          const key = JSON.stringify(pair);
          return (
            <tr key={JSON.stringify(pair[0])} className={changed.has(key) ? "is-changed" : ""}>
              <td>{formatValue(pair[0])}</td>
              <td>{formatValue(pair[1])}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
