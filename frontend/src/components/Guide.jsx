// The "Guide" tab: how to write code and inputs for each kind of data.
// Every example here has been run through the tracer and passes.

const SECTIONS = [
  { id: "basics", title: "How a run works" },
  { id: "arrays", title: "Arrays" },
  { id: "strings", title: "Strings" },
  { id: "maps", title: "Hash maps and sets" },
  { id: "linked", title: "Linked lists" },
  { id: "trees", title: "Binary trees" },
  { id: "graphs", title: "Graphs" },
  { id: "grids", title: "Grids and DP tables" },
  { id: "recursion", title: "Recursion" },
  { id: "programs", title: "Programs" },
  { id: "names", title: "Variable names" },
  { id: "problems", title: "When something looks off" },
];

const EXAMPLES = {
  arrays: {
    args: "[1, 3, 4, 6, 8, 11], 10",
    expected: "[2, 3]",
    code: `def pair_sum(nums, target):
    left, right = 0, len(nums) - 1
    while left < right:
        total = nums[left] + nums[right]
        if total == target:
            return [left, right]
        if total < target:
            left += 1
        else:
            right -= 1
    return []`,
  },
  strings: {
    args: "'swiss'",
    expected: "1",
    code: `def first_unique(s):
    counts = {}
    for ch in s:
        counts[ch] = counts.get(ch, 0) + 1
    for i in range(len(s)):
        if counts[s[i]] == 1:
            return i
    return -1`,
  },
  maps: {
    args: "[3, 1, 4, 1, 5]",
    expected: "True",
    code: `def has_duplicate(nums):
    seen = set()
    for n in nums:
        if n in seen:
            return True
        seen.add(n)
    return False`,
  },
  linked: {
    args: "build_list([1, 2, 6, 3, 6]), 6",
    expected: "build_list([1, 2, 3])",
    code: `def remove_value(head, val):
    dummy = ListNode(0, head)
    curr = dummy
    while curr.next:
        if curr.next.val == val:
            curr.next = curr.next.next
        else:
            curr = curr.next
    return dummy.next`,
  },
  trees: {
    args: "build_tree([5, 4, 8, 11, None, 13, 4, 7, 2]), 22",
    expected: "True",
    code: `def has_path_sum(root, target):
    if root is None:
        return False
    if root.left is None and root.right is None:
        return root.val == target
    remaining = target - root.val
    return has_path_sum(root.left, remaining) or has_path_sum(root.right, remaining)`,
  },
  graphs: {
    args: "[[1, 2], [3], [3], [], [0]], 0, 4",
    expected: "False",
    code: `def can_reach(graph, start, goal):
    visited = set()
    stack = [start]
    while stack:
        node = stack.pop()
        if node == goal:
            return True
        if node in visited:
            continue
        visited.add(node)
        for neighbor in graph[node]:
            stack.append(neighbor)
    return False`,
  },
  grids: {
    args: "3, 4",
    expected: "10",
    code: `def unique_paths(m, n):
    dp = [[1] * n for _ in range(m)]
    for i in range(1, m):
        for j in range(1, n):
            dp[i][j] = dp[i - 1][j] + dp[i][j - 1]
    return dp[m - 1][n - 1]`,
  },
  recursion: {
    args: "2, 10",
    expected: "1024",
    code: `def power(base, exp):
    if exp == 0:
        return 1
    half = power(base, exp // 2)
    if exp % 2 == 0:
        return half * half
    return half * half * base`,
  },
  programs: {
    args: "",
    expected: "",
    code: `def is_balanced(text):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in text:
        if ch in "([{":
            stack.append(ch)
        elif ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
    return not stack

for test in ["([]{})", "(]", "(("]:
    print(test, is_balanced(test))`,
  },
};

// A code sample with its inputs and a button that opens it in the editor
function Example({ id, onTry }) {
  const ex = EXAMPLES[id];
  return (
    <div className="example">
      <pre className="example-code">{ex.code}</pre>
      <div className="example-footer">
        <dl>
          {ex.args && (<><dt>Arguments</dt><dd><code>{ex.args}</code></dd></>)}
          {ex.expected && (<><dt>Expected</dt><dd><code>{ex.expected}</code></dd></>)}
          {!ex.args && <><dt>Arguments</dt><dd>none, it runs as a program</dd></>}
        </dl>
        <button className="btn" onClick={() => onTry(ex)}>Open in editor</button>
      </div>
    </div>
  );
}

