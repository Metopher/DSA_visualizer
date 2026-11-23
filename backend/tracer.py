"""
tracer.py - runs the user's code line by line and records every step.

app.py runs this file as a separate process, so a crash or an infinite loop
in the user's code can't take the Flask server down.

Input (JSON on stdin):
    {"code": "...", "args": "[5, 2, 4, 1]", "expected": "[1, 2, 4, 5]"}

    args and expected are Python expressions. These helpers can be used in them:
        build_tree([3, 9, 20, None, None, 15, 7])   -> binary tree
        build_list([1, 2, 3])                       -> linked list
        build_list([3, 2, 0, -4], pos=1)            -> linked list whose tail links back to index 1

Output (JSON on stdout):
    {"func": "bubble_sort", "mode": "function", "steps": [...], "stdout": "...",
     "finished": true, "result": {...}, "expected": {...}, "passed": true, "note": "..."}

Every value is sent with a type tag ("t") so React knows how to draw it:
    num, str, bool, none, list, tuple, deque, set, dict,
    tree, linked, noderef (a node inside a list/dict), text (anything else)
"""

import ast
import bisect
import collections
import functools
import heapq
import io
import itertools
import json
import math
import os
import sys
import traceback
import types
import typing
from collections import Counter, OrderedDict, defaultdict, deque

from guess import guess_args, param_kinds

MAX_STEPS = 1500        # stop after this many steps (catches infinite loops)
MAX_ITEMS = 100         # items shown per list / dict / set
MAX_NESTING = 6         # lists inside lists inside lists... deeper than this show as "…"
MAX_STACK_SHOWN = 25    # call stack frames sent per step (deep recursion would be huge)
MAX_VALUES = 600_000    # total values recorded in a run, keeps the response small enough
USER_FILE = "<user>"
COMPREHENSIONS = {"<listcomp>", "<dictcomp>", "<setcomp>", "<genexpr>"}


# ---------------------------------------------------------------------------
# Helpers the user can call in the "Arguments" and "Expected output" boxes
# ---------------------------------------------------------------------------

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

    def __repr__(self):
        return f"TreeNode({self.val!r})"


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

    def __repr__(self):
        return f"ListNode({self.val!r})"


def build_tree(values):
    """[3, 9, 20, None, None, 15, 7] -> binary tree (same format as LeetCode)."""
    if not values or values[0] is None:
        return None
    root = TreeNode(values[0])
    queue = deque([root])
    i = 1
    while queue and i < len(values):
        node = queue.popleft()
        if i < len(values) and values[i] is not None:
            node.left = TreeNode(values[i])
            queue.append(node.left)
        i += 1
        if i < len(values) and values[i] is not None:
            node.right = TreeNode(values[i])
            queue.append(node.right)
        i += 1
    return root


def build_list(values, pos=-1):
    """[1, 2, 3] -> 1 -> 2 -> 3. With pos (like LeetCode's cycle problems),
    the last node links back to the node at that index."""
    nodes = [ListNode(v) for v in values]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    if nodes and 0 <= pos < len(nodes):
        nodes[-1].next = nodes[pos]
    return nodes[0] if nodes else None


def no_input(*_):
    raise RuntimeError("input() can't be used here. Pass values in Arguments, or set them in your code.")


# Names that are ready to use without importing, like on LeetCode
HELPERS = {
    "TreeNode": TreeNode, "ListNode": ListNode,
    "build_tree": build_tree, "build_list": build_list,
    "input": no_input,
    "List": typing.List, "Optional": typing.Optional, "Dict": typing.Dict,
    "Set": typing.Set, "Tuple": typing.Tuple,
    "deque": deque, "defaultdict": defaultdict, "Counter": Counter, "OrderedDict": OrderedDict,
    "heapq": heapq, "math": math, "bisect": bisect, "collections": collections,
    "itertools": itertools, "functools": functools,
    "lru_cache": functools.lru_cache, "cache": functools.cache, "inf": math.inf,
}


# ---------------------------------------------------------------------------
# Turning Python values into JSON that React can draw
# ---------------------------------------------------------------------------

def safe_repr(value, limit=100):
    try:
        text = repr(value)
    except Exception:
        text = f"<{type(value).__name__}>"
    return text if len(text) <= limit else text[:limit - 3] + "..."


