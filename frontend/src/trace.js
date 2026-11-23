// Helper functions for reading the steps that Flask sends back.
// Every value has a type tag "t": num, str, bool, none, list, tuple, deque,
// set, dict, tree, linked, noderef, text.

// Variable names that usually hold an index into an array or string
const INDEX_NAMES = [
  "i", "j", "k", "l", "r", "left", "right", "lo", "hi", "low", "high", "mid",
  "start", "end", "p", "q", "idx", "index", "slow", "fast", "ptr", "pos",
];

// Pairs of names that point at one cell of a grid, like grid[r][c]
const GRID_PAIRS = [["r", "c"], ["i", "j"], ["row", "col"], ["x", "y"], ["nr", "nc"]];

// A list of lists is drawn as a graph (not a grid) when it has one of these names
const GRAPH_NAMES = ["graph", "adj", "adjacency", "adj_list", "g"];

// Variables that usually hold "the graph node we're on right now"
const NODE_NAMES = ["node", "curr", "cur", "current", "u", "v", "neighbor", "neighbour", "nei", "vertex"];

// Names of variables that move along a linked list or tree
const POINTER_NAMES = [
  "slow", "fast", "curr", "cur", "current", "prev", "nxt", "next_node", "node", "tail",
  "p", "q", "temp", "tmp", "runner", "first", "second",
];

// Collections that hold the nodes we've already visited
const VISITED_NAMES = ["visited", "seen", "vis", "explored"];

// ---------- Turning values into text ----------

export function formatValue(v) {
  if (!v) return "";
  const join = (items) => items.map(formatValue).join(", ") + (v.len > items.length ? ", …" : "");
  switch (v.t) {
    case "none": return "None";
    case "bool": return v.v ? "True" : "False";
    case "num": return v.text ?? String(v.v);
    case "str": return `'${v.v}'`;
    case "list": return `[${join(v.items)}]`;
    case "tuple": return `(${join(v.items)})`;
    case "deque": return `deque([${join(v.items)}])`;
    case "set": return v.items.length ? `{${join(v.items)}}` : "set()";
    case "dict": return `{${v.items.map(([k, val]) => `${formatValue(k)}: ${formatValue(val)}`).join(", ")}}`;
    case "noderef": return `${v.cls}(${formatValue(v.val)})`;
    case "tree": return v.root ? `TreeNode(${formatValue(v.root.val)})` : "None";
    case "linked": return v.nodes.map((n) => formatValue(n.val)).join(" → ") + (v.cycle_to ? " → …" : " → None");
    default: return v.v ?? "";
  }
}

// Text inside a box: strings without quotes so cells stay clean
export function cellText(v) {
  if (!v) return "";
  if (v.t === "str") return v.v;
  if (v.t === "noderef") return formatValue(v.val);
  return formatValue(v);
}

// Graph node names: 'A' -> A, 3 -> 3
function keyText(v) {
  return v.t === "str" ? v.v : formatValue(v);
}

// ---------- Deciding how to draw each variable ----------

const SIMPLE = ["num", "str", "bool", "none", "noderef"];
const isSimple = (v) => SIMPLE.includes(v.t);
const isSequence = (v) => ["list", "tuple", "deque"].includes(v.t);
const isCollection = (v) => isSequence(v) || v.t === "set";

// Rows must be lists (a heap of tuples like (2, 'a') is not a grid)
function isGrid(v) {
  const rows = v.items;
  if (rows.length < 2 || !rows.every((row) => row.t === "list" && row.items.every(isSimple))) return false;
  const width = rows[0].items.length;
  return width > 0 && rows.every((row) => row.items.length === width);
}

// A dict like {"A": ["B", "C"], ...}. Unless it's called graph/adj, most neighbors must
// also be keys, so {"aet": ["eat", "tea"]} (group anagrams) stays a normal dict.
function isAdjacencyDict(name, v) {
  const shapeOk = v.items.length > 0 && v.items.every(([k, val]) =>
    isSimple(k) && isCollection(val) && val.items.every((n) => isSimple(n) || n.t === "tuple")
  );
  if (!shapeOk) return false;
  if (GRAPH_NAMES.includes(name)) return true;
  const keys = new Set(v.items.map(([k]) => keyText(k)));
  const neighbors = v.items.flatMap(([, val]) => val.items.map((n) => keyText(n.t === "tuple" ? n.items[0] : n)));
  return neighbors.length > 0 && neighbors.filter((n) => keys.has(n)).length * 2 >= neighbors.length;
}

// Returns: "array", "string", "grid", "tree", "linked", "graph", "map", "set" or "scalar"
export function classify(name, v) {
  switch (v.t) {
    case "tree": return v.root ? "tree" : "scalar";
    case "linked": return v.nodes.length ? "linked" : "scalar";
    case "str": return v.v.length > 1 ? "string" : "scalar";
    case "list":
    case "tuple":
    case "deque":
      if (GRAPH_NAMES.includes(name) && v.items.every(isCollection)) return "graph";
      if (isGrid(v)) return "grid";
      return "array";
    case "dict": return isAdjacencyDict(name, v) ? "graph" : "map";
    case "set": return "set";
    default: return "scalar";
  }
}

