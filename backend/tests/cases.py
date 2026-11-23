"""Test cases: real DSA problems with correct answers, buggy answers, and edge cases.

Each case:
  name, code, args, expected      -> what the user types
  want: dict of checks on the tracer response
     mode        "function" / "script"
     finished    True / False
     passed      True / False / None
     error       substring of the final error message
     guessed     substring of guessed_args
     stdout      substring of printed output
     note        substring of the compare note
  views: kinds the frontend should draw at some step (checked in render test)
"""
from textwrap import dedent as d

CASES = []


def case(name, code, args="", expected="", views=(), **want):
    CASES.append({"name": name, "code": d(code).strip("\n"), "args": args, "expected": expected,
                  "want": want, "views": list(views)})


# ---------------------------------------------------------------- arrays
case("two sum (hash map)", """
    def twoSum(nums, target):
        seen = {}
        for i, n in enumerate(nums):
            if target - n in seen:
                return [seen[target - n], i]
            seen[n] = i
    """, "[2, 7, 11, 15], 9", "[0, 1]", views=["array", "map"], passed=True)

case("best time to buy and sell stock", """
    def maxProfit(prices):
        low, best = prices[0], 0
        for p in prices:
            low = min(low, p)
            best = max(best, p - low)
        return best
    """, "[7, 1, 5, 3, 6, 4]", "5", views=["array"], passed=True)

case("kadane max subarray with negatives", """
    def maxSubArray(nums):
        best = cur = nums[0]
        for x in nums[1:]:
            cur = max(x, cur + x)
            best = max(best, cur)
        return best
    """, "[-2, 1, -3, 4, -1, 2, 1, -5, 4]", "6", views=["array"], passed=True)

case("move zeroes in place, returns None", """
    def moveZeroes(nums):
        pos = 0
        for i in range(len(nums)):
            if nums[i] != 0:
                nums[pos], nums[i] = nums[i], nums[pos]
                pos += 1
    """, "[0, 1, 0, 3, 12]", "[1, 3, 12, 0, 0]", views=["array"], passed=True)

case("in-place sort wrong answer", """
    def sort_in_place(nums):
        nums.reverse()
    """, "[1, 2, 3]", "[1, 2, 3]", passed=False)

case("product except self", """
    def productExceptSelf(nums):
        n = len(nums)
        out = [1] * n
        left = 1
        for i in range(n):
            out[i] = left
            left *= nums[i]
        right = 1
        for i in range(n - 1, -1, -1):
            out[i] *= right
            right *= nums[i]
        return out
    """, "[1, 2, 3, 4]", "[24, 12, 8, 6]", views=["array"], passed=True)

case("binary search off-by-one bug (infinite loop)", """
    def search(nums, target):
        lo, hi = 0, len(nums) - 1
        while lo <= hi:
            mid = (lo + hi) // 2
            if nums[mid] < target:
                lo = mid
            elif nums[mid] > target:
                hi = mid - 1
            else:
                return mid
        return -1
    """, "[1, 3, 5, 7], 7", "3", finished=False, error="infinite loop")

case("empty list input", """
    def total(nums):
        s = 0
        for x in nums:
            s += x
        return s
    """, "[]", "0", passed=True)

case("float answer close enough", """
    def average(nums):
        return sum(nums) / len(nums)
    """, "[0.1, 0.2]", "0.15", passed=True)

case("huge list (10k items)", """
    def find_max(nums):
        best = nums[0]
        for x in nums[:300]:
            if x > best:
                best = x
        return best
    """, "list(range(10000))", "299", passed=True)

case("big integers (factorial 25)", """
    def fact(n):
        out = 1
        for i in range(2, n + 1):
            out *= i
        return out
    """, "25", "15511210043330985984000000", passed=True)

case("inf and nan values", """
    def f(nums):
        best = float("inf")
        weird = float("nan")
        for x in nums:
            best = min(best, x)
        return best
    """, "[3, 1, 2]", "1", passed=True)

case("negative numbers and zeros as bars", """
    def neg(nums):
        return [x * -1 for x in nums]
    """, "[0, 0, -5, 3]", "[0, 0, 5, -3]", passed=True)

case("mixed list with None", """
    def f(n):
        dp = [None] * n
        dp[0] = 1
        return dp
    """, "3", "[1, None, None]", passed=True)

