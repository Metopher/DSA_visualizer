import { Fragment } from "react";
import { cellText } from "../trace.js";

export default function LinkedListView({ list, labels }) {
  const cycleNode = list.cycle_to ? list.nodes.find((n) => n.id === list.cycle_to) : null;

  return (
    <div className="linked scroll-x">
      {list.nodes.map((node) => {
        const names = labels[node.id];
        return (
          <Fragment key={node.id}>
            <div className="ll-item">
              <div className="ll-label">{names ? names.join(", ") : ""}</div>
              <div className={names ? "ll-node is-pointer" : "ll-node"}>
                <span className="ll-val">{cellText(node.val)}</span>
                <span className="ll-next" />
              </div>
            </div>
            <span className="ll-arrow">→</span>
          </Fragment>
        );
      })}
      <span className={cycleNode ? "ll-end is-error-text" : "ll-end"}>
        {cycleNode ? `back to ${cellText(cycleNode.val)} (cycle)` : "None"}
      </span>
    </div>
  );
}
