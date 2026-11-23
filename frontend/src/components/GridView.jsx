import { cellText } from "../trace.js";

// 2D lists: matrices, DP tables, game boards
export default function GridView({ rows, pointer, changed }) {
  return (
    <div className="scroll-x">
      <table className="grid">
        <thead>
          <tr>
            <th />
            {rows[0].items.map((_, c) => <th key={c}>{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r}>
              <th>{r}</th>
              {row.items.map((cell, c) => {
                const isPointer = pointer && pointer.row === r && pointer.col === c;
                const cls = isPointer ? "is-pointer" : changed.has(`${r},${c}`) ? "is-changed" : "";
                return <td key={c} className={cls}>{cellText(cell)}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {pointer && <p className="grid-note">Looking at [{pointer.label}] = [{pointer.row}][{pointer.col}]</p>}
    </div>
  );
}