case("answer order differs (any order allowed)", """
    def twoSum(nums, target):
        seen = {}
        for i, n in enumerate(nums):
            if target - n in seen:
                return [i, seen[target - n]]
            seen[n] = i
    """, "[2, 7, 11, 15], 9", "[0, 1]", passed=False, note="different order")

# ---------------------------------------------------------------- strings
case("valid anagram", """
    def isAnagram(s, t):
        if len(s) != len(t):
            return False
        count = {}
        for a, b in zip(s, t):
            count[a] = count.get(a, 0) + 1
            count[b] = count.get(b, 0) - 1
        return all(v == 0 for v in count.values())
    """, "'anagram', 'nagaram'", "True", views=["string", "map"], passed=True)

case("longest substring without repeating", """
    def lengthOfLongestSubstring(s):
        seen = {}
        left = best = 0
        for right, ch in enumerate(s):
            if ch in seen and seen[ch] >= left:
                left = seen[ch] + 1
            seen[ch] = right
            best = max(best, right - left + 1)
        return best
    """, "'abcabcbb'", "3", views=["string", "map"], passed=True)

case("unicode and emoji strings", """
    def rev(s):
        return s[::-1]
    """, "'héllo👋'", "'👋olléh'", passed=True)

case("string with quotes and backslash", """
    def same(s):
        return s
    """, r"""'it\'s a "test" \\ ok'""", r"""'it\'s a "test" \\ ok'""", passed=True)

case("group anagrams (dict of lists is NOT a graph)", """
    def groupAnagrams(strs):
        groups = {}
        for w in strs:
            key = "".join(sorted(w))
            groups.setdefault(key, []).append(w)
        return list(groups.values())
    """, "['eat', 'tea', 'tan', 'ate', 'nat', 'bat']", "[['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']]",
     views=["map", "array"], passed=True)

case("valid parentheses with stack", """
    def isValid(s):
        pairs = {')': '(', ']': '[', '}': '{'}
        stack = []
        for ch in s:
            if ch in pairs:
                if not stack or stack.pop() != pairs[ch]:
                    return False
            else:
                stack.append(ch)
        return not stack
    """, "'([)]'", "False", views=["string", "array"], passed=True)

# ---------------------------------------------------------------- hash maps / sets / heaps
case("contains duplicate (set)", """
    def containsDuplicate(nums):
        seen = set()
        for n in nums:
            if n in seen:
                return True
            seen.add(n)
        return False
    """, "[1, 2, 3, 1]", "True", views=["set"], passed=True)

case("top k frequent with heapq and Counter", """
    import heapq
    from collections import Counter

    def topKFrequent(nums, k):
        count = Counter(nums)
        heap = []
        for num, c in count.items():
            heapq.heappush(heap, (c, num))
            if len(heap) > k:
                heapq.heappop(heap)
        return sorted(num for c, num in heap)
    """, "[1, 1, 1, 2, 2, 3], 2", "[1, 2]", views=["map", "array"], passed=True)

case("set of tuples (grid visited)", """
    def f(n):
        visited = set()
        for r in range(n):
            for c in range(n):
                visited.add((r, c))
        return len(visited)
    """, "2", "4", views=["set"], passed=True)

case("dict with tuple and int keys", """
    def f():
        memo = {(0, 1): 5, 3: 'x'}
        return memo[(0, 1)]
    """, "", "5", passed=True)

# ---------------------------------------------------------------- linked lists
case("reverse linked list", """
    def reverseList(head):
        prev = None
        while head:
            nxt = head.next
            head.next = prev
            prev = head
            head = nxt
        return prev
    """, "build_list([1, 2, 3, 4, 5])", "build_list([5, 4, 3, 2, 1])", views=["linked"], passed=True)

case("merge two sorted lists", """
    def mergeTwoLists(l1, l2):
        dummy = tail = ListNode()
        while l1 and l2:
            if l1.val < l2.val:
                tail.next, l1 = l1, l1.next
            else:
                tail.next, l2 = l2, l2.next
            tail = tail.next
        tail.next = l1 or l2
        return dummy.next
    """, "build_list([1, 2, 4]), build_list([1, 3, 4])", "build_list([1, 1, 2, 3, 4, 4])",
     views=["linked"], passed=True)

