import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const ODS = { label: 'Open Data Structures by Pat Morin: binary trees and graphs (PDF in your folder)', local: '01_Foundation/pdfs/Open_Data_Structures_Pat_Morin.pdf' }

export default lesson({
  id: 'dsa-trees-graphs',
  title: 'Trees and graphs',
  module: 'foundation',
  topic: 'dsa',
  minutes: 7,
  pieces: [
    piece(
      'Trees',
      [
        P('A **tree** is a set of nodes joined in a hierarchy, with no loops. It has one **root** at the top. Each node can have **children**, and a node with no children is a **leaf**. The **height** is the number of levels from the root down to the deepest leaf.'),
        P('Trees appear everywhere: folders on disk, the structure of a web page, and the decision trees you will meet in machine learning.'),
      ],
      mc(
        'q1',
        'In a tree, what is a node with no children called?',
        ['A leaf', 'Leaves sit at the ends of the branches. They are the nodes that have nothing below them.'],
        [
          ['The root', 'The root is the single node at the very top, and it has no parent.'],
          ['A parent', 'A parent is a node that has at least one child.'],
          ['An edge', 'An edge is a connection between two nodes, not a node itself.'],
        ],
      ),
      { goDeeper: [ODS] },
    ),
    piece(
      'Binary search trees',
      [
        P('In a **binary search tree** every node has at most two children, and the values are arranged so that everything in the left subtree is **smaller** than the node and everything in the right is **larger**.'),
        P('Reading a BST **in order** (left, then node, then right) visits the values in sorted order.'),
        CODE('def inorder(node):\n    if node:\n        yield from inorder(node.left)\n        yield node.value\n        yield from inorder(node.right)'),
      ],
      predict(
        'q2',
        'What does this print?',
        'class Node:\n    def __init__(self, value, left=None, right=None):\n        self.value, self.left, self.right = value, left, right\n\ndef inorder(node):\n    if node:\n        yield from inorder(node.left)\n        yield node.value\n        yield from inorder(node.right)\n\nroot = Node(3, Node(1, None, Node(2)), Node(5, Node(4), None))\nprint(list(inorder(root)))',
        ['[1, 2, 3, 4, 5]', 'In order means left subtree, the node, then the right subtree. For a binary search tree that gives the values in sorted order.'],
        [
          ['[3, 1, 2, 5, 4]', 'That visits each node before its children. In-order visits the left subtree first.'],
          ['[2, 1, 4, 5, 3]', 'That visits children before their parent. In-order puts the node between its left and right subtrees.'],
          ['[3, 5, 1, 4, 2]', 'This is not any standard traversal order.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Why trees can be fast',
      [
        P('To look up a value in a BST, compare it with the node and go left or right. Each comparison discards a whole subtree. If the tree is **balanced**, its height is about `log n`, so a lookup is `O(log n)`.'),
        P('But a BST built from already-sorted values leans all one way and becomes a linked list. Then lookups cost `O(n)`. That is why real systems use self-balancing trees.'),
      ],
      mc(
        'q3',
        'You insert the numbers 1, 2, 3, 4, 5, 6 in that order into an ordinary binary search tree, with no balancing. What does the tree look like, and how fast are lookups?',
        ['A long chain leaning right, so lookups take O(n).', 'Each new number is larger than everything so far, so it always goes to the right of the last one. The tree has no branching and behaves like a linked list.'],
        [
          ['A perfectly balanced tree, so lookups take O(log n).', 'Balance happens only if the insertion order is mixed or the tree rebalances itself.'],
          ['A tree where every node is a leaf.', 'Nodes beyond the first have a parent, and all but the last have a child.'],
          ['An empty tree.', 'The numbers were inserted, so they are all stored.'],
        ],
      ),
      { deepDive: ['Red-black trees and AVL trees are self-balancing: they rearrange themselves on insert so the height stays near log n. Open Data Structures covers red-black trees in detail.'] },
    ),
    piece(
      'Graphs',
      [
        P('A **graph** is nodes joined by edges, and unlike a tree it may contain **cycles**. Roads between cities, links between web pages and friends on a social network are all graphs.'),
        P('A simple way to store one is an **adjacency list**: a dict from each node to the list of nodes it connects to.'),
        TABLE(
          ['', 'Tree', 'Graph'],
          ['Loops (cycles)', 'never', 'allowed'],
          ['Root', 'exactly one', 'none required'],
          ['Edges can point', 'down to children', 'anywhere'],
        ),
      ],
      predict(
        'q4',
        'What does this print?',
        'graph = {"A": ["B", "C"], "B": ["D"], "C": ["D"], "D": []}\nprint(len(graph["A"]), "D" in graph["B"])',
        ['2 True', '"A" has two neighbours, B and C. "D" is in the list of B\'s neighbours, so the check is `True`.'],
        [
          ['2 False', 'The neighbours of B are ["D"], so "D" is in that list.'],
          ['1 True', '`graph["A"]` is the list ["B", "C"], which has two items.'],
          ['4 True', 'The length is of the list of A\'s neighbours, not the number of nodes in the graph.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Computing a tree\'s height',
      [
        P('Trees are naturally recursive: a tree is a node plus smaller trees. The height of a tree is one more than the height of its **taller** subtree, and an empty tree has height 0.'),
      ],
      fixbug(
        'q5',
        'This function should return the height of a tree, but it returns the wrong number. Find the line, then pick the fix.',
        [
          [0, 'def height(node):'],
          [1, 'if node is None:'],
          [2, 'return 0'],
          [1, 'return height(node.left) + height(node.right) + 1'],
        ],
        4,
        'return max(height(node.left), height(node.right)) + 1',
        [
          ['return min(height(node.left), height(node.right)) + 1', '`min` would measure the shorter side. Height is the longest path down, which follows the taller subtree.'],
          ['return height(node.left) + 1', 'This ignores the right subtree completely, so a tree that is deeper on the right gives the wrong height.'],
          ['return max(height(node.left), height(node.right))', 'This forgets to count the current node, so every answer is one too small.'],
        ],
        {
          lineWhy: { 1: 'An empty tree is the right place to stop the recursion.', 2: 'The height of an empty tree is 0. That is correct.', 3: 'This is the line with the problem.' },
          correct: 'Adding the two subtree heights counts every node, not the longest path. The height needs the **larger** of the two, plus one for the current node.',
          verify: [{ py: 'class Node:\n    def __init__(self, left=None, right=None):\n        self.left, self.right = left, right\n\ndef height(node):\n    if node is None:\n        return 0\n    return max(height(node.left), height(node.right)) + 1\n\nroot = Node(Node(Node()), Node())\nprint(height(root))', expect: '3' }],
        },
      ),
    ),
    piece(
      'Tree or graph?',
      [
        P('If your data can contain a loop, or a node can be reached in more than one way, it is a graph and not a tree. This matters for algorithms: code written for trees can loop forever on a graph.'),
        NOTE('Next lesson: how to search a graph without going in circles.'),
      ],
      mc(
        'q6',
        'You model a road network where you can drive A → B → C → A. Which structure do you need?',
        ['A graph, because roads can form cycles.', 'A tree cannot contain a loop. Road networks do, so a graph is the right model.'],
        [
          ['A tree, with the first city as the root.', 'Once there is a way back to A, the data has a cycle, which a tree does not allow.'],
          ['A binary search tree.', 'A BST orders values by size. Road connections have no such order.'],
          ['A stack.', 'A stack holds items in last-in order. It does not model connections between places.'],
        ],
      ),
    ),
  ],
  summary: [
    'A tree is a loop-free hierarchy with one root. Leaves are nodes with no children.',
    'A binary search tree keeps smaller values left and larger values right, so reading it in order gives sorted values.',
    'A balanced tree gives O(log n) lookups, but an unbalanced one degrades toward O(n).',
    'A graph is nodes and edges that may contain cycles, often stored as an adjacency list.',
  ],
  goDeeper: [ODS, { label: 'interactive-coding-challenges: graphs and trees', local: '01_Foundation/repos/interactive-coding-challenges/graphs_trees' }],
})
