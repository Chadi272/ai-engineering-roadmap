import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const MML = { label: 'Mathematics for Machine Learning, chapters 4 and 10: eigenvalues and PCA (PDF in your folder)', local: '01_Foundation/pdfs/Mathematics_for_Machine_Learning.pdf' }
const MIT = { label: 'MIT 18.06SC Linear Algebra: eigenvalues and eigenvectors', url: 'https://ocw.mit.edu/courses/18-06sc-linear-algebra-fall-2011/' }

const MATVEC = 'def matvec(A, v):\n    return [sum(a * b for a, b in zip(row, v)) for row in A]'

export default lesson({
  id: 'sl-eigen',
  title: 'Eigenvalues and dimensionality, intuitively',
  module: 'foundation',
  topic: 'stats-la',
  minutes: 6,
  pieces: [
    piece(
      'Directions that survive a transformation',
      [
        P('Most vectors change direction when a matrix transforms them. A few special vectors keep their direction and are only **stretched or shrunk**. Such a vector is an **eigenvector** of the matrix, and the factor by which it is stretched is its **eigenvalue**.'),
        CODE('A v = λ v      # λ (lambda) is the eigenvalue'),
      ],
      mc(
        'q1',
        'A matrix transforms a vector v and the result points in exactly the same direction as v, only twice as long. What is v?',
        ['An eigenvector of the matrix, with eigenvalue 2.', 'The transformation only scales it by a factor of 2 without changing its direction, which is the definition of an eigenvector.'],
        [
          ['A vector of length zero.', 'A zero vector has no direction. Here the vector keeps a direction and doubles in length.'],
          ['A matrix.', 'v is a vector. The matrix is what transforms it.'],
          ['A probability.', 'Eigenvectors are directions, not probabilities.'],
        ],
      ),
      { goDeeper: [MML, MIT] },
    ),
    piece(
      'A matrix you can read',
      [
        P('For a **diagonal** matrix, the eigenvectors are simply the axes, and the eigenvalues are the numbers on the diagonal. This matrix stretches the first axis by 2 and the second by 3, and nothing else.'),
        TABLE(['A', ''], ['2', '0'], ['0', '3']),
      ],
      predict(
        'q2',
        'What does this print?',
        `${MATVEC}\n\nA = [[2, 0], [0, 3]]\nprint(matvec(A, [1, 0]), matvec(A, [0, 1]))`,
        ['[2, 0] [0, 3]', '[1, 0] comes out as [2, 0], which is 2 times itself, and [0, 1] comes out as [0, 3], 3 times itself. Both keep their direction, so both are eigenvectors, with eigenvalues 2 and 3.'],
        [
          ['[1, 0] [0, 1]', 'The matrix is not the identity, so the vectors do change length.'],
          ['[3, 0] [0, 2]', 'The matrix stretches the first axis by 2 and the second by 3, not the other way round.'],
          ['[2, 3] [2, 3]', 'Each input has a single non-zero position, so each output does too.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'The name for the stretch factor',
      [
        P('Remember the two words: the **vector** that keeps its direction is the eigen**vector**, and the **number** that says how much it was stretched is the eigen**value**.'),
      ],
      snippet(
        'q3',
        'In the equation A v = λ v, what is the number λ called? Write one word.',
        {
          placeholder: 'one word',
          accept: ['eigenvalue', 'Eigenvalue'],
          hint: 'It is the stretch factor. The vector is called an eigenvector.',
          near: [[/^eigenvector$/i, 'The eigenvector is the vector v. λ is the number that scales it.']],
          correct: 'Yes. An eigenvalue tells you how strongly the matrix stretches its eigenvector.',
          wrong: 'Not quite. The stretch factor is named like the vector: "eigen" plus the word for a number.',
        },
      ),
    ),
    piece(
      'PCA: finding the main directions',
      [
        P('Data often has many features, but most of the variation lies along just a few directions. **Principal component analysis (PCA)** finds those directions: the eigenvectors of the data\'s covariance matrix. The eigenvalue tells you how much of the spread lies along each one.'),
        P('Keeping only the top few directions **reduces the number of dimensions**, while keeping most of the information.'),
      ],
      mc(
        'q4',
        'What does PCA try to find?',
        ['The directions along which the data varies the most, so you can describe it with fewer numbers.', 'The directions with the largest eigenvalues capture the most variation, and dropping the rest loses relatively little.'],
        [
          ['The single largest value in the dataset.', 'PCA is about directions of variation, not about the largest value.'],
          ['The labels of each example.', 'PCA does not use labels. It looks only at the spread of the features.'],
          ['The missing values in the data.', 'PCA does not fill in missing data. It finds principal directions.'],
        ],
      ),
    ),
    piece(
      'How many components to keep',
      [
        P('Each eigenvalue says how much variance its direction carries. A common rule is to keep enough components to explain, say, 90 to 95% of the total variance.'),
      ],
      predict(
        'q5',
        'The four eigenvalues of a dataset\'s covariance matrix are 4, 1, 0.5 and 0.5. What does this print for the share of variance explained by the top two components?',
        'ev = [4, 1, 0.5, 0.5]\nprint(round(sum(ev[:2]) / sum(ev), 3))',
        ['0.833', 'The total variance is 6. The top two carry 4 + 1 = 5, and 5 ÷ 6 is about 0.833, so about 83%.'],
        [
          ['0.667', '0.667 would be 4 out of 6, the first component alone.'],
          ['0.5', 'The top two components carry far more than half of the total.'],
          ['1.0', 'The last two eigenvalues (0.5 each) still carry some variance.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Why this matters for embeddings',
      [
        P('An embedding can have hundreds or thousands of dimensions, which is impossible to draw. PCA (or related methods) can squash it down to 2 or 3 dimensions so you can plot it and look for clusters. Some information is lost, so a plot is a hint, not proof.'),
        NOTE('Fewer dimensions also mean less memory and faster search, at some cost in accuracy. Vector databases offer similar trade-offs.'),
      ],
      mc(
        'q6',
        'You reduce 768-dimensional embeddings to 2 dimensions with PCA to plot them. Two points look close together on the plot. What can you safely conclude?',
        ['They may be similar, but the plot discards information, so confirm with the original vectors.', 'Squashing 768 dimensions into 2 loses detail, so points that look close in the plot can still be far apart in the full space.'],
        [
          ['They are certainly identical in the full space.', 'A 2D plot cannot prove that. Many different points can project to nearby spots.'],
          ['The embeddings are wrong.', 'Nothing suggests an error. The plot is just a lossy summary.'],
          ['PCA adds new information that the vectors lacked.', 'PCA only removes dimensions. It never adds information.'],
        ],
      ),
    ),
  ],
  summary: [
    'An eigenvector keeps its direction under a matrix, and its eigenvalue says how much it is stretched.',
    'For a diagonal matrix, the axes are the eigenvectors and the diagonal numbers are the eigenvalues.',
    'PCA finds the directions of greatest variance (the top eigenvectors of the covariance matrix) to reduce dimensions.',
    'A reduced-dimension plot is a lossy summary: use it for intuition, not proof.',
  ],
  goDeeper: [MML, MIT],
})