case("linked list cycle (build_list with pos)", """
    def hasCycle(head):
        slow = fast = head
        while fast and fast.next:
            slow = slow.next
            fast = fast.next.next
            if slow is fast:
                return True
        return False
    """, "build_list([3, 2, 0, -4], pos=1)", "True", views=["linked"], passed=True)

case("empty linked list", """
    def length(head):
        n = 0
        while head:
            n += 1
            head = head.next
        return n
    """, "build_list([])", "0", passed=True)

case("merge k lists guessed (List[Optional[ListNode]])", """
    from typing import List, Optional
    import heapq

    class Solution:
        def mergeKLists(self, lists: List[Optional[ListNode]]) -> Optional[ListNode]:
            vals = []
            for node in lists:
                while node:
                    vals.append(node.val)
                    node = node.next
            return sorted(vals)
    """, "", "", guessed="[build_list(", finished=True)

# ---------------------------------------------------------------- trees
case("max depth", """
    def maxDepth(root):
        if not root:
            return 0
        return 1 + max(maxDepth(root.left), maxDepth(root.right))
    """, "build_tree([3, 9, 20, None, None, 15, 7])", "3", views=["tree"], passed=True)

case("invert tree, compare trees", """
    def invertTree(root):
        if root:
            root.left, root.right = invertTree(root.right), invertTree(root.left)
        return root
    """, "build_tree([4, 2, 7, 1, 3, 6, 9])", "build_tree([4, 7, 2, 9, 6, 3, 1])", views=["tree"], passed=True)

case("validate BST with defaults (guessed)", """
    def isValidBST(root, low=float('-inf'), high=float('inf')):
        if not root:
            return True
        if not low < root.val < high:
            return False
        return isValidBST(root.left, low, root.val) and isValidBST(root.right, root.val, high)
    """, "", "", guessed="build_tree", finished=True)

case("lowest common ancestor (node args)", """
    def lca(root, p, q):
        if not root or root.val == p or root.val == q:
            return root
        left = lca(root.left, p, q)
        right = lca(root.right, p, q)
        return root if left and right else left or right
    """, "build_tree([3, 5, 1, 6, 2, 0, 8]), 5, 1", "build_tree([3, 5, 1, 6, 2, 0, 8])", views=["tree"], passed=True)

case("empty tree", """
    def count(root):
        if root is None:
            return 0
        return 1 + count(root.left) + count(root.right)
    """, "build_tree([])", "0", passed=True)

case("very deep tree (skewed, 30 levels)", """
    def depth(root):
        d = 0
        while root:
            d += 1
            root = root.right
        return d
    """, "build_tree([1] + [None, 1] * 29)", "30", views=["tree"], passed=True)

case("tree with string values", """
    def leftmost(root):
        while root.left:
            root = root.left
        return root.val
    """, "build_tree(['m', 'f', 't', 'a'])", "'a'", views=["tree"], passed=True)

case("user-defined TreeNode class (LeetCode header)", """
    class TreeNode:
        def __init__(self, val=0, left=None, right=None):
            self.val = val
            self.left = left
            self.right = right

    class Solution:
        def sumTree(self, root: Optional[TreeNode]) -> int:
            if not root:
                return 0
            return root.val + self.sumTree(root.left) + self.sumTree(root.right)
    """, "build_tree([1, 2, 3])", "6", views=["tree"], passed=True)

case("level order BFS", """
    from collections import deque
    def levelOrder(root):
        if not root:
            return []
        out, q = [], deque([root])
        while q:
            out.append([n.val for n in q])
            for _ in range(len(q)):
                n = q.popleft()
                if n.left: q.append(n.left)
                if n.right: q.append(n.right)
        return out
    """, "build_tree([3, 9, 20, None, None, 15, 7])", "[[3], [9, 20], [15, 7]]", views=["tree"], passed=True)

# ---------------------------------------------------------------- graphs
case("number of islands", """
    def numIslands(grid):
        rows, cols = len(grid), len(grid[0])
        def sink(r, c):
            if 0 <= r < rows and 0 <= c < cols and grid[r][c] == '1':
                grid[r][c] = '0'
                for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    sink(r + dr, c + dc)
        count = 0
        for r in range(rows):
            for c in range(cols):
                if grid[r][c] == '1':
                    count += 1
                    sink(r, c)
        return count
    """, "[['1','1','0'],['0','1','0'],['0','0','1']]", "2", views=["grid"], passed=True)

