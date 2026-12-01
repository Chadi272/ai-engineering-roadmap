import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const QDRANT_Q = { label: 'Qdrant documentation: quantization', url: 'https://qdrant.tech/documentation/manage-data/quantization/' }
const HNSW = { label: 'Malkov and Yashunin 2016: HNSW (PDF in your folder)', local: '04_Generative_AI/pdfs/Malkov_2016_HNSW_Graphs.pdf' }
const AZURE_SEARCH = { label: 'Azure AI Search documentation: vector compression', url: 'https://learn.microsoft.com/en-us/azure/search/vector-search-how-to-quantization' }

export default lesson({
  id: 'vdb-quantization',
  title: 'Quantization and memory',
  module: 'genai',
  topic: 'embeddings-vectordb',
  minutes: 6,
  pieces: [
    piece(
      'Memory is the main bill',
      [
        P('Vector search is fast mostly when the vectors and the index sit in **RAM**, and RAM is expensive. A collection of 10 million 1,536-dimensional vectors stored as 32-bit floats takes about 61 GB before any index overhead. That drives hardware cost, and sets the size of the machine you need. **Quantization** shrinks the stored numbers to cut that bill.'),
      ],
      predict(
        'q1',
        '10 million vectors with 1,536 dimensions are stored as float32 (4 bytes per number). What does this print for the raw size in gigabytes (1 GB = 1,000,000,000 bytes)?',
        'n, d, nbytes = 10_000_000, 1536, 4\nprint(n * d * nbytes / 1_000_000_000)',
        ['61.44', '10 million × 1,536 × 4 bytes = 61.44 GB. Quantization can bring that down by 4 to 32 times.'],
        [
          ['6.144', 'That is ten times too small.'],
          ['15.36', 'That leaves out the 4 bytes per number.'],
          ['614.4', 'That is ten times too large.'],
        ],
        { py: true },
      ),
      { goDeeper: [QDRANT_Q, AZURE_SEARCH] },
    ),
    piece(
      'Scalar quantization: int8',
      [
        P('**Scalar quantization** replaces each 32-bit float with an **8-bit integer** (256 possible values), by mapping the range of values onto 0 to 255. The vector uses **4 times** less memory. The loss in search quality is usually small, because the rankings change very little.'),
        CODE('# idea: map the range [lo, hi] to 0..255\nq = round((x - lo) / (hi - lo) * 255)'),
        TABLE(
          ['Format', 'Bytes per number', 'Size of 1,536 dimensions'],
          ['float32', '4', '6,144 bytes'],
          ['int8', '1', '1,536 bytes'],
        ),
      ],
      predict(
        'q2',
        'Values range from -1 to 1 and are mapped onto 0 to 255. What does this print for the integer that the value 0.5 becomes?',
        'lo, hi, x = -1, 1, 0.5\nprint(round((x - lo) / (hi - lo) * 255))',
        ['191', '(0.5 − (−1)) ÷ 2 = 0.75, and 0.75 × 255 = 191.25, which rounds to 191.'],
        [
          ['128', 'That would be the value 0. Here, x is 0.5.'],
          ['255', 'That is the maximum, which is the value 1.'],
          ['0.75', 'That is the position in the range before it is multiplied by 255.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Binary quantization: 1 bit per dimension',
      [
        P('**Binary quantization** keeps only the **sign** of each dimension: 1 bit instead of 32, which is **32 times smaller**. Comparing two binary vectors uses very fast bit operations (Hamming distance). The saving is huge, but the quality drops more, and it works best with high-dimensional models designed for it (often 1,024 dimensions or more).'),
        FLOW(['Vector of 32-bit floats'], ['Keep only positive or negative'], ['A string of bits'], ['Compare with XOR and bit counting']),
      ],
      predict(
        'q3',
        'What does this print for the size in gigabytes of 1,000,000 vectors of 1,536 dimensions at float32, int8 and 1 bit per dimension?',
        'n, d = 1_000_000, 1536\nprint(n * d * 4 / 1e9, n * d * 1 / 1e9, n * d / 8 / 1e9)',
        ['6.144 1.536 0.192', 'float32 needs 6.144 GB, int8 needs 1.536 GB (4 times less) and 1 bit per dimension needs 0.192 GB (32 times less).'],
        [
          ['6.144 6.144 6.144', 'The size depends on the number of bytes per dimension.'],
          ['1.536 6.144 0.192', 'The first two values are swapped. float32 is the largest.'],
          ['6.144 1.536 1.536', 'One bit per dimension is eight times smaller than int8.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Product quantization (PQ)',
      [
        P('**Product quantization** splits each vector into several **sub-vectors**, and replaces each with the id of its nearest entry in a small learned **codebook**. A 1,536-number vector may become, say, 96 one-byte codes. It can compress by **dozens of times**, with more loss than int8. It is common in very large collections, where memory dominates.'),
        TABLE(
          ['Method', 'Compression', 'Quality loss', 'Typical use'],
          ['Scalar (int8)', '4 times', 'Small', 'A safe default'],
          ['Binary', '32 times', 'Larger, needs rescoring', 'Huge collections, fast pre-selection'],
          ['Product (PQ)', '10-60 times', 'Moderate to large', 'Very large collections'],
        ),
      ],
      mc(
        'q4',
        'You need the largest memory saving, and can accept a quality drop that is later corrected. Which method gives the highest compression?',
        ['Binary quantization (32 times smaller), or product quantization at high compression', 'Both trade quality for much smaller storage.'],
        [
          ['Using float64 instead of float32', 'That doubles the memory.'],
          ['Scalar quantization to int8 gives 100 times', 'int8 gives 4 times.'],
          ['No quantization at all', 'That is the largest option.'],
        ],
      ),
    ),
    piece(
      'Rescoring: get the quality back',
      [
        P('A standard recipe recovers most of the lost quality. Keep a **compressed copy** in fast memory for the search, and the **full-precision vectors on cheaper disk**. Search the compressed index for, say, the top 100 candidates (an **oversampled** list), then **rescore** those candidates with the original vectors and return the best 10. Because you only touch 100 full vectors, it stays fast.'),
        FLOW(['Search compressed vectors in RAM'], ['Take top 100 candidates'], ['Rescore with full-precision vectors from disk'], ['Return the top 10']),
        NOTE('Always measure recall before and after enabling quantization on your own data, as the loss varies by model and dataset.'),
      ],
      mc(
        'q5',
        'Why does searching 100 compressed candidates and rescoring them with full-precision vectors work well?',
        ['The cheap compressed search narrows millions of vectors to a small candidate set, and the precise rescoring only has to handle those, restoring most of the accuracy', 'It combines fast approximate selection with precise final ranking.'],
        [
          ['Rescoring removes the need for any index', 'The compressed index is what makes the first stage fast.'],
          ['Full-precision vectors are never needed', 'They are used to rescore.'],
          ['It makes the vectors longer', 'The number of dimensions does not change.'],
        ],
      ),
    ),
    piece(
      'Decide with measurements',
      [
        P('Quantization is one of several ways to cut cost. Others: **shorter embeddings** (Matryoshka truncation), **a smaller embedding model**, **storing vectors on disk** with a disk-friendly index, and **dropping low-value chunks**. Decide with measurements: take your evaluation questions, compare recall@k and latency for each option, and pick the cheapest that meets your quality target.'),
      ],
      mc(
        'q6',
        'Your vector database is too expensive, and your quality target is recall@10 of at least 0.95. What is the best way to choose between quantization options?',
        ['Test each option on your evaluation questions, and pick the cheapest one that keeps recall@10 at or above 0.95', 'Measured quality on your own data should drive the decision.'],
        [
          ['Pick the highest compression available, without testing', 'It may break your quality target.'],
          ['Avoid compression because it is always harmful', 'Moderate compression is often almost free in quality.'],
          ['Choose randomly', 'The decision should rest on data.'],
        ],
      ),
    ),
  ],
  summary: [
    'Vector memory is the main cost: n × dimensions × bytes per number.',
    'Scalar (int8) quantization is 4 times smaller with a small loss, binary is 32 times smaller, and product quantization compresses dozens of times.',
    'Rescoring fixes much of the quality loss: search compressed vectors for extra candidates, then rerank them with full-precision vectors.',
    'Always measure recall and latency on your own data, and choose the cheapest option that meets your target.',
  ],
  goDeeper: [QDRANT_Q, AZURE_SEARCH, HNSW],
})
