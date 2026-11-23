import { cellText } from "../trace.js";

// Numbers are drawn as bars. Anything else (strings, letters, nodes) as boxes.
export default function ArrayView({ items, pointers, changed, showMissing }) {
  if (items.length === 0) return <p className="muted-box">Empty</p>;

  const useBars = items.length <= 40 && items.every((it) => it.t === "num" && it.v !== null);
  const biggest = useBars ? Math.max(...items.map((it) => Math.abs(it.v)), 1) : 1;

  function stateOf(i) {
    if (changed.includes(i)) return "is-changed";
    if (pointers[i]) return "is-pointer";
    return "";
  }

  return (
    <div className={useBars ? "array bars" : "array boxes"}>
      {items.map((item, i) => (
        <div className="cell" key={i}>
          {useBars ? (
            <div className={`bar ${stateOf(i)}`} style={{ height: 20 + (Math.abs(item.v) / biggest) * 130 }}>
              <span>{cellText(item)}</span>
            </div>
          ) : (
            <div className={`box ${stateOf(i)}`}>{cellText(item)}</div>
          )}
          <div className="cell-index">{i}</div>
          <div className="cell-pointers">{(pointers[i] || []).join(", ")}</div>
        </div>
      ))}

      {/* For an IndexError, draw the slot that doesn't exist */}
      {showMissing && (
        <div className="cell">
          {useBars ? <div className="bar is-missing" style={{ height: 48 }}>?</div> : <div className="box is-missing">?</div>}
          <div className="cell-index">{items.length}</div>
          <div className="cell-pointers is-error-text">out of range</div>
        </div>
      )}
    </div>
  );
}
