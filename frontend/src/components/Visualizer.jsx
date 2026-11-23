import { buildViews } from "../trace.js";
import ArrayView from "./ArrayView.jsx";
import GridView from "./GridView.jsx";
import TreeView from "./TreeView.jsx";
import LinkedListView from "./LinkedListView.jsx";
import GraphView from "./GraphView.jsx";
import MapView from "./MapView.jsx";

const KIND_LABELS = {
  array: "Array",
  string: "String",
  grid: "Grid",
  tree: "Binary tree",
  linked: "Linked list",
  graph: "Graph",
  map: "Hash map",
  set: "Set",
};

// Draws every array, string, tree, graph... in the current step
export default function Visualizer({ step, prevStep, codeLines }) {
  const codeLine = codeLines[step.line - 1] || "";
  const views = buildViews(step, prevStep, codeLine);

  if (views.length === 0) {
    return <p className="no-views">No data structures in this step yet. The variables are listed below.</p>;
  }

  return (
    <div className="views">
      {views.map((view) => (
        <div className={`card card-${view.kind}`} key={view.name}>
          <div className="card-head">
            <span className="card-name">{view.name}</span>
            <span className="card-kind">{kindLabel(view)}</span>
          </div>
          {renderView(view)}
        </div>
      ))}
    </div>
  );
}

function kindLabel(view) {
  if (view.value.t === "deque") return "Queue (deque)";
  if (view.value.t === "tuple") return "Tuple";
  return KIND_LABELS[view.kind];
}

function renderView(view) {
  switch (view.kind) {
    case "array":
    case "string":
      return <ArrayView items={view.items} pointers={view.pointers} changed={view.changed} showMissing={view.showMissing} />;
    case "grid":
      return <GridView rows={view.value.items} pointer={view.pointer} changed={view.changed} />;
    case "tree":
      return <TreeView root={view.value.root} labels={view.labels} />;
    case "linked":
      return <LinkedListView list={view.value} labels={view.labels} />;
    case "graph":
      return <GraphView id={view.name} graph={view.graph} current={view.current} visited={view.visited} />;
    default:
      return <MapView value={view.value} changed={view.changed} />;
  }
}
