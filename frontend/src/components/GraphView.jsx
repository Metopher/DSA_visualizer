const RADIUS = 18;

// Nodes are placed evenly on a circle
function layoutGraph(nodes) {
  const ring = Math.max(100, nodes.length * 14);
  const size = ring * 2 + 80;
  const positions = {};
  nodes.forEach((name, i) => {
    const angle = (i / nodes.length) * Math.PI * 2 - Math.PI / 2;
    positions[name] = {
      x: size / 2 + (nodes.length > 1 ? ring * Math.cos(angle) : 0),
      y: size / 2 + (nodes.length > 1 ? ring * Math.sin(angle) : 0),
    };
  });
  return { positions, size };
}

export default function GraphView({ id, graph, current, visited }) {
  const { positions, size } = layoutGraph(graph.nodes);

  // If every edge has a matching edge back, the graph is undirected (no arrows)
  const edgeSet = new Set(graph.edges.map(([a, b]) => `${a}|${b}`));
  const directed = graph.edges.some(([a, b]) => !edgeSet.has(`${b}|${a}`));
  const edges = directed ? graph.edges : graph.edges.filter(([a, b]) => a <= b);
  const markerId = `arrow-${id}`;

  return (
    <div className="scroll-x">
      <svg className="graph" width={size} height={size}>
        <defs>
          <marker id={markerId} viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0 L10 5 L0 10 z" className="arrow-head" />
          </marker>
        </defs>

        {edges.map(([a, b], i) => {
          const p = positions[a];
          const q = positions[b];
          if (a === b) return null;
          // Stop the line at the edge of the circle so the arrow is visible
          const dx = q.x - p.x;
          const dy = q.y - p.y;
          const len = Math.hypot(dx, dy) || 1;
          return (
            <line
              key={i}
              x1={p.x + (dx / len) * RADIUS}
              y1={p.y + (dy / len) * RADIUS}
              x2={q.x - (dx / len) * RADIUS}
              y2={q.y - (dy / len) * RADIUS}
              className="edge"
              markerEnd={directed ? `url(#${markerId})` : undefined}
            />
          );
        })}

        {graph.nodes.map((name) => {
          const p = positions[name];
          const names = current[name];
          let cls = "node";
          if (names) cls += " is-pointer";
          else if (visited.has(name)) cls += " is-visited";
          return (
            <g key={name}>
              <circle cx={p.x} cy={p.y} r={RADIUS} className={cls} />
              <text x={p.x} y={p.y} dy="0.35em" className="node-text">{name}</text>
              {names && <text x={p.x} y={p.y + RADIUS + 13} className="node-label">{names.join(", ")}</text>}
            </g>
          );
        })}
      </svg>
      {visited.size > 0 && (
        <div className="graph-legend">
          <span className="lg-visited">Visited</span>
          <span className="lg-current">Current node</span>
        </div>
      )}
    </div>
  );
}
