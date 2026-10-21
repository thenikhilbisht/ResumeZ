"""
Curated DSA Curriculum Dataset for ResumeZ AI

This module defines verified topic roadmaps, real-world engineering justifications,
and curated problem sets with verified practice links and credible public interview
report disclosures.

Ethical Integrity Notice:
- Company tags reflect public candidate interview experiences (e.g., LeetCode Discuss,
  Glassdoor interview archives, public tech blogs).
- Never claim to have insider or leaked interview questions.
- Technology companies rotate interview questions regularly.
"""

from typing import Any

# Topics covering the 14 core computer science foundations
DSA_TOPICS: list[dict[str, Any]] = [
    {
        "slug": "arrays",
        "name": "Arrays & Dynamic Sizing",
        "why_it_matters": (
            "Arrays provide contiguous memory layout and O(1) random access, maximizing CPU "
            "L1/L2 cache locality. Understanding vector growth strategies, in-place modifications, "
            "and prefix sums is essential for designing high-throughput data processing pipelines."
        ),
        "real_world_use_case": (
            "Columnar storage formats (Apache Parquet), in-memory analytics engines (DuckDB), "
            "and network packet buffer ring buffers."
        ),
        "role_relevance": "Fundamental across all roles: Frontend, Backend, SDE I, SDE II, and System Engineers.",
        "estimated_study_hours": 8,
    },
    {
        "slug": "strings",
        "name": "Strings & Character Manipulation",
        "why_it_matters": (
            "Text processing powers serialization (JSON/Protobuf), search tokenization, and protocol parsers. "
            "Mastering immutable vs mutable strings, rune/codepoint encoding (UTF-8), and rolling hashes "
            "prevents memory amplification and buffer overflows."
        ),
        "real_world_use_case": (
            "URL routing dispatchers, web template engines, HTTP header parsers, and log ingestion filters."
        ),
        "role_relevance": "Critical for full-stack, backend APIs, data pipelines, and online assessments (e.g. TCS, Amazon).",
        "estimated_study_hours": 6,
    },
    {
        "slug": "hashing",
        "name": "Hashing & Hash Tables",
        "why_it_matters": (
            "Hash tables provide average O(1) lookups, insertions, and deletions. Understanding collision resolution "
            "(chaining vs open addressing), load factors, and cryptographic vs non-cryptographic hash functions "
            "is vital for designing scalable distributed caches and in-memory key-value databases."
        ),
        "real_world_use_case": (
            "Redis key lookups, distributed hash rings in Amazon DynamoDB, HTTP request deduplication, and database joins."
        ),
        "role_relevance": "Heavily tested in technical screens for Google, Amazon, Meta, and startup system design rounds.",
        "estimated_study_hours": 8,
    },
    {
        "slug": "two-pointers",
        "name": "Two Pointers & Sliding Window",
        "why_it_matters": (
            "Reduces brute-force O(N^2) time complexities to optimal O(N) single-pass scans with O(1) space. "
            "This technique underpins stream processing, rate limit window tracking, and real-time audio/video streaming."
        ),
        "real_world_use_case": (
            "Sliding-window API rate limiters (Redis sliding window log), TCP congestion control windows, and telemetry anomaly detection."
        ),
        "role_relevance": "Core interview pattern at Meta, Google, and Amazon for medium-difficulty problem solving.",
        "estimated_study_hours": 10,
    },
    {
        "slug": "binary-search",
        "name": "Binary Search & Monotonic Spaces",
        "why_it_matters": (
            "Binary search cuts search spaces from O(N) to O(log N). Beyond sorted arrays, searching over "
            "monotonic solution spaces ('binary search the answer') is one of the most powerful optimization patterns in engineering."
        ),
        "real_world_use_case": (
            "Database B+Tree index lookups, git bisect for root-causing regression commits, and auto-scaling threshold discovery."
        ),
        "role_relevance": "High frequency in Google and Amazon interviews for testing edge-case discipline and boundary handling.",
        "estimated_study_hours": 10,
    },
    {
        "slug": "linked-lists",
        "name": "Linked Lists & Pointer Manipulation",
        "why_it_matters": (
            "Linked structures provide O(1) insertion/deletion once a node reference is held. Understanding "
            "cycle detection (Floyd's algorithm) and pointer rewiring builds robust intuition for pointer management and memory layout."
        ),
        "real_world_use_case": (
            "LRU Cache doubly-linked eviction lists, OS kernel free memory lists, and block allocators."
        ),
        "role_relevance": "Standard screening topic in junior, college campus (TCS, Infosys, Amazon), and mid-level assessments.",
        "estimated_study_hours": 7,
    },
    {
        "slug": "stacks",
        "name": "Stacks & Monotonic Sequences",
        "why_it_matters": (
            "LIFO semantics model function call frames, backtrack state, and bracket matching. "
            "Monotonic stacks efficiently solve 'next greater element' queries in linear time."
        ),
        "real_world_use_case": (
            "Browser navigation history, compiler syntax validation, undo/redo buffers, and expression calculators."
        ),
        "role_relevance": "Frequent in Amazon and Microsoft coding rounds.",
        "estimated_study_hours": 8,
    },
    {
        "slug": "queues",
        "name": "Queues, Deques & Buffers",
        "why_it_matters": (
            "FIFO semantics govern asynchronous messaging, task scheduling, and breadth-first search. "
            "Circular deques enable double-ended operations without expensive array shifts."
        ),
        "real_world_use_case": (
            "RabbitMQ / Kafka consumer queues, thread pool work-stealing deques, and web crawler URL queues."
        ),
        "role_relevance": "Vital for backend engineers, system engineers, and asynchronous event-driven system architecture.",
        "estimated_study_hours": 6,
    },
    {
        "slug": "trees",
        "name": "Trees & Binary Search Trees",
        "why_it_matters": (
            "Hierarchical relationships model file systems, organization hierarchies, and DOM nodes. "
            "Self-balancing BSTs guarantee logarithmic operations, while tree traversals (pre/in/post/level) "
            "form the backbone of compiler AST optimization."
        ),
        "real_world_use_case": (
            "Virtual DOM reconciliation in React, filesystem directory trees, and SQL parse tree analyzers."
        ),
        "role_relevance": "Universally prioritized across Google, Meta, Amazon, and Microsoft software engineering rounds.",
        "estimated_study_hours": 14,
    },
    {
        "slug": "heaps",
        "name": "Heaps & Priority Queues",
        "why_it_matters": (
            "Heaps maintain dynamic order for top-K elements in O(log N) time without continuously sorting the whole collection. "
            "They are the building block for graph shortest path algorithms and median streaming."
        ),
        "real_world_use_case": (
            "Operating system CPU process schedulers, Dijkstra shortest path routing, and live leaderboard systems."
        ),
        "role_relevance": "Crucial for backend, infrastructure, and top-tier tech interviews (Google, Meta, Uber).",
        "estimated_study_hours": 8,
    },
    {
        "slug": "graphs",
        "name": "Graphs & Network Traversals",
        "why_it_matters": (
            "Graphs model interconnected relationships: social networks, road networks, and dependency DAGs. "
            "Mastering BFS (shortest unweighted path), DFS (connected components), topological sorting (build order), "
            "and Union-Find is indispensable for complex real-world systems."
        ),
        "real_world_use_case": (
            "Package dependency resolution (npm/pip), Google Maps route finding, garbage collector cycle detection, and social graph friends-of-friends."
        ),
        "role_relevance": "Top differentiator for SDE II, Google, Meta, and senior backend engineer interviews.",
        "estimated_study_hours": 16,
    },
    {
        "slug": "recursion",
        "name": "Recursion & Divide and Conquer",
        "why_it_matters": (
            "Breaks down complex problems into smaller self-similar subproblems. Cultivates recursive thinking, "
            "recurrence relation analysis (Master Theorem), and stack depth safety management."
        ),
        "real_world_use_case": (
            "Merge sort / Quick sort distributed algorithms, MapReduce partitioning, and nested JSON schema validators."
        ),
        "role_relevance": "Fundamental requirement for entry-level, campus hiring, and recursive data structure manipulation.",
        "estimated_study_hours": 8,
    },
    {
        "slug": "backtracking",
        "name": "Backtracking & State Exploration",
        "why_it_matters": (
            "Systematically explores decision trees and prunes invalid search branches early. Teaches state-space "
            "search, combinatorial generation, and constraint satisfaction."
        ),
        "real_world_use_case": (
            "SAT solvers, route planners with vehicle capacity constraints, compiler register allocation, and puzzle solving."
        ),
        "role_relevance": "Commonly assessed in Google, Amazon, and Meta interviews for testing recursion hygiene and pruning.",
        "estimated_study_hours": 10,
    },
    {
        "slug": "greedy",
        "name": "Greedy Algorithms & Interval Scheduling",
        "why_it_matters": (
            "Makes locally optimal choices to achieve a global optimum when the greedy choice property and optimal "
            "substructure hold. Essential for interval scheduling, resource allocation, and data compression."
        ),
        "real_world_use_case": (
            "Huffman coding compression, GPU shader task scheduling, meeting room calendar optimization, and currency exchange arbitrage."
        ),
        "role_relevance": "High frequency in Amazon and Google interviews for testing proof of correctness and edge handling.",
        "estimated_study_hours": 9,
    },
    {
        "slug": "dynamic-programming",
        "name": "Dynamic Programming & Memoization",
        "why_it_matters": (
            "Eliminates exponential recomputation by caching overlapping subproblem results. Teaches optimal substructure "
            "decomposition, 1D/2D state transitions, and space-optimized rolling arrays."
        ),
        "real_world_use_case": (
            "Diff engines (git diff Myers algorithm), text autocompletion spell-check (Levenshtein distance), and packet routing economics."
        ),
        "role_relevance": "Benchmark filter in Google, Meta, Amazon, and top product firm rounds for problem-solving rigor.",
        "estimated_study_hours": 18,
    },
]

