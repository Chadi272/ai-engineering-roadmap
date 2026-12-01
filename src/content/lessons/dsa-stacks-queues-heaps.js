import { CODE, FLOW, NOTE, P, lesson, mc, piece, predict, snippet } from '../kit.js'

const HEAPQ = { label: 'Python docs: heapq', url: 'https://docs.python.org/3/library/heapq.html' }

export default lesson({
  id: 'dsa-stacks-queues-heaps',
  title: 'Stacks, queues and heaps',
  module: 'foundation',
  topic: 'dsa',
  minutes: 6,
  pieces: [
    piece(
      'Stacks: last in, first out',
      [
        P('A **stack** hands items back in the **reverse** order they went in, like a stack of plates. You only touch the top. In Python, a `list` works well: `append` pushes and `pop` removes the last item.'),
        P('Stacks are everywhere: undo history, the call stack of your own functions, and walking through nested structures.'),
      ],
      predict(
        'q1',
        'What does this print?',
        'stack = []\nstack.append(1)\nstack.append(2)\nstack.append(3)\nprint(stack.pop(), stack.pop())',
        ['3 2', 'The last item pushed (3) comes off first, then 2. A stack is last in, first out.'],
        [
          ['1 2', 'That would be a queue, where the first item in comes out first.'],
          ['3 1', 'After popping 3, the next item off the top is 2.'],
          ['1 3', '`pop()` always takes from the end, which holds the most recent item.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'A stack in action',
      [
        P('To check that brackets in an expression are balanced, push every opening bracket onto a stack. When you see a closing bracket, it must match the bracket on top. The most recent opener has to be closed first, which is exactly last in, first out.'),
        FLOW(['Read "("', 'push'], ['Read "["', 'push'], ['Read "]"', 'top is "[": pop'], ['Read ")"', 'top is "(": pop'], ['Stack empty at the end', 'balanced']),
      ],
      mc(
        'q2',
        'Which structure is the natural choice for checking that brackets are properly balanced, such as in `([])`?',
        ['A stack', 'The most recently opened bracket must be closed first, which is last in, first out.'],
        [
          ['A queue', 'A queue would hand back the oldest opener first, which is the wrong one to match.'],
          ['A set', 'A set forgets order and counts, so it cannot tell `([)]` from `([])`.'],
          ['A sorted list', 'The order of the brackets in the text is what matters, not their sorted order.'],
        ],
      ),
    ),
    piece(
      'Queues: first in, first out',
      [
        P('A **queue** serves items in the order they arrived, like a line at a shop. Use `collections.deque`, with `append` to join and `popleft` to serve the front. Both are `O(1)`.'),
      ],
      predict(
        'q3',
        'What does this print?',
        'from collections import deque\n\nq = deque([1, 2, 3])\nq.append(4)\nprint(q.popleft(), q.popleft())',
        ['1 2', 'The queue is 1, 2, 3, 4. `popleft` takes from the front, so the first two removed are 1 and then 2.'],
        [
          ['4 3', 'That would be a stack. A queue serves the oldest item first.'],
          ['1 4', 'After removing 1, the next item at the front is 2.'],
          ['2 3', 'The first `popleft` removes 1, not 2.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Heaps: always the smallest next',
      [
        P('A **heap** (or priority queue) always gives you the **smallest** item next, no matter what order items arrived in. Adding and removing each cost `O(log n)`, far cheaper than re-sorting every time.'),
        P('In Python, the `heapq` module turns a plain list into a heap with `heappush` and `heappop`.'),
      ],
      predict(
        'q4',
        'What does this print?',
        'import heapq\n\nh = []\nfor x in [5, 1, 4, 2]:\n    heapq.heappush(h, x)\nprint(heapq.heappop(h), heapq.heappop(h))',
        ['1 2', 'A heap always yields the smallest item first. After the items are pushed, the two smallest are 1 and then 2.'],
        [
          ['5 1', 'The order items were pushed in does not matter. The heap returns the smallest.'],
          ['5 4', 'That would be the largest first. `heapq` is a min-heap.'],
          ['2 4', 'The smallest item is 1, not 2.'],
        ],
        { py: true },
      ),
      { deepDive: ['`heapq` is a min-heap. To get the largest item first, store the negative of each value and negate it again when you pop.'] },
    ),
    piece(
      'Getting the smallest out',
      [
        P('`heapq.heappop(h)` removes **and returns** the smallest item. Python\'s `min(h)` only peeks at the smallest value and leaves it in place.'),
        CODE('import heapq\nh = [5, 1, 4]\nheapq.heapify(h)   # turn an existing list into a heap'),
      ],
      snippet(
        'q5',
        'The list `h` is already a heap. Write the expression that removes and returns its smallest item.',
        {
          placeholder: 'heapq. ...',
          accept: ['heapq.heappop(h)'],
          hint: 'The function you need starts with `heappop`.',
          near: [[/^min\(h\)$/, '`min(h)` finds the smallest value but leaves it in the heap. You need to remove it as well.']],
          correct: 'Yes. `heappop` removes the smallest item and keeps the rest arranged as a heap.',
          wrong: 'Not quite. Use the `heapq` function that pops the smallest item off a heap.',
          verify: [{ py: 'import heapq\nh = [5, 1, 4]\nheapq.heapify(h)\nprint(heapq.heappop(h))', expect: '1' }],
        },
      ),
    ),
    piece(
      'Which structure for which job',
      [
        P('Each structure answers one question about "what comes next": stack, the newest; queue, the oldest; heap, the one with the best priority.'),
        NOTE('AI systems use all three: a stack for walking nested data, a queue for incoming requests, and a heap for things like picking the best search results.'),
      ],
      mc(
        'q6',
        'A job scheduler must always run the highest-priority waiting job next, while new jobs keep arriving at any time. Which structure fits best?',
        ['A heap (priority queue)', 'It always exposes the best-priority item, and adding a new job costs only O(log n).'],
        [
          ['A plain queue', 'A queue serves jobs by arrival time, so an urgent job would wait behind older, less important ones.'],
          ['A stack', 'A stack serves the newest job first, which has nothing to do with priority.'],
          ['A list that you fully re-sort after every new job', 'This works but wastes effort. Re-sorting costs O(n log n) each time, while a heap costs O(log n).'],
        ],
      ),
    ),
  ],
  summary: [
    'A stack is last in, first out. Use a list with `append` and `pop`.',
    'A queue is first in, first out. Use `collections.deque` with `append` and `popleft`.',
    'A heap always gives the smallest item next in O(log n). Use `heapq`.',
    'Pick the structure by the question "what should come next?": newest, oldest or highest priority.',
  ],
  goDeeper: [HEAPQ, { label: 'interactive-coding-challenges: stacks and queues', local: '01_Foundation/repos/interactive-coding-challenges/stacks_queues' }, { label: 'Open Data Structures: heaps chapter (PDF in your folder)', local: '01_Foundation/pdfs/Open_Data_Structures_Pat_Morin.pdf' }],
})
