import ast

# Example values for each kind of input (written as Python, like the Arguments box)
EXAMPLES = {
    "numbers": "[5, 2, 8, 1, 9, 3]",
    "sorted": "[1, 3, 5, 7, 9, 11, 13]",
    "string": "'racecar'",
    "string2": "'carrace'",
    "words": "['eat', 'tea', 'tan', 'ate', 'nat', 'bat']",
    "grid": "[[1, 1, 0, 0], [1, 0, 0, 1], [0, 0, 1, 1]]",
    "tree": "build_tree([4, 2, 7, 1, 3, 6, 9])",
    "linked": "build_list([1, 2, 3, 4, 5])",
    "graph": '{"A": ["B", "C"], "B": ["A", "D"], "C": ["A", "D"], "D": ["B", "C"]}',
    "edges": "[[0, 1], [1, 2], [2, 3], [3, 0]]",
    "intervals": "[[1, 3], [2, 6], [8, 10], [15, 18]]",
    "int": "5",
    "bool": "True",
}

# Common parameter names for each kind
NAMES = {
    "tree": ["root", "tree", "root1", "root2", "t1", "t2", "subroot", "sub_root"],
    "linked": ["head", "l1", "l2", "list1", "list2", "heada", "headb", "head_a", "head_b"],
    "graph": ["graph", "adj", "adj_list", "adjacency"],
    "edges": ["edges", "connections", "prerequisites", "roads"],
    "grid": ["grid", "matrix", "board", "mat", "image", "maze", "dp"],
    "intervals": ["intervals", "meetings", "ranges"],
    "words": ["words", "strs", "strings", "word_list", "wordlist", "dictionary", "tokens"],
    "string2": ["t", "s2", "str2", "magazine", "goal"],
    "string": ["s", "s1", "str1", "word", "text", "string", "sentence", "pattern", "ransom_note", "ransomnote", "digits", "path"],
    "numbers": [
        "nums", "nums1", "nums2", "arr", "array", "a", "b", "numbers", "prices", "heights",
        "height", "values", "lst", "data", "items", "piles", "weights", "costs", "coins",
        "candidates", "temperatures", "ratings", "stones", "cards", "scores",
    ],
}

STRING_METHODS = {"lower", "upper", "isalnum", "isalpha", "isdigit", "split", "strip",
                  "startswith", "endswith", "replace", "find", "isspace", "title"}
LIST_METHODS = {"append", "pop", "sort", "extend", "insert", "remove", "reverse"}


def kind_from_hint(annotation):
    if annotation is None:
        return None
    hint = ast.unparse(annotation).lower().replace(" ", "")
    if "treenode" in hint:
        return "tree"
    if "listnode" in hint:
        return "linked"
    if "list[list" in hint:
        return "grid"
    if "list[str" in hint:
        return "words"
    if hint.startswith("list") or "list[" in hint:
        return "numbers"
    if hint == "str":
        return "string"
    if hint in ("int", "float"):
        return "int"
    if hint == "bool":
        return "bool"
    if hint.startswith("dict"):
        return "graph"
    return None


def aliases_of(name, body):
    """Names that get a copy of the parameter, like slow = fast = head."""
    names = {name}
    changed = True
    while changed:
        changed = False
        for node in ast.walk(body):
            if isinstance(node, ast.Assign) and isinstance(node.value, ast.Name) and node.value.id in names:
                for target in node.targets:
                    if isinstance(target, ast.Name) and target.id not in names:
                        names.add(target.id)
                        changed = True
    return names


def kind_from_usage(name, body):
    names = aliases_of(name, body)
    attributes = set()
    double_index = False
    single_index = False

    for node in ast.walk(body):
        # name.something  -> attribute or method
        if isinstance(node, ast.Attribute) and isinstance(node.value, ast.Name) and node.value.id in names:
            attributes.add(node.attr)
        # name[x][y] -> grid, name[x] -> list or string
        if isinstance(node, ast.Subscript):
            inner = node.value
            if isinstance(inner, ast.Subscript) and isinstance(inner.value, ast.Name) and inner.value.id in names:
                double_index = True
            if isinstance(inner, ast.Name) and inner.id in names:
                single_index = True

    if {"left", "right"} & attributes:
        return "tree"
    if "next" in attributes:
        return "linked"
    if attributes & STRING_METHODS:
        return "string"
    if double_index:
        return "grid"
    if attributes & LIST_METHODS or single_index:
        return "numbers"
    return None


def kind_from_name(name):
    lowered = name.lower()
    for kind, names in NAMES.items():
        if lowered in names:
            return kind
    return None


def guess_args(func_def, func_name):
    """Returns the arguments as Python text, e.g. "[5, 2, 8, 1, 9, 3], 10"."""
    params = [a for a in func_def.args.args if a.arg != "self"]
    if not params:
        return ""

    kinds = {}
    for p in params:
        kinds[p.arg] = (
            kind_from_hint(p.annotation)
            or kind_from_name(p.arg)
            or kind_from_usage(p.arg, func_def)
            or "int"
        )

    # Searching code (binary search) needs a sorted list
    names_in_body = {n.id for n in ast.walk(func_def) if isinstance(n, ast.Name)}
    looks_like_search = "search" in func_name.lower() or "mid" in names_in_body
    has_numbers = "numbers" in kinds.values()
    has_graph = "graph" in kinds.values()
    has_edges = "edges" in kinds.values()

    values = []
    for p in params:
        name = p.arg.lower()
        kind = kinds[p.arg]

        if kind == "numbers" and looks_like_search:
            values.append(EXAMPLES["sorted"])
        elif kind == "numbers" and name == "coins":
            values.append("[1, 2, 5]")
        elif kind != "int":
            values.append(EXAMPLES[kind])
        # Whole numbers: pick something that makes sense with the other inputs
        elif name == "target":
            values.append("9" if looks_like_search else "10" if has_numbers else "5")
        elif name == "amount":
            values.append("11")
        elif name in ("start", "src", "source", "begin"):
            values.append("'A'" if has_graph else "0")
        elif name == "n" and has_edges:
            values.append("4")
        elif name == "k":
            values.append("2")
        else:
            values.append(EXAMPLES["int"])

    return ", ".join(values)