export default function Guide({ onTry }) {
  return (
    <div className="guide">
      <nav className="guide-nav">
        {SECTIONS.map((s) => (
          <a key={s.id} href={`#${s.id}`}>{s.title}</a>
        ))}
      </nav>

      <article className="guide-body">
        <section id="basics">
          <h1>Guide</h1>
          <p className="lead">
            What to write in the editor and the Arguments box for each kind of data,
            and what the app draws for it.
          </p>

          <h2>How a run works</h2>
          <ul>
            <li>The app calls the <strong>last function</strong> in your code. Helper functions above it are fine.
              With LeetCode&apos;s <code>class Solution</code>, it calls the first method.</li>
            <li>Arguments are written the way you&apos;d pass them in Python, separated by commas.
              <code>[4, 1, 3], 2</code> calls <code>your_function([4, 1, 3], 2)</code>.</li>
            <li>You can paste LeetCode&apos;s example input as it is: <code>nums = [2,7,11,15], target = 9</code> works,
              and so do <code>null</code>, <code>true</code> and <code>false</code>. If a tree or linked list parameter gets a
              plain list, like <code>root = [3,9,20,null,null,15,7]</code>, it&apos;s turned into a tree or list for you.</li>
            <li>Leave Arguments empty and the app picks inputs from your parameter names, type hints and how
              you use each parameter. After the run, the picked values are in the Arguments box so you can change them.</li>
            <li>Expected output is optional. If you fill it in, the last step tells you whether your function got it right.</li>
            <li>If your code prints, calls a function or loops at the top level, it runs as a program instead.
              See <a href="#programs">Programs</a>.</li>
            <li>A run stops after 1,500 steps or 5 seconds.</li>
          </ul>
        </section>

        <section id="arrays">
          <h2>Arrays</h2>
          <p>
            Any Python list. Lists of numbers are drawn as bars, other lists as a row of boxes.
            Variables used as indexes get a label under the element they point to, as long as they have a
            usual index name like <code>i</code>, <code>j</code>, <code>left</code>, <code>right</code> or <code>mid</code>
            (full list under <a href="#names">Variable names</a>).
          </p>
          <p>
            Elements that changed since the previous step turn green. If your code reads past the end of a list,
            the error step shows the missing slot as a dashed box.
          </p>
          <Example id="arrays" onTry={onTry} />
        </section>

        <section id="strings">
          <h2>Strings</h2>
          <p>
            Put quotes around strings in Arguments: <code>&apos;level&apos;</code> or <code>&quot;hello world&quot;</code>.
            Each character gets its own box with its index, and index variables work the same way as with arrays.
            Single characters, like <code>ch</code> in a loop, only show in the Variables panel.
          </p>
          <Example id="strings" onTry={onTry} />
        </section>

        <section id="maps">
          <h2>Hash maps and sets</h2>
          <p>
            Dicts are drawn as a key and value table. Sets are drawn as a row of values.
            A new entry turns green on the step it&apos;s added.
          </p>
          <p>
            A dict where every value is a list (like <code>{"{"}&quot;A&quot;: [&quot;B&quot;]{"}"}</code>) is drawn as a graph instead.
          </p>
          <Example id="maps" onTry={onTry} />
        </section>

        <section id="linked">
          <h2>Linked lists</h2>
          <p>
            Make the list in Arguments with <code>build_list</code>. <code>build_list([1, 2, 3])</code> builds
            1 → 2 → 3 and passes in the head. In your code, use <code>.val</code> and <code>.next</code>.
            <code>ListNode(val, next)</code> is already defined, so you can create nodes without writing the class.
            If you write your own node class, keep the attribute names <code>val</code> and <code>next</code>.
          </p>
          <p>
            Variables that point into the list, like <code>prev</code>, <code>curr</code>, <code>slow</code> and <code>fast</code>,
            show up as labels above their node. If the list gets split, for example while reversing it, the
            pieces are drawn separately. A list that loops back on itself is marked as a cycle.
          </p>
          <Example id="linked" onTry={onTry} />
        </section>

        <section id="trees">
          <h2>Binary trees</h2>
          <p>
            Make the tree in Arguments with <code>build_tree</code>. List the values level by level, left to right,
            with <code>None</code> for a missing child. It&apos;s the same format LeetCode uses:
          </p>
          <pre className="inline-pre">{`build_tree([3, 9, 20, None, None, 15, 7])

      3
     / \\
    9   20
       /  \\
      15   7`}</pre>
          <p>
            In your code, use <code>.val</code>, <code>.left</code> and <code>.right</code>. <code>TreeNode</code> is already defined.
            Any object with <code>val</code>, <code>left</code> and <code>right</code> counts as a tree node, so your own class works too.
          </p>
          <p>
            In a recursive function, each call only sees its own subtree. The app also draws the full tree from the
            first call and labels the node the current call is on.
          </p>
          <Example id="trees" onTry={onTry} />
        </section>

        <section id="graphs">
          <h2>Graphs</h2>
          <p>There are two ways to pass a graph:</p>
          <ul>
            <li>A dict of neighbor lists: <code>{"{"}&quot;A&quot;: [&quot;B&quot;, &quot;C&quot;], &quot;B&quot;: [&quot;D&quot;], &quot;C&quot;: [&quot;D&quot;], &quot;D&quot;: []{"}"}</code></li>
            <li>A list of neighbor lists, where node <em>i</em> is at index <em>i</em>. The parameter has to be called
              <code>graph</code> or <code>adj</code>, otherwise it&apos;s drawn as an ordinary list.
              <code>[[1, 2], [3], [3], []]</code> means 0 → 1, 0 → 2, 1 → 3, 2 → 3.</li>
          </ul>
          <p>
            If every edge has a matching edge back, the graph is drawn without arrows. Weighted neighbors like
            <code>[(1, 4), (2, 7)]</code> work: the first number is the neighbor.
          </p>
          <p>
            The node stored in <code>node</code>, <code>curr</code>, <code>u</code>, <code>v</code> or <code>neighbor</code> is
            blue. Nodes inside <code>visited</code> or <code>seen</code> are green.
          </p>
          <Example id="graphs" onTry={onTry} />
        </section>

        <section id="grids">
          <h2>Grids and DP tables</h2>
          <p>
            A list of lists where every row is the same length is drawn as a table: matrices, game boards, 2D DP.
            The cell at <code>[r][c]</code>, <code>[i][j]</code> or <code>[row][col]</code> is highlighted when both values
            are inside the grid. Cells that change turn green, so you can watch a DP table fill up.
          </p>
          <Example id="grids" onTry={onTry} />
        </section>

        <section id="recursion">
          <h2>Recursion</h2>
          <p>
            The Call stack panel lists every call that hasn&apos;t returned yet, with its arguments, newest at the top.
            The Variables panel and the drawings show the current call only. When a call returns, the message
            above the drawings shows the value it returned.
          </p>
          <Example id="recursion" onTry={onTry} />
        </section>

        <section id="programs">
          <h2>Programs</h2>
          <p>
            If your code does something at the top level, such as calling <code>print()</code>, calling a function or
            running a loop, it runs as a program from the first line to the last. Arguments and Expected output
            are hidden because nothing is passed in. Anything you print shows in the Output panel at the step it was printed.
          </p>
          <p>
            Assigning a constant at the top level, like <code>MOD = 10**9 + 7</code>, doesn&apos;t count.
            The code still runs as a function.
          </p>
          <Example id="programs" onTry={onTry} />
        </section>

        <section id="names">
          <h2>Variable names</h2>
          <p>
            The app decides what to label by looking at variable names. Your code runs the same with any names.
            With other names, you only lose the labels.
          </p>
          <table className="guide-table">
            <tbody>
              <tr>
                <th>Index labels on arrays and strings</th>
                <td><code>i j k l r left right lo hi low high mid start end p q idx index slow fast ptr pos</code>, and anything ending in <code>_idx</code> or <code>_index</code></td>
              </tr>
              <tr>
                <th>Grid cell</th>
                <td><code>r, c</code> · <code>i, j</code> · <code>row, col</code> · <code>x, y</code> · <code>nr, nc</code></td>
              </tr>
              <tr>
                <th>Current graph node</th>
                <td><code>node curr cur current u v neighbor neighbour nei vertex</code></td>
              </tr>
              <tr>
                <th>Visited graph nodes</th>
                <td><code>visited seen vis explored</code></td>
              </tr>
              <tr>
                <th>List of lists drawn as a graph</th>
                <td><code>graph adj adj_list adjacency g</code></td>
              </tr>
            </tbody>
          </table>
        </section>

        <section id="problems">
          <h2>When something looks off</h2>
          <dl className="faq">
            <dt>&quot;Couldn&apos;t read your arguments&quot;</dt>
            <dd>The Arguments box isn&apos;t valid Python. Strings need quotes, and trees and linked lists need
              <code>build_tree(...)</code> or <code>build_list(...)</code>.</dd>

            <dt>Nothing is drawn</dt>
            <dd>The current step has no lists, strings, dicts or nodes yet, only numbers. Those are in the
              Variables panel. Step forward a few times.</dd>

            <dt>The wrong function ran</dt>
            <dd>The app always runs the last function in the file. Move the one you want to the bottom.</dd>

            <dt>&quot;Stopped after 1500 steps&quot;</dt>
            <dd>Usually an infinite loop: check that your loop variable actually changes. If the loop is fine,
              try a smaller input.</dd>

            <dt>The picked inputs don&apos;t fit the problem</dt>
            <dd>The app can tell what type of data a parameter needs, but not what the problem is about.
              Type your own arguments.</dd>

            <dt>A graph shows up as a list or a grid</dt>
            <dd>Name the variable <code>graph</code> or <code>adj</code>, or pass a dict.</dd>
          </dl>
        </section>
      </article>
    </div>
  );
}
