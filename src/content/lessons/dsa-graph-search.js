import { CODE, NOTE, P, arrange, lesson, mc, piece, predict } from '../kit.js'

const ERICKSON = { label: 'Algorithms by Jeff Erickson: graph chapters (PDF in your folder)', local: '01_Foundation/pdfs/Algorithms_Jeff_Erickson.pdf' }

const GRAPH = 'graph = {"A": ["B", "C"], "B": ["D"], "C": ["D"], "D": []}'

export default lesson({
  id: 'dsa-graph-search',
  title: 'BFS, DFS and shortest paths',
  module: 'foundation',
  topic: 'dsa',
  minutes: 7,
  pieces: [
    piece(
      'Breadth-first search',
      [
        P('**Breadth-first search (BFS)** explores a graph in **rings**: first the start node, then everything one step away, then everything two steps away, and so on. It uses a **queue**.'),
        P('Because it reaches nearer nodes before farther ones, BFS finds the path with the **fewest edges** in an unweighted graph.'),
      ],
      predict(
        'q1',
        'What does this print?',
        `from collections import deque\n\n${GRAPH}\n\ndef bfs(start):\n    seen = {start}\n    order = []\n    q = deque([start])\n    while q:\n        node = q.popleft()\n        order.append(node)\n        for nxt in graph[node]:\n            if nxt not in seen:\n                seen.add(nxt)\n                q.append(nxt)\n    return order\n\nprint(bfs("A"))`,
        ["['A', 'B', 'C', 'D']", 'BFS visits A, then both of its neighbours B and C, and only then D, which is two steps away.'],
        [
          ["['A', 'B', 'D', 'C']", 'That is a depth-first order: it goes all the way down one branch before trying the next. BFS finishes each ring first.'],
          ["['A', 'C', 'B', 'D']", 'B comes before C because B is listed first in A\'s neighbour list.'],
          ["['D', 'C', 'B', 'A']", 'The search starts at A, not at the far end.'],
        ],
        { py: true },
      ),
      { goDeeper: [ERICKSON] },
    ),
    piece(
      'Depth-first search',
      [
        P('**Depth-first search (DFS)** goes as deep as it can along one path before backing up to try another. It uses a **stack**, and the simplest way to write it is recursion, where the call stack is the stack.'),
      ],
      predict(
        'q2',
        'What does this print?',
        `${GRAPH}\n\ndef dfs(node, seen, order):\n    seen.add(node)\n    order.append(node)\n    for nxt in graph[node]:\n        if nxt not in seen:\n            dfs(nxt, seen, order)\n    return order\n\nprint(dfs("A", set(), []))`,
        ["['A', 'B', 'D', 'C']", 'DFS follows A to B, then on to D. D has nowhere further to go, so it backs up to A and tries C. D was already seen, so it is skipped.'],
        [
          ["['A', 'B', 'C', 'D']", 'That is breadth-first order. DFS goes deeper before it goes wider.'],
          ["['A', 'C', 'D', 'B']", 'B is listed before C in A\'s neighbours, so DFS tries B first.'],
          ["['A', 'B', 'D', 'C', 'D']", 'The `seen` set stops D from being visited a second time.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Which search finds the shortest path?',
      [
        P('Both searches visit every reachable node, but they give different guarantees. BFS reaches each node by the path with the fewest edges. DFS finds *a* path, which may be long and winding.'),
      ],
      mc(
        'q3',
        'You need the route with the fewest connections between two people in a social network, where every connection counts the same. Which algorithm fits?',
        ['Breadth-first search', 'It explores in rings of increasing distance, so the first time it reaches a person is by the fewest connections.'],
        [
          ['Depth-first search', 'DFS dives down one chain of friends and may find a very long route before a short one.'],
          ['Sorting the people alphabetically', 'Alphabetical order says nothing about how people are connected.'],
          ['Binary search', 'Binary search works on sorted lists, not on connections.'],
        ],
      ),
    ),
    piece(
      'Writing DFS',
      [
        P('The recursive pattern is: mark the node as seen, then recurse into each neighbour you have not seen. Marking comes **first**, so a node is never entered twice.'),
      ],
      arrange(
        'q4',
        'Tap the lines in order to build the recursive DFS.',
        [
          [0, 'def dfs(node, seen):'],
          [1, 'seen.add(node)'],
          [1, 'for nxt in graph[node]:'],
          [2, 'if nxt not in seen:'],
          [3, 'dfs(nxt, seen)'],
        ],
        {
          solution: 'def  →  mark seen  →  for each neighbour  →  if unseen  →  recurse',
          correct: 'Right. Mark the node as seen, then loop over its neighbours and recurse only into the ones not yet seen.',
          wrong: 'Not yet. The `def` line goes first, and the node is marked before the loop. The recursive call goes inside the `if`, which sits inside the `for`.',
          verify: [{ py: `${GRAPH}\n\ndef dfs(node, seen):\n    seen.add(node)\n    for nxt in graph[node]:\n        if nxt not in seen:\n            dfs(nxt, seen)\n\ns = set()\ndfs("A", s)\nprint(sorted(s))`, expect: "['A', 'B', 'C', 'D']" }],
        },
      ),
    ),
    piece(
      'Cycles need a memory',
      [
        P('If a graph has a loop, a search that does not remember where it has been will go around forever. That is the job of the `seen` set.'),
        CODE('graph = {"A": ["B"], "B": ["A"]}   # A and B point to each other'),
      ],
      mc(
        'q5',
        'A BFS you wrote never finishes on one graph. The graph contains a cycle A → B → A. What is missing from your search?',
        ['A set of visited nodes, to skip nodes already seen.', 'Without it, the search keeps re-adding A and B to the queue forever.'],
        [
          ['A bigger queue.', 'The problem is not capacity. Nodes keep being re-added because nothing remembers them.'],
          ['A sorted adjacency list.', 'The order of neighbours does not stop a loop.'],
          ['A faster computer.', 'An infinite loop never finishes, however fast the machine.'],
        ],
      ),
    ),
    piece(
      'When edges have weights',
      [
        P('BFS counts steps, so it fits only when every edge costs the same. When roads have different lengths, you need **Dijkstra\'s algorithm**. It works like BFS, but uses a **priority queue** (a heap) so it always expands the node with the smallest total distance so far.'),
        NOTE('Dijkstra needs every edge weight to be zero or positive.'),
      ],
      mc(
        'q6',
        'Roads between cities have different lengths in kilometres. Which algorithm finds the shortest route from one city to all the others?',
        ['Dijkstra\'s algorithm, using a priority queue', 'It always expands the closest unfinished city next, so the first time it reaches a city, the route is the shortest.'],
        [
          ['Breadth-first search', 'BFS minimises the number of roads used, not their total length.'],
          ['Depth-first search', 'DFS finds some route, with no promise that it is short.'],
          ['Binary search', 'Binary search works on sorted lists, not on graphs.'],
        ],
      ),
    ),
  ],
  summary: [
    'BFS explores in rings using a queue, and finds the fewest-edge path in an unweighted graph.',
    'DFS goes deep first using a stack or recursion, and finds a path but not necessarily the shortest.',
    'A visited set stops a search from looping forever on cycles.',
    'With weighted edges, use Dijkstra\'s algorithm with a priority queue.',
  ],
  goDeeper: [ERICKSON, { label: 'interactive-coding-challenges: graph BFS and DFS', local: '01_Foundation/repos/interactive-coding-challenges/graphs_trees/graph_bfs' }],
})