// ---------- Pointers and highlights ----------

function isIndexName(name) {
  return INDEX_NAMES.includes(name) || name.endsWith("_idx") || name.endsWith("_index");
}

// { 0: ["i"], 3: ["j"] } -> which index variables point where
export function indexPointers(locals, length) {
  const pointers = {};
  for (const [name, v] of Object.entries(locals)) {
    if (v.t === "num" && Number.isInteger(v.v) && isIndexName(name) && v.v >= 0 && v.v <= length) {
      (pointers[v.v] ||= []).push(name);
    }
  }
  return pointers;
}

// { row, col, label } of the cell the code is looking at, or null
export function gridPointer(locals, rows, cols) {
  for (const [a, b] of GRID_PAIRS) {
    const r = locals[a];
    const c = locals[b];
    if (r?.t === "num" && c?.t === "num" && r.v >= 0 && r.v < rows && c.v >= 0 && c.v < cols) {
      return { row: r.v, col: c.v, label: `${a}, ${b}` };
    }
  }
  return null;
}

// All node ids inside a tree or linked list
function nodeIds(v) {
  if (v.t === "linked") return v.nodes.map((n) => n.id);
  const ids = [];
  const walk = (n) => {
    if (!n) return;
    ids.push(n.id);
    walk(n.left);
    walk(n.right);
  };
  walk(v.root);
  return ids;
}

// Turn a graph variable into { nodes: ["A", "B"], edges: [["A", "B"]] }
export function graphFrom(v) {
  const pairs = v.t === "dict" ? v.items : v.items.map((val, i) => [{ t: "num", v: i }, val]);
  const nodes = pairs.map(([k]) => keyText(k));
  const edges = [];
  for (const [k, neighbors] of pairs) {
    for (const n of neighbors.items) {
      const target = keyText(n.t === "tuple" ? n.items[0] : n);
      if (!nodes.includes(target)) nodes.push(target);
      edges.push([keyText(k), target]);
    }
  }
  return { nodes, edges };
}

// ---------- Building the list of things to draw for one step ----------

export function buildViews(step, prevStep, codeLine) {
  // During recursion, the trees/lists from the first call come first,
  // so the current subtree shows up as a label on the whole tree
  const outer = Object.entries(step.outer || {}).map(([name, v]) => [`${name} (first call)`, v]);
  const entries = [...outer, ...Object.entries(step.locals)];
  const sameFrame = prevStep && prevStep.func === step.func && prevStep.depth === step.depth;
  const prevLocals = sameFrame ? prevStep.locals : null;

  // Trees and linked lists can share nodes. If "curr" points somewhere inside
  // "head", we don't draw curr separately: we put a "curr" label on head's node.
  const nodeVars = entries
    .filter(([name, v]) => ["tree", "linked"].includes(classify(name, v)))
    .map(([name, v]) => ({ name, v, ids: nodeIds(v) }));

  // When two variables cover the same nodes, draw the one that isn't a moving
  // pointer (head over slow/fast, root over node), otherwise the earlier one
  const rank = (name, index) => (POINTER_NAMES.includes(name) ? 1000 : 0) + index;
  const pointsInto = {};
  nodeVars.forEach((a, ai) => {
    nodeVars.forEach((b, bi) => {
      if (a === b || a.v.t !== b.v.t || pointsInto[a.name]) return;
      const bigger = b.ids.length > a.ids.length || (b.ids.length === a.ids.length && rank(b.name, bi) < rank(a.name, ai));
      if (bigger && b.ids.includes(a.ids[0])) pointsInto[a.name] = { target: b.name, id: a.ids[0] };
    });
  });
  // Follow chains: a -> b -> c means a's label goes on c
  for (const name of Object.keys(pointsInto)) {
    let target = pointsInto[name].target;
    while (pointsInto[target]) target = pointsInto[target].target;
    pointsInto[name].target = target;
  }

  // Graph highlights come from variables like node = 'B' and visited = {...}
  const visitedKeys = new Set();
  for (const name of VISITED_NAMES) {
    const v = step.locals[name];
    if (v && (isCollection(v) || v.t === "dict")) {
      v.items.forEach((item) => visitedKeys.add(keyText(v.t === "dict" ? item[0] : item)));
    }
  }

  const views = [];
  for (const [name, v] of entries) {
    const kind = classify(name, v);
    if (kind === "scalar" || pointsInto[name]) continue;
    const prev = prevLocals?.[name];
    const view = { name, kind, value: v };

    if (kind === "array" || kind === "string") {
      const toItems = (x) => (x.t === "str" ? [...x.v].map((ch) => ({ t: "str", v: ch })) : x.items || []);
      view.items = toItems(v);
      const prevItems = prev ? toItems(prev) : null;
      view.pointers = indexPointers(step.locals, view.items.length);
      view.changed = prevItems
        ? view.items.map((it, i) => (JSON.stringify(it) !== JSON.stringify(prevItems[i]) ? i : -1)).filter((i) => i >= 0)
        : [];
      // On an IndexError, show the missing slot for the array used on that line
      view.showMissing = Boolean(step.error && step.message.startsWith("IndexError") && codeLine.includes(`${name}[`));
    }

    if (kind === "grid") {
      view.pointer = gridPointer(step.locals, v.items.length, v.items[0].items.length);
      view.changed = new Set();
      if (prev && isSequence(prev)) {
        v.items.forEach((row, r) => row.items.forEach((cell, c) => {
          if (JSON.stringify(cell) !== JSON.stringify(prev.items[r]?.items?.[c])) view.changed.add(`${r},${c}`);
        }));
      }
    }

    if (kind === "tree" || kind === "linked") {
      view.labels = {};
      for (const [other, info] of Object.entries(pointsInto)) {
        if (info.target === name) (view.labels[info.id] ||= []).push(other);
      }
    }

    if (kind === "graph") {
      view.graph = graphFrom(v);
      view.current = {};
      for (const nodeName of NODE_NAMES) {
        const n = step.locals[nodeName];
        if (n && isSimple(n) && view.graph.nodes.includes(keyText(n))) {
          (view.current[keyText(n)] ||= []).push(nodeName);
        }
      }
      view.visited = visitedKeys;
    }

    if (kind === "map" || kind === "set") {
      const before = new Set((prev?.items || []).map((item) => JSON.stringify(item)));
      view.changed = new Set(
        prev ? v.items.filter((item) => !before.has(JSON.stringify(item))).map((item) => JSON.stringify(item)) : []
      );
    }

    views.push(view);
  }
  return views;
}

