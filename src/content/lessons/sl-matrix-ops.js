import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const MML = { label: 'Mathematics for Machine Learning, chapter 2: linear algebra (PDF in your folder)', local: '01_Foundation/pdfs/Mathematics_for_Machine_Learning.pdf' }
const MIT = { label: 'MIT 18.06SC Linear Algebra: matrix multiplication', url: 'https://ocw.mit.edu/courses/18-06sc-linear-algebra-fall-2011/' }

const MATMUL = 'def matmul(A, B):\n    cols = list(zip(*B))\n    return [[sum(a * b for a, b in zip(row, col)) for col in cols] for row in A]'

export default lesson({
  id: 'sl-matrix-ops',
  title: 'Matrix multiplication and transformations',
  module: 'foundation',
  topic: 'stats-la',
  minutes: 7,
  pieces: [
    piece(
      'A matrix times a vector',
      [
        P('To multiply a matrix by a vector, take the **dot product of each row** with the vector. The result is a new vector with one entry per row. This is exactly what a layer of a neural network does with its inputs.'),
        CODE('A = [[1, 2],\n     [3, 4]]\nv = [5, 6]\n# row 1: 1·5 + 2·6 = 17     row 2: 3·5 + 4·6 = 39'),
      ],
      predict(
        'q1',
        'What does this print?',
        'A = [[1, 2], [3, 4]]\nv = [5, 6]\nprint([sum(a * b for a, b in zip(row, v)) for row in A])',
        ['[17, 39]', 'The first row gives 1×5 + 2×6 = 17, and the second gives 3×5 + 4×6 = 39.'],
        [
          ['[11, 11]', 'The rows are dotted with the vector [5, 6], not with each other.'],
          ['[5, 12]', 'Those are the first products only. Each row\'s products must be added together.'],
          ['[17, 38]', 'The second row is 3×5 + 4×6 = 15 + 24 = 39.'],
        ],
        { py: true },
      ),
      { goDeeper: [MML, MIT] },
    ),
    piece(
      'When two shapes can be multiplied',
      [
        P('To multiply two matrices, the **inner dimensions must match**: an `m × n` matrix times an `n × p` matrix gives an `m × p` matrix. Each result entry is a dot product of a row of the first matrix with a column of the second, so those must be the same length.'),
        FLOW(['(3 × 2)'], ['times (2 × 4)', 'the 2s match'], ['result (3 × 4)']),
      ],
      mc(
        'q2',
        'You multiply a batch of 32 inputs with 10 features each, shape (32 × 10), by a weight matrix of shape (10 × 5). What is the result?',
        ['A (32 × 5) matrix: 5 outputs for each of the 32 inputs.', 'The inner dimensions (10 and 10) match, and the result keeps the outer ones: 32 and 5.'],
        [
          ['A (10 × 10) matrix.', 'The result keeps the outer dimensions, 32 and 5, not the inner ones.'],
          ['It is impossible, because the shapes differ.', 'The shapes do not have to be equal. Only the inner dimensions must match, and they do.'],
          ['A (5 × 32) matrix.', 'The rows come from the first matrix (32) and the columns from the second (5).'],
        ],
      ),
    ),
    piece(
      'Transpose',
      [
        P('The **transpose** of a matrix swaps its rows and columns, so an `m × n` matrix becomes `n × m`. In Python, `zip(*A)` does it for a list of lists.'),
      ],
      predict(
        'q3',
        'What does this print?',
        'A = [[1, 2], [3, 4]]\nprint(list(zip(*A)))',
        ['[(1, 3), (2, 4)]', '`zip(*A)` pairs the first elements of each row, then the second elements, so the columns become the rows.'],
        [
          ['[(1, 2), (3, 4)]', 'That is the original matrix. Transposing turns its columns into rows.'],
          ['[(4, 3), (2, 1)]', 'That reverses everything. A transpose only swaps rows and columns.'],
          ['[1, 2, 3, 4]', 'That would flatten the matrix into one list.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Order matters',
      [
        P('Multiplying numbers does not care about order: 3 × 5 = 5 × 3. Multiplying **matrices does**. `A·B` is generally **not** equal to `B·A`, and sometimes one of them is not even possible.'),
        CODE(MATMUL),
      ],
      predict(
        'q4',
        'What does this print? (Each side shows the first row of the product.)',
        `${MATMUL}\n\nA = [[1, 2], [3, 4]]\nB = [[0, 1], [1, 0]]\nprint(matmul(A, B)[0], matmul(B, A)[0])`,
        ['[2, 1] [3, 4]', 'A·B has the first row [2, 1] (it swaps the columns of A), while B·A has the first row [3, 4] (it swaps the rows of A). The results differ.'],
        [
          ['[2, 1] [2, 1]', 'The two products differ. Swapping the order changes which one swaps rows and which swaps columns.'],
          ['[1, 2] [1, 2]', 'Neither product returns A unchanged. B is not the identity matrix.'],
          ['[0, 1] [1, 0]', 'Those are the rows of B itself, not of any product.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'A matrix multiplication bug',
      [
        P('To dot a row with a **column**, you need the columns of `B`. Looping directly over `B` gives you its rows, which is a classic slip.'),
      ],
      fixbug(
        'q5',
        'This function should multiply two matrices, but it gives wrong results. Find the line, then pick the fix.',
        [
          [0, 'def matmul(A, B):'],
          [1, 'cols = B'],
          [1, 'return [[sum(a * b for a, b in zip(row, col)) for col in cols] for row in A]'],
        ],
        2,
        'cols = list(zip(*B))',
        [
          ['cols = B[0]', 'That is only the first row of B, so most of the result is missing.'],
          ['cols = A', 'The columns must come from the second matrix, B, not the first.'],
          ['cols = reversed(B)', 'Reversing the rows of B does not turn them into columns.'],
        ],
        {
          lineWhy: { 1: 'The function header is right.', 3: 'The calculation is right, as long as `cols` really holds the columns of B.' },
          correct: 'The rows of B are not its columns. Transposing with `zip(*B)` turns the columns into rows, so each `col` really is a column.',
          verify: [{ py: `${MATMUL}\n\nprint(matmul([[1, 2], [3, 4]], [[1, 0], [0, 1]]))`, expect: '[[1, 2], [3, 4]]' }],
        },
      ),
    ),
    piece(
      'Matrices as transformations',
      [
        P('A matrix is also a **transformation**: multiplying a vector by it moves, stretches, rotates or squashes the vector. A matrix that swaps two coordinates is a reflection, and one that doubles every coordinate is a scaling.'),
        NOTE('A neural network layer is a matrix multiplication (plus a small shift), followed by a non-linear function. A deep network is a long chain of such transformations.'),
      ],
      mc(
        'q6',
        'In a neural network, what does one fully connected layer compute at its heart?',
        ['A matrix multiplication of the inputs by a matrix of learned weights (plus a bias).', 'Each output is a dot product of the inputs with a row of weights, which is exactly a matrix–vector product.'],
        [
          ['A sort of the inputs.', 'Layers do not sort. They transform the inputs with weights.'],
          ['A database lookup of the inputs.', 'Nothing is looked up. The layer computes with its weights.'],
          ['A random shuffle of the inputs.', 'The outputs are computed from the inputs, deterministically.'],
        ],
      ),
    ),
  ],
  summary: [
    'A matrix times a vector takes the dot product of each row with the vector.',
    'Matrix shapes: (m × n) times (n × p) gives (m × p), and the inner dimensions must match.',
    'The transpose swaps rows and columns. Matrix multiplication is not commutative.',
    'A matrix is a transformation, and a neural network layer is a matrix multiplication at heart.',
  ],
  goDeeper: [MML, MIT],
})
