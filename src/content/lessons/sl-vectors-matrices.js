import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const MML = { label: 'Mathematics for Machine Learning, chapters 2 and 3 (PDF in your folder)', local: '01_Foundation/pdfs/Mathematics_for_Machine_Learning.pdf' }
const MIT = { label: 'MIT 18.06SC Linear Algebra', url: 'https://ocw.mit.edu/courses/18-06sc-linear-algebra-fall-2011/' }

export default lesson({
  id: 'sl-vectors-matrices',
  title: 'Vectors and matrices',
  module: 'foundation',
  topic: 'stats-la',
  minutes: 7,
  pieces: [
    piece(
      'Vectors are lists of numbers',
      [
        P('A **vector** is an ordered list of numbers. It can be a point in space, such as `[3, 4]`, or any set of measurements about one thing. In AI, a vector often **represents** something: a word, a sentence or an image is turned into a long vector called an **embedding**.'),
        P('Each position is a **dimension**. An embedding with 768 numbers lives in a 768-dimensional space.'),
      ],
      mc(
        'q1',
        'What is a vector in machine learning?',
        ['An ordered list of numbers, often used to represent an item such as a word or an image.', 'Each position holds one measured feature, and the whole list stands for one item.'],
        [
          ['A single number.', 'A single number is a scalar. A vector holds several numbers in order.'],
          ['A table of text.', 'A vector contains numbers, not text.'],
          ['A function that returns a list.', 'A vector is data, not a function.'],
        ],
      ),
      { goDeeper: [MML, MIT] },
    ),
    piece(
      'The dot product',
      [
        P('The **dot product** of two vectors multiplies them position by position and adds up the results. It is the basic way to measure how much two vectors point the same way. Attention in transformers and similarity search both rely on it.'),
        CODE('a = [1, 2, 3]\nb = [4, 5, 6]\nsum(x * y for x, y in zip(a, b))   # 1·4 + 2·5 + 3·6'),
      ],
      predict(
        'q2',
        'What does this print?',
        'a = [1, 2, 3]\nb = [4, 5, 6]\nprint(sum(x * y for x, y in zip(a, b)))',
        ['32', '1×4 + 2×5 + 3×6 = 4 + 10 + 18 = 32.'],
        [
          ['15', '15 is 4 + 5 + 6, adding only the second vector. The dot product multiplies positions first.'],
          ['[4, 10, 18]', 'That is the list of products. The dot product then adds them into one number.'],
          ['21', '21 is 15 + 6, which does not correspond to any step of the dot product.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Length of a vector',
      [
        P('The **norm** (length) of a vector is the square root of the dot product of the vector with itself. For `[3, 4]` this is the familiar Pythagoras: √(3² + 4²) = 5.'),
      ],
      predict(
        'q3',
        'What does this print?',
        'import math\n\nv = [3, 4]\nprint(math.sqrt(sum(x * x for x in v)))',
        ['5.0', '3² + 4² = 9 + 16 = 25, and the square root of 25 is 5.'],
        [
          ['7.0', '7 is 3 + 4. The length squares each part, adds, then takes the root.'],
          ['25.0', '25 is the sum of squares, before the square root.'],
          ['12.0', '12 is 3 × 4, which is not the length.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Cosine similarity',
      [
        P('Two vectors can be compared by the **angle** between them, ignoring their lengths. **Cosine similarity** is the dot product divided by the product of the lengths. It is 1 when they point the same way, 0 when they are at right angles and −1 when opposite. Embedding search uses it to find similar text.'),
      ],
      predict(
        'q4',
        'What does this print?',
        'import math\n\ndef cos(a, b):\n    dot = sum(x * y for x, y in zip(a, b))\n    na = math.sqrt(sum(x * x for x in a))\n    nb = math.sqrt(sum(y * y for y in b))\n    return dot / (na * nb)\n\nprint(round(cos([1, 1], [2, 2]), 3), round(cos([1, 0], [0, 1]), 3))',
        ['1.0 0.0', '[1, 1] and [2, 2] point exactly the same way, even though one is longer, so the similarity is 1. [1, 0] and [0, 1] are at right angles, so the similarity is 0.'],
        [
          ['0.5 0.5', 'The first pair points the same way, so it is 1, not 0.5.'],
          ['1.0 1.0', 'The second pair is perpendicular, which gives 0.'],
          ['2.0 0.0', 'Cosine similarity never exceeds 1, because it divides out the lengths.'],
        ],
        { py: true },
      ),
      { deepDive: ['Cosine similarity ignores length, which is why it suits embeddings: a long document and a short note about the same topic can still point the same way.'] },
    ),
    piece(
      'Writing a dot product',
      [
        P('The dot product is one line of Python, using `zip` to pair the positions.'),
      ],
      snippet(
        'q5',
        'Write the expression that returns the dot product of the lists `a` and `b`, using `sum` and `zip`.',
        {
          placeholder: 'sum(...)',
          accept: ['sum(x * y for x, y in zip(a, b))', 'sum(u * v for u, v in zip(a, b))', 'sum(p * q for p, q in zip(a, b))', 'sum(i * j for i, j in zip(a, b))'],
          hint: 'Multiply each matching pair with a generator expression, and sum the products.',
          near: [[/^sum\(a\)\*sum\(b\)$/, 'That multiplies the two totals, which is different. The dot product multiplies position by position first, then adds.']],
          correct: 'Yes. `zip` pairs a[0] with b[0], a[1] with b[1], and so on.',
          wrong: 'Not quite. Pair the positions with `zip(a, b)`, multiply each pair, and `sum` the products.',
          verify: [{ py: 'a = [1, 2, 3]\nb = [4, 5, 6]\nprint(sum(x * y for x, y in zip(a, b)))', expect: '32' }],
        },
      ),
    ),
    piece(
      'Matrices and shapes',
      [
        P('A **matrix** is a grid of numbers with rows and columns. Its **shape** is written rows × columns. A 3 × 2 matrix has 3 rows and 2 columns. A model\'s weights are stored as matrices, and a batch of data is a matrix too.'),
        TABLE(
          ['Matrix', 'Shape'],
          ['`[[1, 2], [3, 4], [5, 6]]`', '3 × 2'],
          ['`[[1, 2, 3]]`', '1 × 3'],
        ),
        NOTE('Getting shapes to line up is the most common practical headache in deep learning code.'),
      ],
      mc(
        'q6',
        'What is the shape of `[[1, 2, 3], [4, 5, 6]]`?',
        ['2 × 3: 2 rows and 3 columns', 'There are two inner lists (rows), each with three numbers (columns).'],
        [
          ['3 × 2', 'That would be three rows of two numbers. Here there are two rows of three.'],
          ['6 × 1', 'The six numbers are arranged in two rows, not stacked in a single column.'],
          ['2 × 2', 'Each row holds three numbers.'],
        ],
      ),
    ),
  ],
  summary: [
    'A vector is an ordered list of numbers, often representing an item such as a word or image.',
    'The dot product multiplies matching positions and adds them. The norm is the length of a vector.',
    'Cosine similarity compares direction regardless of length, and powers embedding search.',
    'A matrix is a grid whose shape is rows × columns.',
  ],
  goDeeper: [MML, MIT],
})