case("course schedule (edges + defaultdict graph)", """
    from collections import defaultdict
    def canFinish(numCourses, prerequisites):
        graph = defaultdict(list)
        for a, b in prerequisites:
            graph[b].append(a)
        state = [0] * numCourses
        def dfs(u):
            if state[u] == 1: return False
            if state[u] == 2: return True
            state[u] = 1
            for v in graph[u]:
                if not dfs(v): return False
            state[u] = 2
            return True
        return all(dfs(c) for c in range(numCourses))
    """, "4, [[1, 0], [2, 1], [3, 2]]", "True", views=["graph"], passed=True)

case("dijkstra weighted graph", """
    import heapq
    def dijkstra(graph, start):
        dist = {node: float('inf') for node in graph}
        dist[start] = 0
        heap = [(0, start)]
        while heap:
            d, u = heapq.heappop(heap)
            if d > dist[u]:
                continue
            for v, w in graph[u]:
                if d + w < dist[v]:
                    dist[v] = d + w
                    heapq.heappush(heap, (dist[v], v))
        return dist
    """, "{'A': [('B', 1), ('C', 4)], 'B': [('C', 2)], 'C': []}, 'A'", "{'A': 0, 'B': 1, 'C': 3}",
     views=["graph", "map"], passed=True)

case("graph as list named adj with numbers", """
    def bfs(adj, start):
        seen = {start}
        order = [start]
        i = 0
        while i < len(order):
            for v in adj[order[i]]:
                if v not in seen:
                    seen.add(v)
                    order.append(v)
            i += 1
        return order
    """, "[[1, 2], [0, 3], [0], [1]], 0", "[0, 1, 2, 3]", views=["graph"], passed=True)

case("graph guessed from name", """
    def degree(graph, start):
        return len(graph[start])
    """, "", "", guessed="'A'", finished=True)

# ---------------------------------------------------------------- grids / dp
case("unique paths dp grid", """
    def uniquePaths(m, n):
        dp = [[1] * n for _ in range(m)]
        for i in range(1, m):
            for j in range(1, n):
                dp[i][j] = dp[i-1][j] + dp[i][j-1]
        return dp[-1][-1]
    """, "3, 7", "28", views=["grid"], passed=True)

case("big grid 60x60", """
    def count_ones(grid):
        total = 0
        for row in grid[:3]:
            total += sum(row)
        return total
    """, "[[1] * 60 for _ in range(60)]", "180", passed=True)

case("ragged list of lists (not a grid)", """
    def lens(rows):
        return [len(r) for r in rows]
    """, "[[1], [2, 3], [4, 5, 6]]", "[1, 2, 3]", passed=True)

case("coin change guessed", """
    def coinChange(coins, amount):
        dp = [0] + [float('inf')] * amount
        for a in range(1, amount + 1):
            for c in coins:
                if c <= a:
                    dp[a] = min(dp[a], dp[a - c] + 1)
        return dp[amount] if dp[amount] != float('inf') else -1
    """, "", "", guessed="[1, 2, 5], 11", finished=True)

case("board List[List[str]] guessed", """
    from typing import List
    def count_x(board: List[List[str]]) -> int:
        return sum(row.count('1') for row in board)
    """, "", "", guessed="'1'", finished=True)

case("intervals with type hint guessed", """
    from typing import List
    def merge(intervals: List[List[int]]) -> List[List[int]]:
        intervals.sort()
        out = [intervals[0]]
        for s, e in intervals[1:]:
            if s <= out[-1][1]:
                out[-1][1] = max(out[-1][1], e)
            else:
                out.append([s, e])
        return out
    """, "", "", guessed="[[1, 3], [2, 6]", finished=True)

# ---------------------------------------------------------------- recursion / memo
case("fibonacci with lru_cache", """
    from functools import lru_cache
    @lru_cache(maxsize=None)
    def fib(n):
        if n < 2:
            return n
        return fib(n - 1) + fib(n - 2)
    """, "15", "610", passed=True)

case("plain recursive fib too many steps", """
    def fib(n):
        if n < 2:
            return n
        return fib(n - 1) + fib(n - 2)
    """, "25", "75025", finished=False, error="1500 steps")

case("infinite recursion", """
    def f(n):
        return f(n + 1)
    """, "0", "", finished=False)

