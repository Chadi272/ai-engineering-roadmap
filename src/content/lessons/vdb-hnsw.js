import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const HNSW = { label: 'Malkov and Yashunin 2016: Hierarchical Navigable Small World graphs (PDF in your folder)', local: '04_Generative_AI/pdfs/Malkov_2016_HNSW_Graphs.pdf' }
const RETRIEVAL = { label: 'RetrievalTutorials (repo in your folder)', local: '04_Generative_AI/repos/RetrievalTutorials' }
const QDRANT = { label: 'Qdrant documentation: indexing and HNSW', url: 'https://qdrant.tech/documentation/manage-data/indexing/' }

export default lesson({
  id: 'vdb-hnsw',
  title: 'Vector search and HNSW',
  module: 'genai',
  topic: 'embeddings-vectordb',
  minutes: 7,
  pieces: [
    piece(
      'The brute-force problem',
      [
        P('The obvious way to find the nearest vectors is **exact search**: compare the query with **every** stored vector and keep the best. That is perfectly accurate, and its cost grows in a straight line with the collection. For a few thousand vectors, it is fine. For tens of millions, every query would take far too long.'),
      ],
      predict(
        'q1',
        'A collection holds 1,000,000 vectors of 768 dimensions. A brute-force search multiplies the query by every number in every vector. How many multiplications does one query need? What does this print?',
        'n, d = 1_000_000, 768\nprint(n * d)',
        ['768000000', 'One query requires 768 million multiplications. At thousands of queries per second, brute force does not scale.'],
        [
          ['1000000', 'That is the number of vectors. Each comparison multiplies 768 pairs of numbers.'],
          ['768', 'That is the cost of comparing with a single vector.'],
          ['1000768', 'The cost multiplies, it does not add.'],
        ],
        { py: true },
      ),
      { goDeeper: [HNSW, QDRANT] },
    ),
    piece(
      'Approximate nearest neighbours',
      [
        P('The practical answer is **approximate nearest neighbour (ANN)** search. It builds an **index** that lets the search look at only a **tiny fraction** of the vectors, and returns results that are **almost always** the true nearest neighbours, with a small chance of missing a few. You trade a little accuracy (recall) for a huge gain in speed.'),
        TABLE(
          ['', 'Exact search', 'ANN index'],
          ['Accuracy', '100%', 'Typically 95-99%+ recall, tunable'],
          ['Speed', 'Grows with collection size', 'Grows very slowly'],
          ['Memory', 'Just the vectors', 'Vectors plus the index'],
          ['Build time', 'None', 'Index must be built and updated'],
        ),
      ],
      mc(
        'q2',
        'What does an approximate nearest neighbour index give up in exchange for speed?',
        ['It may occasionally miss a true nearest neighbour, so recall is slightly below 100%', 'That small loss is accepted in return for far faster queries.'],
        [
          ['It can no longer work with embeddings', 'ANN indexes are built for embeddings.'],
          ['It needs no memory at all', 'Indexes use extra memory.'],
          ['It ranks the results at random', 'The results are nearly always the true nearest ones.'],
        ],
      ),
    ),
    piece(
      'HNSW: a graph you can navigate',
      [
        P('**HNSW** (Hierarchical Navigable Small World) is the most widely used ANN method. It links each vector to a few **neighbours**, forming a graph. To search, you start somewhere, and repeatedly **move to whichever neighbour is closest to the query**, until no neighbour is closer. This greedy walk reaches the neighbourhood of the answer in very few steps.'),
        P('The "hierarchical" part works like a **motorway system**: the upper layers hold few points joined by long links (fast travel across the space), and the bottom layer holds all points with short links (fine local search). The search enters at the top, goes down layer by layer, and refines.'),
        FLOW(['Top layer: few points, long jumps'], ['Middle layer: more points'], ['Bottom layer: all points, short links'], ['Nearest neighbours found']),
      ],
      mc(
        'q3',
        'What is the purpose of the layered structure in HNSW?',
        ['The sparse upper layers let the search cross the space quickly with long jumps, and the dense lower layers refine it locally', 'Like motorways and local streets, the layers speed up navigation.'],
        [
          ['Each layer stores a different language', 'The layers organise the same vectors for navigation.'],
          ['The layers hold copies of the data for backup', 'They are for search speed, not backup.'],
          ['The layers encrypt the vectors', 'HNSW is about search, not security.'],
        ],
      ),
    ),
    piece(
      'The settings that matter',
      [
        P('Three parameters control the trade-off. Names vary a little between products, but the ideas are the same:'),
        TABLE(
          ['Parameter', 'Meaning', 'Higher value means'],
          ['M', 'Links per vector in the graph', 'Better recall, more memory, slower builds'],
          ['efConstruction', 'Size of the candidate list while building', 'A better graph, a slower build'],
          ['efSearch (or ef)', 'Size of the candidate list while querying', 'Better recall, slower queries'],
        ),
        NOTE('efSearch can be changed per query. It is the easiest knob for trading speed against recall at run time.'),
      ],
      mc(
        'q4',
        'Your queries are fast enough, but recall is only 90%. Which setting should you try raising first?',
        ['efSearch, the size of the candidate list at query time', 'A larger candidate list explores more of the graph, which raises recall at a cost in speed.'],
        [
          ['The number of dimensions of the vectors', 'That is fixed by the embedding model.'],
          ['The temperature of the language model', 'That setting is unrelated to the index.'],
          ['The number of documents', 'Adding documents does not raise recall.'],
        ],
      ),
    ),
    piece(
      'Measuring recall',
      [
        P('To tune an index, measure its **recall**: for a sample of queries, compare what the ANN index returns with the true top-k from an exact search. Recall@k here is the fraction of the true nearest neighbours that the index found.'),
      ],
      predict(
        'q5',
        'The exact top-5 for a query are below, and so are the ANN results. What does this print for the recall?',
        'exact = {12, 7, 33, 5, 90}\nann = {12, 7, 5, 41, 90}\nprint(len(exact & ann) / len(exact))',
        ['0.8', 'The ANN index found 4 of the 5 true neighbours (12, 7, 5, 90), and missed 33. Recall is 4 ÷ 5 = 0.8.'],
        [
          ['1.0', 'It missed 33 and returned 41, which is not a true neighbour.'],
          ['0.6', 'The overlap is 4 items, not 3.'],
          ['4', 'Recall is a fraction of the true neighbours, not a count.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Other index types, and what you pay',
      [
        P('HNSW is not the only choice. **IVF** (inverted file) clusters the vectors and searches only the nearest clusters. **Flat** (exact) is simple and right for small collections. **DiskANN-style** indexes keep most of the data on disk to save memory. HNSW is popular because it is fast and accurate, but it keeps the graph **in memory**, and the index can use a lot of RAM on top of the vectors, and updates and deletes are more awkward than appends.'),
        TABLE(
          ['Index', 'Good for', 'Watch out for'],
          ['Flat (exact)', 'Small collections (up to tens of thousands)', 'Slow at scale'],
          ['HNSW', 'Fast, high-recall search in memory', 'Memory use, build time'],
          ['IVF', 'Large collections, lower memory', 'Needs training on a sample, recall depends on probes'],
        ),
      ],
      mc(
        'q6',
        'You have 20,000 vectors and low traffic. Which index is the most sensible?',
        ['A flat (exact) search, since it is perfectly accurate and fast enough at this size, with no index to tune', 'ANN adds complexity that this size does not need.'],
        [
          ['A huge distributed HNSW cluster', 'That is far more than the problem needs.'],
          ['No search at all', 'Search is the point of the system.'],
          ['An index that returns random results', 'That would defeat the purpose.'],
        ],
      ),
    ),
  ],
  summary: [
    'Exact search compares the query with every vector, so cost grows linearly. It is too slow for large collections.',
    'Approximate nearest neighbour indexes trade a little recall for a huge speed gain.',
    'HNSW is a layered graph: sparse upper layers jump across the space, dense lower layers refine. Tune M, efConstruction and efSearch.',
    'Measure recall against exact search. Use flat search for small collections, and remember that HNSW costs memory.',
  ],
  goDeeper: [HNSW, QDRANT, RETRIEVAL],
})