// ---------- The sentence that explains the current step ----------

export function describeStep(step, prevStep, isLast, run, codeLines) {
  if (step.error) {
    const where = step.line ? ` (line ${step.line})` : "";
    return { tone: "error", text: `${step.message}${where}` };
  }

  if (isLast && run.finished && run.mode === "script") {
    return { tone: "done", text: "Program finished." };
  }

  if (isLast && run.finished) {
    const got = formatValue(run.result);
    const note = run.note ? ` ${run.note}` : "";
    if (run.passed === true) {
      return { tone: "success", text: run.note ? `${run.note} That matches the expected output.` : `Returned ${got}, which matches the expected output.` };
    }
    if (run.passed === false) {
      return { tone: "warning", text: `Got ${got}, but expected ${formatValue(run.expected)}.${note}` };
    }
    return { tone: "done", text: `Returned ${got}.` };
  }

  if (step.event === "return") {
    if (SPECIAL_FRAMES[step.func]) return { tone: "info", text: `Finished the ${SPECIAL_FRAMES[step.func]}` };
    return { tone: "info", text: `${step.func}() returns ${formatValue(step.returned)}` };
  }

  const sameFrame = prevStep && prevStep.func === step.func && prevStep.depth === step.depth;
  if (sameFrame) {
    const changed = Object.keys(step.locals).filter(
      (name) => JSON.stringify(step.locals[name]) !== JSON.stringify(prevStep.locals[name])
    );
    if (changed.length > 0) return { tone: "info", text: `Updated ${changed.join(", ")}` };
  } else if (prevStep && step.depth > prevStep.depth && step.func !== "<module>") {
    if (SPECIAL_FRAMES[step.func]) return { tone: "info", text: `Running a ${SPECIAL_FRAMES[step.func]}` };
    return { tone: "info", text: `Called ${step.func}()` };
  }

  const line = (codeLines[step.line - 1] || "").trim();
  return { tone: "neutral", text: `Line ${step.line}: ${line}` };
}

// True when the code does things by itself (prints, calls, loops at the top level).
// Same rule as is_script() in tracer.py: such code runs top to bottom.
export function looksLikeScript(code) {
  const lines = code.split("\n").filter((l) => l.trim() && !l.trim().startsWith("#"));
  if (lines.length === 0) return false;
  const hasDef = lines.some((l) => /^(def|class)\s/.test(l));
  if (!hasDef) return true;
  return lines.some((l) => /^[A-Za-z_][\w.]*\s*\(/.test(l) || /^(for|while|if|with|try)\b/.test(l));
}

// Python's internal names for code that isn't a normal function
const SPECIAL_FRAMES = {
  "<module>": "main program",
  "<listcomp>": "list comprehension",
  "<dictcomp>": "dict comprehension",
  "<setcomp>": "set comprehension",
  "<genexpr>": "generator expression",
  "<lambda>": "lambda",
};

export function frameLabel(func, args = "") {
  return SPECIAL_FRAMES[func] || `${func}(${args})`;
}

// Name of the function that will run: the last top-level def, or Solution's first method
export function detectFunction(code) {
  const defs = [...code.matchAll(/^def\s+(\w+)/gm)];
  if (defs.length) return defs[defs.length - 1][1];
  const method = code.match(/class\s+Solution[\s\S]*?\n\s+def\s+([a-zA-Z]\w*)\s*\(\s*self/);
  return method ? method[1] : null;
}
