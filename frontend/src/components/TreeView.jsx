import { cellText } from "../trace.js";

const GAP_X = 52;
const GAP_Y = 64;
const RADIUS = 17;

// Give every node an x (its in-order position) and a y (its depth)
function layoutTree(root) {
  const nodes = [];
  const edges = [];
  let nextX = 0;
  let maxDepth = 0;

  function place(node, depth) {
    if (!node) return null;
    maxDepth = Math.max(maxDepth, depth);
    const left = place(node.left, depth + 1);
    const me = { id: node.id, val: node.val, x: nextX * GAP_X + GAP_X / 2, y: depth * GAP_Y + 26 };
    nextX += 1;
    nodes.push(me);
    const right = place(node.right, depth + 1);
    if (left) edges.push([me, left]);
    if (right) edges.push([me, right]);
    return me;
  }

  place(root, 0);
  return { nodes, edges, width: nextX * GAP_X, height: (maxDepth + 1) * GAP_Y + 20 };
}

export default function TreeView({ root, labels }) {
  const { nodes, edges, width, height } = layoutTree(root);

  return (
    <div className="scroll-x">
      <svg className="tree" width={Math.max(width, 120)} height={height}>
        {edges.map(([a, b]) => (
          <line key={`${a.id}-${b.id}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="edge" />
        ))}
        {nodes.map((n) => {
          const names = labels[n.id];
          return (
            <g key={n.id}>
              <circle cx={n.x} cy={n.y} r={RADIUS} className={names ? "node is-pointer" : "node"} />
              <text x={n.x} y={n.y} dy="0.35em" className="node-text">{cellText(n.val)}</text>
              {names && <text x={n.x} y={n.y + RADIUS + 13} className="node-label">{names.join(", ")}</text>}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