case("permutations with backtracking", """
    def permute(nums):
        out = []
        def back(path, rest):
            if not rest:
                out.append(path[:])
                return
            for i in range(len(rest)):
                path.append(rest[i])
                back(path, rest[:i] + rest[i+1:])
                path.pop()
        back([], nums)
        return out
    """, "[1, 2, 3]", "[[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]", passed=True)

case("generator function", """
    def evens(n):
        for i in range(n):
            if i % 2 == 0:
                yield i
    """, "6", "", finished=True)

case("deeply nested list", """
    def nest(n):
        x = []
        for _ in range(n):
            x = [x]
        return 1
    """, "400", "1", passed=True)

# ---------------------------------------------------------------- classes / design problems
case("design class MinStack (self attributes)", """
    class MinStack:
        def __init__(self):
            self.stack = []
            self.mins = []
        def push(self, x):
            self.stack.append(x)
            self.mins.append(min(x, self.mins[-1] if self.mins else x))
        def getMin(self):
            return self.mins[-1]

    s = MinStack()
    for x in [5, 3, 7, 1]:
        s.push(x)
    print(s.getMin())
    """, views=["array"], mode="script", stdout="1")

case("only a class, no usage", """
    class LRUCache:
        def __init__(self, capacity):
            self.cap = capacity
    """, finished=False, error="class")

case("Solution with helper method first", """
    class Solution:
        def climbStairs(self, n):
            a, b = 1, 1
            for _ in range(n):
                a, b = b, a + b
            return a
    """, "5", "8", passed=True)

# ---------------------------------------------------------------- programs
case("script with print and loop", """
    total = 0
    for i in range(5):
        total += i
    print("total", total)
    """, mode="script", stdout="total 10", finished=True)

case("if __name__ == '__main__'", """
    def double(x):
        return x * 2

    if __name__ == "__main__":
        print(double(21))
    """, mode="script", stdout="42", finished=True)

case("script error mid-way", """
    data = [1, 2, 3]
    print(data[5])
    """, mode="script", finished=False, error="IndexError")

case("sys.exit in script", """
    import sys
    print("before")
    sys.exit(0)
    print("after")
    """, mode="script", stdout="before")

case("exit() with message", """
    print("hi")
    exit("bye")
    """, mode="script", stdout="hi")

case("input() not supported", """
    name = input()
    print(name)
    """, mode="script", finished=False, error="input()")

case("print to real stdout (sys.__stdout__)", """
    import sys
    print("sneaky", file=sys.__stdout__)
    x = 1
    """, mode="script", finished=True)

case("lots of output", """
    for i in range(300):
        print("line", i, "x" * 40)
    """, mode="script", finished=True)

case("comments only", """
    # just a comment
    """, finished=False, error="nothing to run")

case("constant at top + function", """
    MOD = 10**9 + 7
    def f(n):
        return n % MOD
    """, "10**10", "999999937", mode="function", passed=True)

# ---------------------------------------------------------------- user errors
case("syntax error", """
    def f(x)
        return x
    """, "1", finished=False, error="SyntaxError")

case("indentation error", """
    def f(x):
    return x
    """, "1", finished=False, error="IndentationError")

case("tab/space mix", "def f(x):\n\tif x:\n        return 1\n\treturn 0", "1", finished=False, error="Error")

case("bad arguments", """
    def f(x):
        return x
    """, "[1, 2", finished=False, error="Couldn't read your arguments")

case("bad expected", """
    def f(x):
        return x
    """, "1", "[1", finished=False, error="expected output")

case("too many arguments", """
    def f(x):
        return x
    """, "1, 2", finished=False, error="TypeError")

case("argument uses undefined name", """
    def f(x):
        return x
    """, "foo", finished=False, error="NameError")

case("custom exception raised", """
    def f(x):
        if x < 0:
            raise ValueError("x must be positive")
        return x
    """, "-1", finished=False, error="x must be positive")

case("KeyError in dict", """
    def f(d):
        return d['missing']
    """, "{'a': 1}", finished=False, error="KeyError")

case("ZeroDivisionError", """
    def f(n):
        return 10 / n
    """, "0", finished=False, error="ZeroDivisionError")

case("windows line endings", "def f(x):\r\n    y = x + 1\r\n    return y\r\n", "1", "2", passed=True)

case("object with broken __repr__", """
    class Weird:
        def __repr__(self):
            raise RuntimeError("no repr")
    def f(n):
        w = Weird()
        return n
    """, "3", "3", passed=True)

