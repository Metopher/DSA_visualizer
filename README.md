# DSA Visualizer

Write a Python function and watch it run step by step. Arrays, strings,
hash maps, sets, linked lists, binary trees, graphs and grids are all drawn.
If the code crashes, playback stops at the exact step and line where it failed.

## Run it (two terminals)

**1. Backend**

```
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

**2. Frontend**

```
cd frontend
npm install
npm run dev
```

Open the link Vite prints (usually http://localhost:5173).

## Using it

The **Guide** tab in the app has a section for each data structure, with a working example
you can open in the editor. The short version:

- **Custom code:** pick "Custom code" in the dropdown and paste anything.
  - **A function:** the last function in your code is the one that runs.
    LeetCode-style `class Solution:` also works.
  - **A program:** if your code prints, calls functions or loops at the top level,
    it runs from top to bottom instead (no arguments needed).
- **LeetCode input works as pasted:** `nums = [2,7,11,15], target = 9`, `null` / `true` / `false`,
  and `root = [3,9,20,null,null,15,7]` (a plain list for a tree or linked list parameter is converted).
  `List`, `Optional`, `deque`, `defaultdict`, `Counter`, `heapq`, `math` and `bisect` are available without importing.
- **Arguments:** leave them empty and the app picks inputs itself (see `backend/guess.py`).
  It reads type hints (`nums: List[int]`), parameter names (`nums`, `s`, `root`, `head`,
  `grid`, `graph`, `target`...) and how each parameter is used (`x.left` means a tree,
  `x.next` a linked list, `x[r][c]` a grid, `x.lower()` a string).
  The picked inputs are put in the box so you can edit them.
  Or type your own: Python values separated by commas, for example `[1, 3, 5], 3`.
  - Trees: `build_tree([3, 9, 20, None, None, 15, 7])` (LeetCode format)
  - Linked lists: `build_list([1, 2, 3])`
  - Graphs: a dict like `{"A": ["B"], "B": ["A"]}`, or a list of lists named `graph` / `adj`
- **Expected output (optional):** if you fill it in, the app tells you whether your answer is right.

## How each variable is drawn

| Variable                                   | Drawn as |
|--------------------------------------------|----------|
| list of numbers                            | bars |
| other lists, strings, deques               | boxes |
| list of equal-length lists                 | grid |
| dict of lists (or list of lists named `graph`/`adj`) | graph |
| other dicts                                | key → value table |
| sets                                       | chips |
| TreeNode (has `val`, `left`, `right`)      | binary tree |
| ListNode (has `val`, `next`)               | linked list |

Highlights:
- **Blue:** what an index variable points at (`i`, `j`, `left`, `right`, `mid`, `low`, `high`...),
  the grid cell at `[r][c]` / `[i][j]`, the graph node in `node` / `curr` / `u` / `v`,
  or a tree/list node that another variable points to.
- **Green:** values that changed in this step, and graph nodes inside `visited` / `seen`.
- **Red:** errors. For an `IndexError`, a dashed slot shows the index that doesn't exist.

## Project layout

```
backend/
  app.py            Flask server, one endpoint: POST /api/trace
  tracer.py         Runs the code line by line and records every step
  guess.py          Picks example inputs when Arguments is empty
frontend/src/
  App.jsx           Holds all the state and puts the screen together
  trace.js          Decides how to draw each variable, pointers, messages
  samples.js        The examples in the dropdown
  index.css         All styles
  components/
    EditorPanel     code box, arguments, expected output, Run
    Visualizer      picks the right view for each variable
    ArrayView, GridView, TreeView, LinkedListView, GraphView, MapView
    Controls, StepMessage, CodeTrace, VariablesPanel, CallStack, Console
```

## How it works

1. React sends your code, arguments and expected output to `/api/trace`.
2. Flask starts `tracer.py` as a separate process with a 5-second limit.
3. `tracer.py` uses Python's `sys.settrace` to save every variable before each line runs.
   Each value is sent with a type tag (`list`, `tree`, `dict`...) so React knows how to draw it.
4. React plays the steps back like a video.

## Tests

`backend/tests/cases.py` has 100+ cases: LeetCode-style problems for every data structure
(right answers, wrong answers, crashes, infinite loops), pasted LeetCode inputs,
programs, guessed inputs, and odd inputs like huge lists, deep recursion, `sys.exit()` and `input()`.

```
cd backend
python tests/run_tests.py
```

When something breaks, add a case for it to `cases.py` first, then fix it.

## Notes

- Runs stop after 1,500 steps or 5 seconds, so infinite loops are caught.
- Running other people's code on a server is not safe. This is fine on your own machine.
  Before putting it online, run `tracer.py` inside a Docker container.