# Curated benchmark questions with working links and credible public interview report tags
DSA_PROBLEMS: list[dict[str, Any]] = [
    # Arrays & Hashing
    {
        "id": "two-sum",
        "title": "Two Sum",
        "topic": "hashing",
        "difficulty": "Easy",
        "summary": "Given an array of integers and an integer target, return indices of the two numbers such that they add up to target using an O(N) hash map lookup.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/two-sum/",
        "company_tags": ["Google", "Amazon", "Meta", "TCS", "Microsoft"],
        "company_source_notes": "Frequently reported in public candidate debriefs across Google, Amazon, and TCS technical rounds.",
        "is_company_reported": True,
    },
    {
        "id": "best-time-to-buy-and-sell-stock",
        "title": "Best Time to Buy and Sell Stock",
        "topic": "arrays",
        "difficulty": "Easy",
        "summary": "Find maximum single-transaction profit by identifying the lowest historical price and computing forward delta in a single pass.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/best-time-to-buy-and-sell-stock/",
        "company_tags": ["Amazon", "TCS", "Microsoft"],
        "company_source_notes": "Reported in Amazon SDE I and TCS Digital initial assessment rounds.",
        "is_company_reported": True,
    },
    {
        "id": "contains-duplicate",
        "title": "Contains Duplicate",
        "topic": "hashing",
        "difficulty": "Easy",
        "summary": "Check whether any value appears at least twice in an integer array using a hash set for O(N) time and O(N) space.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/contains-duplicate/",
        "company_tags": ["Amazon", "TCS"],
        "company_source_notes": "Reported in campus screening assessments for entry-level software engineering.",
        "is_company_reported": True,
    },
    {
        "id": "valid-anagram",
        "title": "Valid Anagram",
        "topic": "hashing",
        "difficulty": "Easy",
        "summary": "Determine if two strings are anagrams using frequency counters or fixed-size 26-character frequency arrays.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/valid-anagram/",
        "company_tags": ["Amazon", "TCS", "Google"],
        "company_source_notes": "Reported in Amazon and TCS screening rounds testing string and hash counter foundations.",
        "is_company_reported": True,
    },
    {
        "id": "group-anagrams",
        "title": "Group Anagrams",
        "topic": "hashing",
        "difficulty": "Medium",
        "summary": "Group an array of strings into anagram clusters by using sorted string keys or character-count tuples as hash keys.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/group-anagrams/",
        "company_tags": ["Amazon", "Google", "Meta"],
        "company_source_notes": "Reported in Amazon and Google mid-level backend phone screens.",
        "is_company_reported": True,
    },
    {
        "id": "top-k-frequent-elements",
        "title": "Top K Frequent Elements",
        "topic": "heaps",
        "difficulty": "Medium",
        "summary": "Return the k most frequent elements using either a min-heap of size k in O(N log k) or bucket sort in O(N) linear time.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/top-k-frequent-elements/",
        "company_tags": ["Amazon", "Google", "Meta"],
        "company_source_notes": "Reported in public candidate interview debriefs at Google and Amazon.",
        "is_company_reported": True,
    },
    # Two Pointers & Sliding Window
    {
        "id": "valid-palindrome",
        "title": "Valid Palindrome",
        "topic": "two-pointers",
        "difficulty": "Easy",
        "summary": "Determine if a string is a palindrome considering only alphanumeric characters and ignoring cases with two pointers.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/valid-palindrome/",
        "company_tags": ["Meta", "TCS", "Microsoft"],
        "company_source_notes": "Reported in Meta screening and TCS Digital rounds.",
        "is_company_reported": True,
    },
    {
        "id": "two-sum-ii-input-array-is-sorted",
        "title": "Two Sum II - Input Array Is Sorted",
        "topic": "two-pointers",
        "difficulty": "Medium",
        "summary": "Find two indices that sum to target in a sorted 1-indexed array using two converging pointers in O(N) time and O(1) space.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/",
        "company_tags": ["Amazon", "Google"],
        "company_source_notes": "Commonly cited in public interview debriefs testing two-pointer convergence.",
        "is_company_reported": True,
    },
    {
        "id": "3sum",
        "title": "3Sum",
        "topic": "two-pointers",
        "difficulty": "Medium",
        "summary": "Find all unique triplets in the array which gives the sum of zero by sorting and running two-pointer scans while skipping duplicates.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/3sum/",
        "company_tags": ["Meta", "Amazon", "Google", "Microsoft"],
        "company_source_notes": "Consistently reported as one of the top asked interview questions at Meta and Amazon.",
        "is_company_reported": True,
    },
    {
        "id": "container-with-most-water",
        "title": "Container With Most Water",
        "topic": "two-pointers",
        "difficulty": "Medium",
        "summary": "Find two lines that together with the x-axis form a container containing the most water using greedy inward pointer stepping.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/container-with-most-water/",
        "company_tags": ["Google", "Amazon"],
        "company_source_notes": "Frequently cited in Google onsite and Amazon online assessments.",
        "is_company_reported": True,
    },
    {
        "id": "longest-substring-without-repeating-characters",
        "title": "Longest Substring Without Repeating Characters",
        "topic": "two-pointers",
        "difficulty": "Medium",
        "summary": "Find the length of the longest substring without repeating characters using a sliding window and character-index map.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/longest-substring-without-repeating-characters/",
        "company_tags": ["Amazon", "Google", "Microsoft"],
        "company_source_notes": "Classic sliding window benchmark reported across Amazon and Google technical rounds.",
        "is_company_reported": True,
    },
    # Binary Search
    {
        "id": "binary-search",
        "title": "Binary Search",
        "topic": "binary-search",
        "difficulty": "Easy",
        "summary": "Search a target value inside a sorted ascending array in O(log N) runtime complexity with safe midpoint calculation.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/binary-search/",
        "company_tags": ["TCS", "Amazon", "Microsoft"],
        "company_source_notes": "Fundamental baseline problem in TCS, Infosys, and Amazon junior engineering interviews.",
        "is_company_reported": True,
    },
    {
        "id": "search-in-rotated-sorted-array",
        "title": "Search in Rotated Sorted Array",
        "topic": "binary-search",
        "difficulty": "Medium",
        "summary": "Search a target value in an array rotated at some pivot in O(log N) time by inspecting which half is strictly monotonic.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/search-in-rotated-sorted-array/",
        "company_tags": ["Google", "Amazon", "Meta", "Microsoft"],
        "company_source_notes": "Frequently reported in Google onsite and Amazon SDE II technical interviews.",
        "is_company_reported": True,
    },
    {
        "id": "find-minimum-in-rotated-sorted-array",
        "title": "Find Minimum in Rotated Sorted Array",
        "topic": "binary-search",
        "difficulty": "Medium",
        "summary": "Locate the inflection point containing the minimum element in an array rotated at an unknown pivot in O(log N) time.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/",
        "company_tags": ["Amazon", "Microsoft"],
        "company_source_notes": "Reported in Amazon and Microsoft coding screens.",
        "is_company_reported": True,
    },
    # Linked Lists
    {
        "id": "reverse-linked-list",
        "title": "Reverse Linked List",
        "topic": "linked-lists",
        "difficulty": "Easy",
        "summary": "Reverse a singly linked list iteratively with three pointer references (prev, curr, next) and recursively in O(N) time.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/reverse-linked-list/",
        "company_tags": ["Amazon", "TCS", "Google", "Microsoft"],
        "company_source_notes": "One of the most widely reported questions in entry and mid-level screening across tech firms.",
        "is_company_reported": True,
    },
    {
        "id": "merge-two-sorted-lists",
        "title": "Merge Two Sorted Lists",
        "topic": "linked-lists",
        "difficulty": "Easy",
        "summary": "Merge two sorted linked lists into one sorted list using a dummy head node and pointer comparison.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/merge-two-sorted-lists/",
        "company_tags": ["Amazon", "Microsoft", "TCS"],
        "company_source_notes": "Standard campus and entry-level question reported at Amazon and TCS.",
        "is_company_reported": True,
    },
    {
        "id": "linked-list-cycle",
        "title": "Linked List Cycle",
        "topic": "linked-lists",
        "difficulty": "Easy",
        "summary": "Determine if a linked list has a cycle using Floyd's Tortoise and Hare two-pointer cycle detection algorithm.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/linked-list-cycle/",
        "company_tags": ["Amazon", "Microsoft"],
        "company_source_notes": "Reported in Amazon SDE I and Microsoft technical phone screens.",
        "is_company_reported": True,
    },
    # Stacks & Queues
    {
        "id": "valid-parentheses",
        "title": "Valid Parentheses",
        "topic": "stacks",
        "difficulty": "Easy",
        "summary": "Determine if input string of brackets is valid by pushing openings and matching closures using a stack in O(N) time.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/valid-parentheses/",
        "company_tags": ["Google", "Amazon", "Meta", "TCS"],
        "company_source_notes": "Widely reported in Google phone interviews and TCS assessment rounds.",
        "is_company_reported": True,
    },
    {
        "id": "min-stack",
        "title": "Min Stack",
        "topic": "stacks",
        "difficulty": "Medium",
        "summary": "Design a stack that supports push, pop, top, and retrieving the minimum element in O(1) constant time.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/min-stack/",
        "company_tags": ["Amazon", "Microsoft"],
        "company_source_notes": "Reported in Amazon SDE phone interviews testing auxiliary state management.",
        "is_company_reported": True,
    },
    {
        "id": "daily-temperatures",
        "title": "Daily Temperatures",
        "topic": "stacks",
        "difficulty": "Medium",
        "summary": "Find the number of days until a warmer temperature occurs using a monotonic decreasing stack in O(N) time.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/daily-temperatures/",
        "company_tags": ["Google", "Amazon"],
        "company_source_notes": "Canonical monotonic stack interview problem reported at Google.",
        "is_company_reported": True,
    },
    {
        "id": "implement-queue-using-stacks",
        "title": "Implement Queue using Stacks",
        "topic": "queues",
        "difficulty": "Easy",
        "summary": "Implement FIFO queue operations using two LIFO stacks with amortized O(1) push and pop runtimes.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/implement-queue-using-stacks/",
        "company_tags": ["Microsoft", "Amazon", "TCS"],
        "company_source_notes": "Commonly cited in campus placement exams and junior technical rounds.",
        "is_company_reported": True,
    },
    # Trees
    {
        "id": "maximum-depth-of-binary-tree",
        "title": "Maximum Depth of Binary Tree",
        "topic": "trees",
        "difficulty": "Easy",
        "summary": "Find the maximum depth of a binary tree using recursive DFS post-order traversal or BFS level-order iteration.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/maximum-depth-of-binary-tree/",
        "company_tags": ["Amazon", "Google", "TCS"],
        "company_source_notes": "Standard tree warm-up reported in TCS, Amazon, and Google technical rounds.",
        "is_company_reported": True,
    },
    {
        "id": "invert-binary-tree",
        "title": "Invert Binary Tree",
        "topic": "trees",
        "difficulty": "Easy",
        "summary": "Invert a binary tree by recursively swapping left and right child pointers for each node in O(N) time.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/invert-binary-tree/",
        "company_tags": ["Google", "Amazon"],
        "company_source_notes": "Famous benchmark problem reported in Google technical interviews.",
        "is_company_reported": True,
    },
    {
        "id": "validate-binary-search-tree",
        "title": "Validate Binary Search Tree",
        "topic": "trees",
        "difficulty": "Medium",
        "summary": "Validate if a binary tree satisfies the BST property using valid range bounds (min_val, max_val) or in-order traversal.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/validate-binary-search-tree/",
        "company_tags": ["Amazon", "Meta"],
        "company_source_notes": "Reported in Amazon SDE I/II and Meta coding rounds.",
        "is_company_reported": True,
    },
    {
        "id": "lowest-common-ancestor-of-a-binary-search-tree",
        "title": "Lowest Common Ancestor of a BST",
        "topic": "trees",
        "difficulty": "Medium",
        "summary": "Find the lowest common ancestor of two given nodes in a BST by leveraging BST order properties.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/",
        "company_tags": ["Amazon", "Google"],
        "company_source_notes": "Reported in Amazon onsite rounds and Google technical screens.",
        "is_company_reported": True,
    },
    # Heaps
    {
        "id": "kth-largest-element-in-an-array",
        "title": "Kth Largest Element in an Array",
        "topic": "heaps",
        "difficulty": "Medium",
        "summary": "Find the kth largest element in an unsorted array using a min-heap of size k in O(N log k) or QuickSelect in O(N).",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/kth-largest-element-in-an-array/",
        "company_tags": ["Meta", "Google", "Amazon"],
        "company_source_notes": "Reported in Meta and Google mid-level interview rounds.",
        "is_company_reported": True,
    },
    # Graphs
    {
        "id": "number-of-islands",
        "title": "Number of Islands",
        "topic": "graphs",
        "difficulty": "Medium",
        "summary": "Count the number of 4-directionally connected land components in a 2D binary grid using BFS, DFS, or Disjoint Set Union.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/number-of-islands/",
        "company_tags": ["Amazon", "Google", "Meta", "Microsoft"],
        "company_source_notes": "One of the most frequently asked graph problems across Amazon, Google, and Meta.",
        "is_company_reported": True,
    },
    {
        "id": "clone-graph",
        "title": "Clone Graph",
        "topic": "graphs",
        "difficulty": "Medium",
        "summary": "Given a reference of a node in a connected undirected graph, return a deep copy of the graph using a visited hash map and BFS/DFS.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/clone-graph/",
        "company_tags": ["Meta", "Google"],
        "company_source_notes": "Frequently reported in Meta SDE interviews testing graph copying and cycle handling.",
        "is_company_reported": True,
    },
    {
        "id": "course-schedule",
        "title": "Course Schedule",
        "topic": "graphs",
        "difficulty": "Medium",
        "summary": "Determine if you can finish all courses given prerequisite pairs using cycle detection in directed graphs (Kahn's BFS algorithm or DFS colors).",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/course-schedule/",
        "company_tags": ["Google", "Amazon"],
        "company_source_notes": "Classic topological sorting benchmark question reported at Google and Amazon.",
        "is_company_reported": True,
    },
    # Recursion & Backtracking
    {
        "id": "subsets",
        "title": "Subsets",
        "topic": "backtracking",
        "difficulty": "Medium",
        "summary": "Generate the power set of an integer array with unique elements using backtracking (decision tree: include or exclude each element).",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/subsets/",
        "company_tags": ["Amazon", "Meta"],
        "company_source_notes": "Reported in Amazon and Meta interviews testing state exploration.",
        "is_company_reported": True,
    },
    {
        "id": "combination-sum",
        "title": "Combination Sum",
        "topic": "backtracking",
        "difficulty": "Medium",
        "summary": "Find all unique combinations of distinct integers where chosen numbers sum to target with unrestricted candidate reuse.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/combination-sum/",
        "company_tags": ["Google", "Amazon"],
        "company_source_notes": "Reported in Google onsite and Amazon online assessments.",
        "is_company_reported": True,
    },
    {
        "id": "permutations",
        "title": "Permutations",
        "topic": "backtracking",
        "difficulty": "Medium",
        "summary": "Return all possible permutations of an array of distinct integers using backtracking with swapped elements or a visited bitmask.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/permutations/",
        "company_tags": ["Amazon", "Microsoft"],
        "company_source_notes": "Reported in Amazon and Microsoft coding interviews.",
        "is_company_reported": True,
    },
    {
        "id": "powx-n",
        "title": "Pow(x, n)",
        "topic": "recursion",
        "difficulty": "Medium",
        "summary": "Calculate x raised to the power n using binary exponentiation in O(log N) time and handling negative power edge cases.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/powx-n/",
        "company_tags": ["Meta", "Google"],
        "company_source_notes": "Reported in Meta screening rounds testing recursion and overflow considerations.",
        "is_company_reported": True,
    },
    # Greedy Algorithms
    {
        "id": "jump-game",
        "title": "Jump Game",
        "topic": "greedy",
        "difficulty": "Medium",
        "summary": "Determine if you can reach the last index from the first index using greedy forward max-reachable position tracking in O(N).",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/jump-game/",
        "company_tags": ["Amazon", "Google"],
        "company_source_notes": "Reported in Amazon SDE I/II and Google coding assessments.",
        "is_company_reported": True,
    },
    {
        "id": "gas-station",
        "title": "Gas Station",
        "topic": "greedy",
        "difficulty": "Medium",
        "summary": "Find the unique starting gas station index to complete a circular route using greedy deficit reset in O(N) time.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/gas-station/",
        "company_tags": ["Amazon", "Google"],
        "company_source_notes": "Reported in Amazon SDE II and Google interviews.",
        "is_company_reported": True,
    },
    # Dynamic Programming
    {
        "id": "climbing-stairs",
        "title": "Climbing Stairs",
        "topic": "dynamic-programming",
        "difficulty": "Easy",
        "summary": "Count distinct ways to climb n steps taking 1 or 2 steps using Fibonacci recurrence with O(1) space optimization.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/climbing-stairs/",
        "company_tags": ["Amazon", "TCS", "Google"],
        "company_source_notes": "Standard foundational DP question reported across TCS, Amazon, and Google.",
        "is_company_reported": True,
    },
    {
        "id": "coin-change",
        "title": "Coin Change",
        "topic": "dynamic-programming",
        "difficulty": "Medium",
        "summary": "Compute the fewest number of coins needed to make up a given amount using 1D bottom-up tabulation in O(amount * len(coins)).",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/coin-change/",
        "company_tags": ["Amazon", "Google", "Meta"],
        "company_source_notes": "Heavily reported across Amazon, Google, and Meta technical interviews.",
        "is_company_reported": True,
    },
    {
        "id": "longest-increasing-subsequence",
        "title": "Longest Increasing Subsequence",
        "topic": "dynamic-programming",
        "difficulty": "Medium",
        "summary": "Find the length of the longest strictly increasing subsequence using O(N^2) DP or O(N log N) patience sorting with binary search.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/longest-increasing-subsequence/",
        "company_tags": ["Google", "Amazon", "Microsoft"],
        "company_source_notes": "Classic benchmark reported in Google onsite and Amazon technical rounds.",
        "is_company_reported": True,
    },
    {
        "id": "word-break",
        "title": "Word Break",
        "topic": "dynamic-programming",
        "difficulty": "Medium",
        "summary": "Determine if a string can be segmented into a space-separated sequence of dictionary words using 1D boolean DP array.",
        "source": "LeetCode",
        "practice_url": "https://leetcode.com/problems/word-break/",
        "company_tags": ["Amazon", "Meta"],
        "company_source_notes": "Reported in Amazon SDE II and Meta technical interviews.",
        "is_company_reported": True,
    },
]

CREDIBLE_SOURCES_NOTICE = (
    "Company tags are documented based on public interview debriefs, shared candidate experiences, "
    "and community discussions (e.g., LeetCode Discuss, Glassdoor Interview Reports). ResumeZ AI "
    "does not use leaked exam questions or proprietary test material. Engineering teams frequently "
    "rotate problem sets; these tags reflect recurring patterns rather than exact tests."
)

DISCLAIMER_NOTICE = (
    "Practicing Data Structures & Algorithms builds structural problem-solving speed and algorithmic intuition, "
    "but does not guarantee interview offers, passing evaluations, or employment. Real interview evaluations "
    "also assess system architecture, clean modular code, testing discipline, communication, and team culture fit."
)
