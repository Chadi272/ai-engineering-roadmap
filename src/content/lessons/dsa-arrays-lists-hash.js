import { CODE, NOTE, P, arrange, lesson, mc, piece, predict } from '../kit.js'

const ODS = { label: 'Open Data Structures by Pat Morin (PDF in your folder)', local: '01_Foundation/pdfs/Open_Data_Structures_Pat_Morin.pdf' }

export default lesson({
  id: 'dsa-arrays-lists-hash',
  title: 'Arrays, linked lists and hash tables',
  module: 'foundation',
  topic: 'dsa',
  minutes: 7,
  pieces: [
    piece(
      'Arrays: fast to read, slow to insert',
      [
        P('An **array** stores items in one block of memory, side by side. Python\'s `list` is a **dynamic array**. Because items sit next to each other, jumping to `items[i]` is instant: `O(1)`.'),
        P('The price is paid when you insert or delete near the front. Every item after the change has to shift along, which costs `O(n)`.'),
      ],
      mc(
        'q1',
        'Which of these operations on a Python `list` is O(n), shifting every existing item?',
        ['`items.insert(0, x)`', 'Inserting at the front moves every existing item one place to the right.'],
        [
          ['`items[5]`', 'Reading by index jumps straight to the position, so it is O(1).'],
          ['`items.append(x)`', 'Adding at the end is O(1) on average, since nothing has to move.'],
          ['`len(items)`', 'The list stores its own length, so this is O(1).'],
        ],
      ),
      { goDeeper: [ODS] },
    ),
    piece(
      'Linked lists: follow the pointers',
      [
        P('A **linked list** stores each value in a small object called a **node**, which holds a pointer to the next node. Nodes can sit anywhere in memory. Adding at the front is `O(1)`, but to reach the 500th item you must walk through 499 nodes.'),
        CODE('class Node:\n    def __init__(self, value, next=None):\n        self.value = value\n        self.next = next'),
      ],
      predict(
        'q2',
        'What does this print?',
        'class Node:\n    def __init__(self, value, next=None):\n        self.value = value\n        self.next = next\n\nhead = Node(1, Node(2, Node(3)))\nnode = head\ntotal = 0\nwhile node:\n    total += node.value\n    node = node.next\nprint(total)',
        ['6', 'The loop starts at the head and follows `next` until it reaches `None`, adding 1, 2 and 3.'],
        [
          ['3', 'The loop does not stop at the last value. It adds every node.'],
          ['1', 'The loop keeps going to the next node after adding the first.'],
          ['An error, because the last node has no next', 'The last node\'s `next` is `None`, which makes `while node:` stop cleanly.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Hash tables: jump straight to the answer',
      [
        P('A **hash table** turns a key into a number with a **hash function**, and uses that number as the position where the value is stored. To look a key up, it hashes the key again and goes directly to that spot. No scanning.'),
        P('Two keys can hash to the same place, called a **collision**. Good hash tables handle that, and keep it rare, so lookups stay `O(1)` on average. Python\'s `dict` and `set` are hash tables.'),
      ],
      mc(
        'q3',
        'Why does looking up a key in a Python dict stay fast even with millions of keys?',
        ['The key\'s hash says where to look, so it does not scan the other keys.', 'Hashing converts the key straight into a position, so the time does not grow with the number of stored keys.'],
        [
          ['Dicts keep keys sorted and use binary search.', 'Dicts are not sorted. They use hashing, which is even faster than binary search on average.'],
          ['Dicts check every key but do it very fast.', 'Checking every key would be O(n), which would slow down as the dict grows.'],
          ['Dicts store only a few keys at a time.', 'A dict can hold as many keys as memory allows.'],
        ],
      ),
    ),
    piece(
      'Only hashable keys',
      [
        P('For hashing to work, a key must never change while it is in the table. That is why dict keys must be **hashable**: strings, numbers and tuples of those are fine, but lists and dicts are not, because you can change them.'),
      ],
      predict(
        'q4',
        'What does this print?',
        'try:\n    d = {[1, 2]: "x"}\nexcept TypeError:\n    print("unhashable")',
        ['unhashable', 'A list is mutable, so it cannot be hashed and Python raises `TypeError: unhashable type: \'list\'`, which the `except` catches.'],
        [
          ["{[1, 2]: 'x'}", 'The dict is never created, because the list key is rejected.'],
          ['KeyError', 'A `KeyError` is for a missing key when reading. Here the dict cannot be built at all.'],
          ['Nothing is printed', 'The `except TypeError` block runs and prints.'],
        ],
        { py: true },
      ),
      { deepDive: ['A tuple such as `(1, 2)` can be a key, as long as everything inside it is hashable too. A tuple containing a list cannot.'] },
    ),
    piece(
      'Reversing a linked list',
      [
        P('A classic exercise. Walk along the list and flip each `next` pointer to point backwards. You must save the next node **before** you overwrite the pointer, or you lose the rest of the list.'),
      ],
      arrange(
        'q5',
        'Tap the lines in order to reverse a linked list.',
        [
          [0, 'def reverse(head):'],
          [1, 'prev = None'],
          [1, 'while head:'],
          [2, 'nxt = head.next'],
          [2, 'head.next = prev'],
          [2, 'prev = head'],
          [2, 'head = nxt'],
          [1, 'return prev'],
        ],
        {
          solution: 'def  →  prev  →  while  →  save next  →  flip  →  move prev  →  move head  →  return',
          correct: 'Right. Save `nxt` first, flip the pointer, then advance `prev` and `head`. When `head` becomes `None`, `prev` is the new front.',
          wrong: 'Not yet. Save the next node before you change `head.next`, and advance `prev` before you move `head`. The `return` goes after the loop.',
          verify: [{ py: 'class Node:\n    def __init__(self, value, next=None):\n        self.value = value\n        self.next = next\n\ndef reverse(head):\n    prev = None\n    while head:\n        nxt = head.next\n        head.next = prev\n        prev = head\n        head = nxt\n    return prev\n\nnode = reverse(Node(1, Node(2, Node(3))))\nout = []\nwhile node:\n    out.append(node.value)\n    node = node.next\nprint(out)', expect: '[3, 2, 1]' }],
        },
      ),
    ),
    piece(
      'Choosing the right one',
      [
        P('A Python `list` is a poor queue: removing from the front with `pop(0)` shifts every item, so it is `O(n)`. The standard library has `collections.deque`, which is built for fast adds and removes at **both** ends in `O(1)`.'),
        NOTE('Rule of thumb: need index access? list. Need fast lookup by key? dict or set. Need fast adds and removes at both ends? deque.'),
      ],
      mc(
        'q6',
        'A worker handles jobs in the order they arrive. Jobs are added at the back and taken from the front, many thousands of times. Which structure is the best fit?',
        ['`collections.deque`', 'A deque adds at one end and removes from the other in O(1), without shifting items.'],
        [
          ['A `list` with `pop(0)`', 'Every `pop(0)` shifts all the remaining items, so it gets slower as the queue grows.'],
          ['A `set`', 'A set has no order, so it cannot give you the oldest job first.'],
          ['A `dict` keyed by job name', 'A dict looks things up by key. It does not give a natural "next in line".'],
        ],
      ),
    ),
  ],
  summary: [
    'Arrays (Python lists) read by index in O(1) but are slow to insert at the front.',
    'Linked lists add at the front quickly but must be walked node by node to reach an item.',
    'Hash tables (dicts and sets) turn a key into a position, so lookups are O(1) on average.',
    'Dict keys must be hashable, so they cannot be lists or dicts. For a queue, use `collections.deque`, not a list.',
  ],
  goDeeper: [ODS, { label: 'interactive-coding-challenges: linked lists', local: '01_Foundation/repos/interactive-coding-challenges/linked_lists' }, { label: 'Python docs: collections.deque', url: 'https://docs.python.org/3/library/collections.html#collections.deque' }],
})
