import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const AZURE_SEARCH = { label: 'Azure AI Search documentation', url: 'https://learn.microsoft.com/en-us/azure/search/' }
const QDRANT = { label: 'Qdrant documentation', url: 'https://qdrant.tech/documentation/' }
const RETRIEVAL = { label: 'RetrievalTutorials (repo in your folder)', local: '04_Generative_AI/repos/RetrievalTutorials' }

export default lesson({
  id: 'vdb-operations',
  title: 'Operating a vector database',
  module: 'genai',
  topic: 'embeddings-vectordb',
  minutes: 7,
  pieces: [
    piece(
      'Choosing a vector store',
      [
        P('Options range from a **library** inside your process (FAISS, an in-memory index), through **extensions** to a database you already run (such as PostgreSQL with pgvector), to **dedicated vector databases** (such as Qdrant, Weaviate, Milvus or Chroma) and **managed cloud search services** (such as Azure AI Search or Amazon OpenSearch). None is best for everyone. Features and limits change quickly, so check current documentation.'),
        TABLE(
          ['Situation', 'Reasonable choice'],
          ['A prototype, thousands of vectors', 'An in-memory index or a simple local database'],
          ['Already on PostgreSQL, moderate scale', 'pgvector keeps data and vectors together'],
          ['Large scale, rich filtering, own control', 'A dedicated vector database'],
          ['Enterprise on a cloud platform', 'The platform\'s managed search service, for security and integration'],
        ),
      ],
      mc(
        'q1',
        'A small team with an existing PostgreSQL database wants semantic search over 200,000 documents with the least extra infrastructure. What is a sensible first choice?',
        ['The pgvector extension in the existing database, which keeps data and vectors in one place', 'It adds vector search without a new system to run.'],
        [
          ['Build a new distributed cluster from scratch', 'That is far more than 200,000 documents need.'],
          ['Print the documents and search by hand', 'That does not meet the goal.'],
          ['Drop PostgreSQL and rewrite the whole product', 'There is no reason for that.'],
        ],
      ),
      { goDeeper: [QDRANT, AZURE_SEARCH] },
    ),
    piece(
      'Stable ids and upserts',
      [
        P('Give every chunk a **stable id**, for example a hash of its source and position, or `document_id#chunk_number`. With a stable id, you can **upsert** (insert or update) safely: re-running an ingestion job replaces the old chunk instead of creating a duplicate. Without stable ids, every re-run piles up more copies, and search results fill with duplicates.'),
      ],
      predict(
        'q2',
        'This simulates a vector store keyed by id. Ingestion runs twice on the same two chunks. What does this print?',
        'store = {}\nfor run in range(2):\n    for chunk_id, text in [("doc1#0", "Intro"), ("doc1#1", "Details")]:\n        store[chunk_id] = text\nprint(len(store))',
        ['2', 'With stable ids, the second run overwrites the same two entries. Using fresh random ids each run would have given 4 copies.'],
        [
          ['4', 'That would happen if each run created new ids, which is the problem stable ids avoid.'],
          ['1', 'There are two distinct ids.'],
          ['0', 'The store holds the chunks after ingestion.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Metadata schema and deletions',
      [
        P('Decide the metadata early, because it is hard to retrofit: **source document id, URL or path, title, section, page, language, timestamps, version, access group**, and the **embedding model name**. When a source document is **updated or deleted**, you must find and remove all of its chunks, and add the new ones. That is only possible if every chunk carries its source id. Otherwise, stale and deleted content stays searchable, and may be quoted to users.'),
      ],
      fixbug(
        'q3',
        'A policy document was deleted, but the assistant still quotes it. Find the faulty line, then pick the fix.',
        [
          [0, 'def delete_document(doc_id):'],
          [1, 'database.delete_document_row(doc_id)'],
          [1, 'return "deleted"'],
        ],
        2,
        'database.delete_document_row(doc_id); vector_store.delete(filter={"doc_id": doc_id})',
        [
          ['return "deleted and re-indexed"', 'Changing the message does not remove the chunks.'],
          ['vector_store.add(doc_id)', 'That would add content, not remove it.'],
          ['database.delete_document_row(doc_id) twice', 'Deleting the row twice does not touch the vector store.'],
        ],
        {
          lineWhy: { 1: 'The function signature is fine.', 3: 'The return value is fine. The deletion is incomplete.' },
          correct: 'The row was removed from the main database, but the chunk vectors still live in the vector store. Delete them there too, using the document id stored in their metadata.',
        },
      ),
    ),
    piece(
      'Versioned collections and re-embedding',
      [
        P('When you change the embedding model, the chunking, or the metadata, you must **re-index**. Do it **next to the live index** with a new collection name (for example `docs_v2`), test it, and then switch an **alias or setting** to point to it. Keep the old one for a short time so you can switch back. This is a **blue-green** deployment for your search index.'),
        FLOW(['Build docs_v2 beside docs_v1'], ['Evaluate it on test questions'], ['Switch the alias to docs_v2'], ['Keep docs_v1 for rollback'], ['Delete docs_v1 later']),
      ],
      mc(
        'q4',
        'You are replacing the embedding model of a live search service. Which rollout reduces risk the most?',
        ['Build a new collection with the new model, test it against the old one, switch an alias when it wins, and keep the old one for rollback', 'It avoids mixed vectors and allows an instant rollback.'],
        [
          ['Delete the old collection and rebuild it in place', 'Users would get errors during the rebuild, and there would be no rollback.'],
          ['Embed new queries with the new model against the old vectors', 'The spaces do not match.'],
          ['Change the model on Friday evening and hope', 'A change without testing or rollback is risky.'],
        ],
      ),
    ),
    piece(
      'Scale, replication and cost',
      [
        P('As collections and traffic grow, the same ideas as in system design apply. **Sharding** splits data across machines when it no longer fits on one. **Replication** keeps copies so that reads scale and a machine failure does not take search down. **Caching** answers for frequent queries. **Quantization** and **disk-based indexes** cut memory. Keep an eye on the three costs: **memory** (for the index), **compute** (for queries and embedding new content) and **embedding API calls** (for large re-indexing jobs).'),
        TABLE(
          ['Concern', 'Tool'],
          ['Data too big for one machine', 'Sharding'],
          ['More read traffic, or fault tolerance', 'Replication'],
          ['Repeated popular queries', 'A cache in front'],
          ['Memory too expensive', 'Quantization, disk indexes'],
        ),
      ],
      mc(
        'q5',
        'Your vector database handles reads well, but a single machine failure would stop all search. What addresses this?',
        ['Replication: keep copies of the data on other nodes, so a failure does not take search down', 'Copies provide redundancy and spread the read load.'],
        [
          ['Larger font in the dashboard', 'Presentation changes nothing about availability.'],
          ['Sharding without copies', 'Sharding splits data. Without copies, losing a node loses its part.'],
          ['A lower number of dimensions', 'That reduces memory use, not the risk of a failure.'],
        ],
      ),
    ),
    piece(
      'Monitor what matters',
      [
        P('Operate the store like any production service, and add checks specific to search quality:'),
        TABLE(
          ['What to watch', 'Why'],
          ['Query latency (p50, p95, p99)', 'Slow tails hurt users'],
          ['Recall against a fixed test set, run regularly', 'Catches silent quality drops after changes'],
          ['Empty or very low-score results', 'Signals missing content or a broken pipeline'],
          ['Index size and memory use', 'Capacity planning'],
          ['Ingestion failures and lag', 'Stale content reaches users'],
          ['Access-control filters in logs', 'Proves that restricted content was never returned'],
        ),
        NOTE('A quiet failure mode: ingestion silently stops, and the assistant keeps answering from old documents. Alert on "newest document age".'),
      ],
      mc(
        'q6',
        'Users say the assistant\'s answers feel out of date, but there are no errors anywhere. Which monitor would have revealed this?',
        ['Ingestion lag or "age of the newest indexed document", which shows that new content stopped arriving', 'Freshness metrics catch silent pipeline failures.'],
        [
          ['CPU temperature of the laptop', 'That says nothing about index freshness.'],
          ['The font size of the answers', 'Presentation is unrelated.'],
          ['The number of dimensions', 'That is a fixed property.'],
        ],
      ),
    ),
  ],
  summary: [
    'Choose the store to fit the situation: a library or pgvector for small and simple, a dedicated vector database for scale, or a managed search service on a cloud platform.',
    'Use stable chunk ids so that upserts replace instead of duplicating, and keep source ids in metadata so that updates and deletions can find every chunk.',
    'Re-index into a new versioned collection, test it, switch an alias, and keep the old one for rollback.',
    'Use sharding and replication for scale and failure tolerance, and monitor latency, recall on a test set, empty results and freshness.',
  ],
  goDeeper: [QDRANT, AZURE_SEARCH, RETRIEVAL],
})
