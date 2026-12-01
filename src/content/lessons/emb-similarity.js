import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const SBERT = { label: 'Sentence Transformers: semantic search and similarity', url: 'https://www.sbert.net/examples/sentence_transformer/applications/semantic-search/README.html' }
const RETRIEVAL = { label: 'RetrievalTutorials (repo in your folder)', local: '04_Generative_AI/repos/RetrievalTutorials' }
const MIT = { label: 'MIT 18.06 Linear Algebra: dot products and projections', url: 'https://ocw.mit.edu/courses/18-06sc-linear-algebra-fall-2011/' }

export default lesson({
  id: 'emb-similarity',
  title: 'Similarity: cosine, dot product and distance',
  module: 'genai',
  topic: 'embeddings-vectordb',
  minutes: 7,
  pieces: [
    piece(
      'Three ways to compare vectors',
      [
        P('To search, you need a number that says **how close** two vectors are. Three measures are common, and you met the maths in the linear algebra lessons:'),
        TABLE(
          ['Measure', 'Formula', 'Higher means'],
          ['Dot product', 'a · b = sum of a_i × b_i', 'More similar (but also affected by length)'],
          ['Cosine similarity', 'a · b / (|a| × |b|)', 'More similar in direction, whatever the length'],
          ['Euclidean distance', 'square root of the sum of (a_i − b_i)²', 'LOWER means closer'],
        ),
        P('Cosine similarity looks only at the **angle** between vectors, from −1 (opposite) through 0 (unrelated, at right angles) to 1 (same direction). For text, direction carries the meaning, so cosine is the most common choice.'),
      ],
      mc(
        'q1',
        'Which measure ignores the length of the vectors and compares only their direction?',
        ['Cosine similarity', 'It divides by the lengths, which leaves only the angle.'],
        [
          ['The raw dot product', 'It grows with the lengths of the vectors.'],
          ['Euclidean distance', 'It depends on how far apart the points are, including length differences.'],
          ['The number of dimensions', 'That is a property of the model, not a similarity measure.'],
        ],
      ),
      { goDeeper: [SBERT, MIT] },
    ),
    piece(
      'Computing cosine similarity',
      [
        P('Cosine similarity is the dot product divided by the product of the two lengths. For the vectors `[1, 0]` and `[1, 1]`, the dot product is 1, their lengths are 1 and √2, and the cosine is 1 ÷ 1.414 ≈ 0.707, which is the cosine of a 45° angle.'),
      ],
      predict(
        'q2',
        'What does this print?',
        'import math\na, b = [1, 0], [1, 1]\ndot = sum(x * y for x, y in zip(a, b))\nnorm = lambda v: math.sqrt(sum(x * x for x in v))\nprint(round(dot / (norm(a) * norm(b)), 3))',
        ['0.707', 'The dot product is 1, and the lengths are 1 and 1.414, so the cosine is 0.707, which is a 45° angle.'],
        [
          ['1.0', 'That would mean the vectors point in exactly the same direction.'],
          ['0.5', 'That is the dot product divided by the squared length of b (2). Divide by the product of the lengths.'],
          ['1.414', 'That is the length of b, not the cosine.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'The classic bug: forgetting to normalise',
      [
        P('If you compute only the dot product, vectors with larger magnitude look more similar, even if their direction is no closer. This quietly distorts rankings.'),
      ],
      fixbug(
        'q3',
        'This function is supposed to return cosine similarity, but a long vector always looks more similar than a short one. Find the line, then pick the fix.',
        [
          [0, 'import math'],
          [0, 'def cosine(a, b):'],
          [1, 'dot = sum(x * y for x, y in zip(a, b))'],
          [1, 'return dot'],
        ],
        4,
        'return dot / (math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b)))',
        [
          ['return dot * len(a)', 'Multiplying by the dimension count adds nothing useful, and still depends on magnitude.'],
          ['return dot ** 2', 'Squaring makes large values larger, which worsens the length bias.'],
          ['return abs(dot)', 'The absolute value removes the sign (opposite direction), and the length bias remains.'],
        ],
        {
          lineWhy: { 1: 'The import is needed for the square root.', 2: 'The signature is fine.', 3: 'The dot product is the correct numerator.' },
          correct: 'Cosine similarity divides the dot product by the product of the two vector lengths. Without it, the result grows with magnitude.',
          verify: [{ py: 'import math\ndef cosine(a, b):\n    dot = sum(x * y for x, y in zip(a, b))\n    return dot / (math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b)))\nprint(cosine([3, 0], [1, 0]))', expect: '1.0' }],
        },
      ),
    ),
    piece(
      'Normalised vectors make it simpler',
      [
        P('Many embedding models output vectors that are already **normalised** to length 1. For unit-length vectors, **the dot product equals the cosine similarity**, and the ranking by Euclidean distance is the same too. That is why vector databases often just compute the dot product, which is the cheapest. Always read the model card, to know whether the vectors are normalised, and make sure the database metric matches.'),
        CODE('# normalise a vector to length 1\nv = v / np.linalg.norm(v)'),
        TABLE(
          ['Vectors', 'Cosine', 'Dot product', 'Euclidean ranking'],
          ['Normalised (length 1)', 'Same ranking', 'Same ranking', 'Same ranking'],
          ['Not normalised', 'Direction only', 'Also depends on length', 'Different'],
        ),
      ],
      mc(
        'q4',
        'Your embedding model outputs unit-length vectors. Which database metric gives the same ranking as cosine similarity, but is the cheapest to compute?',
        ['The dot product', 'For unit-length vectors, the dot product equals the cosine.'],
        [
          ['A metric that divides by lengths again and again', 'That repeats work that is unnecessary for unit vectors.'],
          ['Hamming distance on the raw text', 'That is about characters, not vector similarity.'],
          ['The number of dimensions', 'That is a property, not a metric.'],
        ],
      ),
    ),
    piece(
      'Similarity, distance and the top-k',
      [
        P('Search returns the **k most similar** items (top-k). Be careful with direction: **higher similarity is better**, but **lower distance is better**. Some systems report "cosine distance" = 1 − cosine similarity, which flips the order. Mixing the two up reverses your results.'),
      ],
      predict(
        'q5',
        'Cosine similarities between a query and four documents are below. What does this print for the indices of the top 2 most similar documents?',
        'sims = [0.31, 0.92, 0.55, 0.78]\ntop2 = sorted(range(len(sims)), key=lambda i: sims[i], reverse=True)[:2]\nprint(top2)',
        ['[1, 3]', 'The highest similarities are 0.92 (index 1) and 0.78 (index 3).'],
        [
          ['[0, 2]', 'Those are the two lowest similarities.'],
          ['[3, 1]', 'The order is reversed. The most similar (0.92, index 1) comes first.'],
          ['[0.92, 0.78]', 'The code returns indices, not similarity values.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Writing the dot product',
      [
        P('Finally, in NumPy, the similarity of a query vector to all stored vectors at once is a single matrix-vector product, which is why vector search is fast.'),
        CODE('# docs: shape (n, d), query: shape (d,)\nscores = docs @ query        # shape (n,)'),
      ],
      snippet(
        'q6',
        'With NumPy arrays `docs` (shape n × d) and `query` (shape d), write the expression that gives one similarity score per document.',
        {
          placeholder: 'docs ... query',
          accept: ['docs @ query', 'np.dot(docs, query)', 'docs.dot(query)'],
          hint: 'A matrix times a vector gives one number per row.',
          near: [[/^docs\*query$/, '`docs * query` multiplies element by element and returns the same shape as docs. Use the matrix product `@`.']],
          correct: 'Yes. The matrix-vector product computes all n dot products at once.',
          wrong: 'Not quite. Use docs @ query (or np.dot(docs, query)).',
        },
      ),
    ),
  ],
  summary: [
    'Dot product, cosine similarity and Euclidean distance compare vectors. Higher is better for the first two, lower is better for distance.',
    'Cosine similarity = dot product ÷ (length of a × length of b), and compares only direction. Forgetting to divide is a common bug.',
    'For unit-length vectors, dot product, cosine and Euclidean ranking all agree, so databases use the cheapest one.',
    'Search returns the top-k by similarity. Watch the sign: "distance" reverses the order.',
  ],
  goDeeper: [SBERT, RETRIEVAL, MIT],
})