case("object with val/left/right properties that are not nodes", """
    class Box:
        val = 1
        left = 'L'
        right = 'R'
    def f():
        b = Box()
        return b.val
    """, "", "1", passed=True)

case("returns a set, expected a set", """
    def uniq(nums):
        return set(nums)
    """, "[3, 1, 3]", "{1, 3}", passed=True)

case("returns tuple, expected list", """
    def pair():
        return (1, 2)
    """, "", "[1, 2]", passed=True)

case("no parameters, no arguments", """
    def hello():
        msg = 'hi'
        return msg
    """, "", "'hi'", passed=True)

case("args trailing comma", """
    def f(x):
        return x
    """, "5,", "5", passed=True)

case("multiline arguments", """
    def f(grid, k):
        return len(grid) + k
    """, "[[1, 2],\n [3, 4]],\n 1", "3", passed=True)

case("guess: unknown names default", """
    def mystery(a, b, c):
        return a
    """, "", "", finished=True)

case("guess: *args and **kwargs", """
    def f(x, *rest, **opts):
        return x
    """, "", "", finished=True)

case("guess: string hint for param a", """
    def addBinary(a: str, b: str) -> str:
        return bin(int(a, 2) + int(b, 2))[2:]
    """, "", "")

case("islands guessed (grid of '1' strings, no hint)", """
    def numIslands(grid):
        count = 0
        for r in range(len(grid)):
            for c in range(len(grid[0])):
                if grid[r][c] == '1':
                    count += 1
        return count
    """, "", "", guessed="'1'", finished=True)

# ---------------------------------------------------------------- round 3: pasted LeetCode inputs and more
case("LeetCode style keyword arguments", """
    def twoSum(nums, target):
        seen = {}
        for i, n in enumerate(nums):
            if target - n in seen:
                return [seen[target - n], i]
            seen[n] = i
    """, "nums = [2,7,11,15], target = 9", "[0,1]", passed=True)

case("LeetCode tree as plain list with null", """
    class Solution:
        def maxDepth(self, root: Optional[TreeNode]) -> int:
            if not root:
                return 0
            return 1 + max(self.maxDepth(root.left), self.maxDepth(root.right))
    """, "root = [3,9,20,null,null,15,7]", "3", views=["tree"], passed=True)

case("LeetCode linked list as plain list, expected as plain list", """
    def reverseList(head):
        prev = None
        while head:
            head.next, prev, head = prev, head, head.next
        return prev
    """, "head = [1,2,3,4,5]", "[5,4,3,2,1]", views=["linked"], passed=True)

case("LeetCode true/false", """
    def f(flag):
        return not flag
    """, "flag = true", "false", passed=True)

case("Solution __init__ needs arguments", """
    class Solution:
        def __init__(self, size):
            self.size = size
        def run(self, x):
            return x
    """, "1", finished=False, error="Solution")

case("mutual recursion", """
    def is_even(n):
        return True if n == 0 else is_odd(n - 1)
    def is_odd(n):
        return False if n == 0 else is_even(n - 1)
    """, "7", "True", passed=True)

case("walrus and match statement", """
    def f(cmd):
        match cmd:
            case [x, y]:
                return (n := x + y) * 2
            case _:
                return -1
    """, "[3, 4]", "14", passed=True)

case("lambda sort key", """
    def by_len(words):
        return sorted(words, key=lambda w: (len(w), w))
    """, "['ccc', 'a', 'bb']", "['a', 'bb', 'ccc']", passed=True)

case("big tree (100 nodes)", """
    def count(root):
        if not root:
            return 0
        return 1 + count(root.left) + count(root.right)
    """, "build_tree(list(range(100)))", "100", passed=True)

case("big graph (40 nodes)", """
    def deg(graph):
        return len(graph[0])
    """, "[[ (i + 1) % 40, (i + 2) % 40] for i in range(40)]", "2", passed=True)

case("many variables", """
    def f():
        a1=1;a2=2;a3=3;a4=4;a5=5;a6=6;a7=7;a8=8;a9=9;a10=10;a11=11;a12=12;a13=13;a14=14;a15=15
        return a15
    """, "", "15", passed=True)

case("keyword argument that doesn't exist", """
    def f(x):
        return x
    """, "y = 1", finished=False, error="TypeError")
