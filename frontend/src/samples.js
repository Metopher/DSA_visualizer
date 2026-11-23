// Example programs for the dropdown. One for each kind of data the app can draw.
// "args" and "expected" are Python, exactly as you would type them.

export const SAMPLES = [
  {
    name: "Bubble sort",
    group: "Arrays",
    args: "[5, 2, 4, 1]",
    expected: "[1, 2, 4, 5]",
    code: `def bubble_sort(arr):
    n = len(arr)
    for i in range(n):
        for j in range(n - i):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
    return arr`,
  },
  {
    name: "Binary search",
    group: "Arrays",
    args: "[1, 3, 5, 7, 9, 11, 13], 11",
    expected: "5",
    code: `def binary_search(nums, target):
    low, high = 0, len(nums) - 1
    while low <= high:
        mid = (low + high) // 2
        if nums[mid] == target:
            return mid
        elif nums[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1`,
  },
  {
    name: "Fibonacci with DP",
    group: "Arrays",
    args: "10",
    expected: "55",
    code: `def fib(n):
    if n <= 1:
        return n
    dp = [0] * (n + 1)
    dp[1] = 1
    for i in range(2, n + 1):
        dp[i] = dp[i - 1] + dp[i - 2]
    return dp[n]`,
  },
  {
    name: "Merge sort (recursion)",
    group: "Arrays",
    args: "[38, 27, 43, 3, 9, 82, 10]",
    expected: "[3, 9, 10, 27, 38, 43, 82]",
    code: `def merge_sort(arr):
    if len(arr) <= 1:
        return arr
    mid = len(arr) // 2
    left = merge_sort(arr[:mid])
    right = merge_sort(arr[mid:])

    merged = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            merged.append(left[i])
            i += 1
        else:
            merged.append(right[j])
            j += 1
    merged.extend(left[i:])
    merged.extend(right[j:])
    return merged`,
  },
  {
    name: "Valid palindrome",
    group: "Strings",
    args: "'racecar'",
    expected: "True",
    code: `def is_palindrome(s):
    left, right = 0, len(s) - 1
    while left < right:
        if s[left] != s[right]:
            return False
        left += 1
        right -= 1
    return True`,
  },
  {
    name: "Two sum",
    group: "Hash maps",
    args: "[3, 8, 11, 2, 15], 13",
    expected: "[2, 3]",
    code: `def two_sum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        need = target - num
        if need in seen:
            return [seen[need], i]
        seen[num] = i
    return []`,
  },
  {
    name: "Reverse a linked list",
    group: "Linked lists",
    args: "build_list([1, 2, 3, 4])",
    expected: "build_list([4, 3, 2, 1])",
    code: `def reverse_list(head):
    prev = None
    curr = head
    while curr:
        nxt = curr.next
        curr.next = prev
        prev = curr
        curr = nxt
    return prev`,
  },
  {
    name: "Max depth of a tree",
    group: "Trees",
    args: "build_tree([3, 9, 20, None, None, 15, 7])",
    expected: "3",
    code: `def max_depth(root):
    if root is None:
        return 0
    left = max_depth(root.left)
    right = max_depth(root.right)
    return 1 + max(left, right)`,
  },
  {
    name: "Level order traversal",
    group: "Trees",
    args: "build_tree([1, 2, 3, 4, 5, None, 6])",
    expected: "[[1], [2, 3], [4, 5, 6]]",
    code: `from collections import deque

def level_order(root):
    levels = []
    queue = deque([root])
    while queue:
        level = []
        for _ in range(len(queue)):
            node = queue.popleft()
            level.append(node.val)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        levels.append(level)
    return levels`,
  },
  {
    name: "Breadth-first search",
    group: "Graphs",
    args: `{"A": ["B", "C"], "B": ["A", "D", "E"], "C": ["A", "F"], "D": ["B"], "E": ["B", "F"], "F": ["C", "E"]}, "A"`,
    expected: `["A", "B", "C", "D", "E", "F"]`,
    code: `from collections import deque

def bfs(graph, start):
    visited = {start}
    queue = deque([start])
    order = []
    while queue:
        node = queue.popleft()
        order.append(node)
        for neighbor in graph[node]:
            if neighbor not in visited:
                visited.add(neighbor)
                queue.append(neighbor)
    return order`,
  },
  {
    name: "Number of islands",
    group: "Grids",
    args: `[["1", "1", "0", "0", "0"],
 ["1", "1", "0", "0", "0"],
 ["0", "0", "1", "0", "0"],
 ["0", "0", "0", "1", "1"]]`,
    expected: "3",
    code: `def num_islands(grid):
    rows, cols = len(grid), len(grid[0])
    count = 0

    def sink(r, c):
        if r < 0 or c < 0 or r >= rows or c >= cols or grid[r][c] != "1":
            return
        grid[r][c] = "0"
        sink(r + 1, c)
        sink(r - 1, c)
        sink(r, c + 1)
        sink(r, c - 1)

    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "1":
                count += 1
                sink(r, c)
    return count`,
  },
];