def is_tree_node(x):
    return not isinstance(x, type) and hasattr(x, "val") and hasattr(x, "left") and hasattr(x, "right")


def is_list_node(x):
    return not isinstance(x, type) and hasattr(x, "val") and hasattr(x, "next") and not is_tree_node(x)


class Budget:
    """Counts how many values have been recorded, so huge inputs stop early
    instead of producing a response too big for the browser."""
    used = 0


def encode(value, top_level=True, depth=0):
    """Convert a value to tagged JSON. Returns None for things we don't show
    (functions, classes, modules)."""
    Budget.used += 1
    if value is None:
        return {"t": "none"}
    if isinstance(value, bool):
        return {"t": "bool", "v": value}
    if isinstance(value, int):
        # JavaScript loses precision above 2**53, so send big numbers as text
        if abs(value) > 2 ** 53:
            return {"t": "num", "v": None, "text": str(value)}
        return {"t": "num", "v": value}
    if isinstance(value, float):
        if not math.isfinite(value):
            return {"t": "num", "v": None, "text": repr(value)}
        return {"t": "num", "v": value}
    if isinstance(value, str):
        return {"t": "str", "v": value[:200]}
    if depth > MAX_NESTING:
        return {"t": "text", "v": "…"}

    # Nodes: drawn fully when they are a variable, shown as a small
    # reference when they sit inside a list or dict (like a BFS queue)
    if is_tree_node(value) or is_list_node(value):
        if not top_level:
            cls = "TreeNode" if is_tree_node(value) else "ListNode"
            return {"t": "noderef", "cls": cls, "id": str(id(value)), "val": encode(value.val, False, depth + 1)}
        if is_tree_node(value):
            return {"t": "tree", "root": encode_tree(value, set())}
        return encode_linked(value)

    if isinstance(value, (list, tuple, deque)):
        kind = "deque" if isinstance(value, deque) else "tuple" if isinstance(value, tuple) else "list"
        items = [encode(x, False, depth + 1) for x in itertools.islice(value, MAX_ITEMS)]
        return {"t": kind, "items": items, "len": len(value)}

    if isinstance(value, (set, frozenset)):
        items = list(itertools.islice(value, MAX_ITEMS))
        try:
            items.sort()
        except TypeError:
            pass
        return {"t": "set", "items": [encode(x, False, depth + 1) for x in items], "len": len(value)}

    if isinstance(value, dict):
        pairs = itertools.islice(value.items(), MAX_ITEMS)
        return {"t": "dict", "items": [[encode(k, False, depth + 1), encode(v, False, depth + 1)] for k, v in pairs],
                "len": len(value)}

    if callable(value) or isinstance(value, (types.ModuleType, types.GeneratorType)):
        return None

    return {"t": "text", "v": safe_repr(value)}


def encode_tree(node, seen, depth=0):
    if node is None or not is_tree_node(node) or id(node) in seen or depth > 12:
        return None
    seen.add(id(node))
    Budget.used += 1
    return {
        "id": str(id(node)),
        "val": encode(node.val, False, 1),
        "left": encode_tree(node.left, seen, depth + 1),
        "right": encode_tree(node.right, seen, depth + 1),
    }


def encode_linked(head):
    nodes = []
    seen = set()
    node = head
    cycle_to = None
    while node is not None and is_list_node(node) and len(nodes) < MAX_ITEMS:
        if id(node) in seen:
            cycle_to = str(id(node))  # the list loops back to this node
            break
        seen.add(id(node))
        nodes.append({"id": str(id(node)), "val": encode(node.val, False, 1)})
        node = node.next
    return {"t": "linked", "nodes": nodes, "cycle_to": cycle_to}


def plain(value):
    """Simple form used to compare the result with the expected output."""
    if is_tree_node(value):
        out = []
        queue = deque([value])
        while queue and len(out) < 10000:
            node = queue.popleft()
            if node is None:
                out.append(None)
                continue
            out.append(plain(node.val))
            queue.append(node.left)
            queue.append(node.right)
        while out and out[-1] is None:
            out.pop()
        return out
    if is_list_node(value):
        out = []
        seen = set()
        while value is not None and id(value) not in seen and len(out) < 10000:
            seen.add(id(value))
            out.append(plain(value.val))
            value = value.next
        return out
    if isinstance(value, (list, tuple, deque)):
        return [plain(x) for x in value]
    if isinstance(value, (set, frozenset)):
        return {"set": sorted(safe_repr(x) for x in value)}
    if isinstance(value, dict):
        return {safe_repr(k): plain(v) for k, v in value.items()}
    return value


def same(a, b):
    """a == b, but floats only need to be very close (0.1 + 0.2 == 0.3)."""
    numbers = (int, float)
    if isinstance(a, numbers) and isinstance(b, numbers) and not isinstance(a, bool) and not isinstance(b, bool):
        return math.isclose(a, b, rel_tol=1e-9, abs_tol=1e-9)
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(same(x, y) for x, y in zip(a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(same(a[k], b[k]) for k in a)
    return a == b


def same_items_any_order(a, b):
    if not (isinstance(a, list) and isinstance(b, list)) or len(a) != len(b):
        return False
    return sorted(map(safe_repr, a)) == sorted(map(safe_repr, b))


# ---------------------------------------------------------------------------
# Finding what to run
# ---------------------------------------------------------------------------

def find_function(tree, namespace):
    """Runs the LAST top-level function in the code.
    LeetCode style 'class Solution' also works (its first method is used).
    Returns (function, name, its AST node)."""
    funcs = [node for node in tree.body if isinstance(node, ast.FunctionDef)]
    if funcs:
        node = funcs[-1]
        return namespace[node.name], node.name, node

    for node in tree.body:
        if isinstance(node, ast.ClassDef) and node.name == "Solution":
            methods = [m for m in node.body if isinstance(m, ast.FunctionDef) and not m.name.startswith("_")]
            if methods:
                try:
                    instance = namespace["Solution"]()
                except Exception as e:
                    raise ValueError(f"Couldn't create Solution(): {type(e).__name__}: {e}. "
                                     "Solution's __init__ shouldn't need any arguments.") from None
                return getattr(instance, methods[0].name), methods[0].name, methods[0]

    return None, "", None


# LeetCode writes inputs in JSON style: null, true, false
LEETCODE_NAMES = {"null": None, "true": True, "false": False}


def read_arguments(args_text, namespace):
    """'[1, 2], 3'  or LeetCode style 'nums = [1, 2], target = 3'  ->  (args, kwargs)"""
    env = {**namespace, **LEETCODE_NAMES, "_collect": lambda *a, **k: (a, k)}
    return eval(f"_collect({args_text})", env)


def convert_inputs(func_node, args, kwargs):
    """A plain list given to a tree or linked list parameter (LeetCode's root = [3,9,20])
    is turned into a real tree / linked list. Returns the names that were converted."""
    kinds = param_kinds(func_node)
    names = list(kinds)
    converted = []

    def convert(name, value):
        kind = kinds.get(name)
        if not isinstance(value, list):
            return value
        if kind == "tree":
            converted.append(name)
            return build_tree(value)
        if kind == "linked":
            converted.append(name)
            return build_list(value)
        if kind == "linked_lists" and all(isinstance(x, list) for x in value):
            converted.append(name)
            return [build_list(x) for x in value]
        return value

    args = tuple(convert(names[i] if i < len(names) else "", v) for i, v in enumerate(args))
    kwargs = {k: convert(k, v) for k, v in kwargs.items()}
    return args, kwargs, converted


def is_script(tree):
    """True when the code does something by itself (calls, prints, loops at the
    top level) instead of only defining functions. Scripts run top to bottom."""
    has_function = any(isinstance(n, (ast.FunctionDef, ast.ClassDef)) for n in tree.body)
    if not has_function:
        return True
    for node in tree.body:
        if isinstance(node, ast.Expr) and isinstance(node.value, ast.Call):
            return True
        if isinstance(node, (ast.For, ast.While, ast.If, ast.With, ast.Try)):
            return True
    return False


# ---------------------------------------------------------------------------
# The tracer
# ---------------------------------------------------------------------------

def error_step(message, line=None, last_step=None):
    return {
        "line": line,
        "event": "error",
        "func": last_step["func"] if last_step else "",
        "locals": last_step["locals"] if last_step else {},
        "stack": last_step["stack"] if last_step else [],
        "depth": last_step["depth"] if last_step else 0,
        "out": last_step["out"] if last_step else 0,
        "error": True,
        "message": message,
    }


def run(code, args_text, expected_text):
    namespace = dict(HELPERS)
    namespace["__name__"] = "__main__"
    output = io.StringIO()
    steps = []
    frames = []  # the user's call stack
    Budget.used = 0

    def call_args(frame):
        names = frame.f_code.co_varnames[:frame.f_code.co_argcount]
        # ".0" is Python's hidden iterator inside comprehensions (Python 3.11 and older)
        return ", ".join(f"{n}={safe_repr(frame.f_locals.get(n), 24)}" for n in names
                         if n != "self" and not n.startswith("."))

    def frame_variables(frame):
        # Keep the order of the code: parameters first, then other variables
        code_obj = frame.f_code
        all_locals = frame.f_locals
        ordered = [n for n in (*code_obj.co_varnames, *code_obj.co_cellvars, *code_obj.co_freevars) if n in all_locals]
        ordered += [n for n in all_locals if n not in ordered]

        variables = {}
        # Before Python 3.12, a comprehension like [x * 2 for x in nums] runs as its own
        # hidden function. Show the surrounding function's variables too, so the
        # drawings don't disappear for those steps.
        if code_obj.co_name in COMPREHENSIONS and len(frames) >= 2 and frames[-2] is not frame:
            variables.update(frame_variables(frames[-2]))

        for name in ordered:
            value = all_locals[name]
            if name.startswith("__") or name.startswith("."):
                continue
            if name == "self":
                # Design problems (MinStack, LRUCache) keep their data on self
                for attr, attr_value in getattr(value, "__dict__", {}).items():
                    encoded = encode(attr_value)
                    if encoded is not None:
                        variables[f"self.{attr}"] = encoded
                continue
            encoded = encode(value)
            if encoded is not None:
                variables[name] = encoded
        return variables

    def record(frame, event, extra=None):
        if len(steps) >= MAX_STEPS:
            raise RuntimeError(f"Stopped after {MAX_STEPS} steps - possible infinite loop")
        if Budget.used > MAX_VALUES:
            raise RuntimeError("Stopped early: the data is too big to record every step. Try a smaller input")
        step = {
            "line": frame.f_lineno,
            "event": event,
            "func": frame.f_code.co_name,
            "locals": frame_variables(frame),
            "stack": [{"func": f.f_code.co_name, "line": f.f_lineno, "args": call_args(f)}
                      for f in frames[-MAX_STACK_SHOWN:]],
            "depth": len(frames),
            "out": len(output.getvalue()),
            "error": False,
        }
        # During recursion, also send the trees / linked lists from the first
        # call, so the page can show the whole structure, not just a subtree
        if len(frames) > 1 and frames[0] is not frame:
            step["outer"] = {
                name: encode(value)
                for name, value in frames[0].f_locals.items()
                if is_tree_node(value) or is_list_node(value)
            }
        if extra:
            step.update(extra)
        steps.append(step)

    def tracer(frame, event, arg):
        if frame.f_code.co_filename != USER_FILE:
            return None
        if event == "call":
            frames.append(frame)
        elif event == "line":
            record(frame, "line")
        elif event == "return":
            record(frame, "return", {"returned": encode(arg)})
            if frames and frames[-1] is frame:
                frames.pop()
        return tracer

    def fail(message, line=None, func_name=""):
        return {"func": func_name, "mode": "function", "steps": [error_step(message, line)],
                "stdout": "", "finished": False}

    def run_traced(action):
        """Runs action() with tracing on. Returns (result, finished)."""
        real_stdout = sys.stdout
        sys.stdout = output
        sys.settrace(tracer)
        try:
            return action(), True
        except SystemExit as e:
            # exit() / sys.exit() ends the program normally
            if e.code not in (None, 0):
                output.write(f"{e.code}\n")
            return None, True
        except Exception as e:
            tb = traceback.extract_tb(e.__traceback__)
            user_frames = [f for f in tb if f.filename == USER_FILE]
            line = user_frames[-1].lineno if user_frames else None
            last_step = steps[-1] if steps else None
            steps.append(error_step(f"{type(e).__name__}: {e}", line, last_step))
            return None, False
        finally:
            sys.settrace(None)
            sys.stdout = real_stdout

    # 1. Read the code
    try:
        tree = ast.parse(code)
        compiled = compile(tree, USER_FILE, "exec")
    except SyntaxError as e:
        return fail(f"{type(e).__name__}: {e.msg}", e.lineno)

    body = [n for n in tree.body
            if not (isinstance(n, ast.Expr) and isinstance(n.value, ast.Constant))]  # skip docstrings
    if not body:
        return fail("There's nothing to run yet. Write a function or a few lines of code.")

    # 2a. Script: code that does things by itself runs top to bottom
    if is_script(tree):
        _, finished = run_traced(lambda: exec(compiled, namespace))
        return {"func": "", "mode": "script", "steps": steps,
                "stdout": output.getvalue()[:5000], "finished": finished}

    # 2b. Function: define everything, then call the last function
    try:
        exec(compiled, namespace)
    except Exception as e:
        return fail(f"{type(e).__name__}: {e}")

    try:
        func, func_name, func_node = find_function(tree, namespace)
    except ValueError as e:
        return fail(str(e))
    if func is None:
        if any(isinstance(n, ast.ClassDef) for n in tree.body):
            return fail("Found a class, but nothing that uses it. Add a few lines at the bottom that create "
                        "it and call its methods. The code will then run as a program.")
        return fail("No function found. Write a function with def.")

    # No arguments given? Pick some by looking at the function
    guessed = ""
    args_text = args_text.strip().rstrip(",")
    if not args_text:
        guessed = guess_args(func_node, func_name)
        args_text = guessed

    try:
        args, kwargs = read_arguments(args_text, namespace)
    except Exception as e:
        return fail(f"Couldn't read your arguments. {type(e).__name__}: {e}", func_name=func_name)
    args, kwargs, converted = convert_inputs(func_node, args, kwargs)

    has_expected = bool(expected_text.strip())
    expected = None
    if has_expected:
        try:
            expected = eval(expected_text, {**namespace, **LEETCODE_NAMES})
        except Exception as e:
            return fail(f"Couldn't read the expected output. {type(e).__name__}: {e}", func_name=func_name)

    def call():
        value = func(*args, **kwargs)
        # A generator only runs when something reads it, so read it here
        if isinstance(value, types.GeneratorType):
            value = list(value)
        return value

    # 3. Run the function with tracing on
    result, finished = run_traced(call)

    response = {
        "func": func_name,
        "mode": "function",
        "guessed_args": guessed,
        "converted": converted,
        "steps": steps,
        "stdout": output.getvalue()[:5000],
        "finished": finished,
    }
    if finished:
        response["result"] = encode(result)
        if has_expected:
            response["expected"] = encode(expected)
            checked = result
            # Functions that change their input and return nothing (sort in place,
            # move zeroes) are checked by looking at the first argument afterwards
            params = [a.arg for a in func_node.args.args if a.arg != "self"]
            first_input = args[0] if args else kwargs.get(params[0]) if params else None
            if result is None and expected is not None and first_input is not None:
                checked = first_input
                param = params[0] if params else "the first argument"
                response["note"] = f"It returned None, so {param} was checked after the call: {safe_repr(checked, 80)}."
                response["result"] = encode(checked)
            got, want = plain(checked), plain(expected)
            response["passed"] = same(got, want)
            response["expected"] = encode(expected)
            if not response["passed"] and same_items_any_order(got, want):
                response["note"] = ("Same values in a different order. "
                                    "If the problem accepts any order, this answer is correct.")
    return response


def main():
    # Anything the user's code sends straight to the real stdout (sys.__stdout__,
    # os.write) would break our JSON, so point stdout at stderr and keep a
    # private copy of the real stdout just for the result.
    result_out = os.fdopen(os.dup(1), "w")
    os.dup2(2, 1)

    request = json.loads(sys.stdin.read())
    result = run(request.get("code", ""), request.get("args", ""), request.get("expected", ""))
    result_out.write(json.dumps(result, default=safe_repr))
    result_out.flush()


if __name__ == "__main__":
    main()
