import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const EDGE = { label: 'Edge et al. 2024: From Local to Global, Microsoft GraphRAG (PDF in your folder)', local: '04_Generative_AI/pdfs/Edge_2024_Microsoft_GraphRAG.pdf' }
const GRAPHRAG_REPO = { label: 'Microsoft GraphRAG (repo in your folder)', local: '04_Generative_AI/repos/graphrag' }
const NOTEBOOK = { label: 'RAG_Techniques: graph RAG (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/graph_rag.ipynb' }
const HIER = { label: 'RAG_Techniques: hierarchical indices (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/hierarchical_indices.ipynb' }

export default lesson({
  id: 'rag-graph',
  title: 'GraphRAG',
  module: 'genai',
  topic: 'rag-architecture',
  minutes: 8,
  pieces: [
    piece(
      'The questions chunk retrieval cannot answer',
      [
        P('Top-k retrieval finds the chunks most similar to a question. That is the wrong tool for two kinds of question. **Global questions** ask about the corpus as a whole: "What are the main themes in these 500 incident reports?" No single chunk contains the answer, and the top 10 chunks are an arbitrary sample. **Multi-hop questions** need facts that live in **different documents**: "Which of our suppliers are owned by companies we have sued?" needs supplier records joined to litigation records.'),
        TABLE(
          ['Question type', 'Example', 'Does top-k work?'],
          ['Local / factual', '"What is the per diem in Spain?"', 'Yes, this is its home ground'],
          ['Multi-hop', '"Who manages the person who filed ticket 42?"', 'Rarely: the hops sit in separate chunks'],
          ['Global / thematic', '"What are the recurring causes of outages?"', 'No: the answer is a summary of everything'],
        ),
      ],
      mc(
        'q1',
        'Why does top-k chunk retrieval fail on "What are the main themes across these 500 reports?"',
        ['No chunk contains the themes: the answer requires summarising the whole corpus, and the top k chunks are only a small arbitrary sample of it', 'Similarity search returns passages, and this question is about the collection.'],
        [
          ['The question is too short to embed', 'Length is not the issue. The scope is.'],
          ['500 documents is too many to store', 'That is a small corpus for a vector store.'],
          ['Themes cannot be written in text', 'They can. They just are not stated in any one chunk.'],
        ],
      ),
      { goDeeper: [EDGE] },
    ),
    piece(
      'Build a graph from the text',
      [
        P('**GraphRAG** adds a different index. At ingestion time, a language model reads each chunk and **extracts entities** (people, companies, systems, places) and the **relationships** between them, with a short description for each. These become the **nodes** and **edges** of a knowledge graph, with every element carrying the chunk ids it came from.'),
        FLOW(['Chunks'], ['Model extracts entities and relationships'], ['Merge duplicates into a graph'], ['Detect communities'], ['Summarise each community']),
        CODE('# extraction output, conceptually\nentity: "Acme Ltd" (organisation) - "a supplier of valves"\nentity: "Jane Reed" (person) - "procurement lead"\nrelationship: Jane Reed -> Acme Ltd : "signed the 2024 contract"  [chunk 17]'),
      ],
      mc(
        'q2',
        'What is extracted from each chunk to build the graph?',
        ['Entities and the relationships between them, each with a description and a link back to its source chunk', 'The graph is derived from the text, and stays traceable to it.'],
        [
          ['Only the chunk embeddings', 'Vectors are a separate index. The graph holds entities and relationships.'],
          ['Only the document titles', 'Titles alone cannot answer multi-hop questions.'],
          ['A list of every word, with counts', 'That is a keyword index, not a graph.'],
        ],
      ),
    ),
    piece(
      'Communities and their summaries',
      [
        P('A graph of thousands of entities is still too big to read. GraphRAG runs **community detection** (a clustering algorithm on the graph, such as Leiden) to find groups of densely connected entities, which usually correspond to topics. Then a model writes a **summary of each community**, and summaries of groups of communities, forming a **hierarchy** from narrow clusters up to the whole corpus.'),
        TABLE(
          ['Level', 'Holds', 'Answers'],
          ['Entities and relationships', 'Individual facts, with sources', 'Multi-hop questions'],
          ['Community summaries', 'What one cluster of entities is about', 'Thematic questions about one area'],
          ['Top-level summaries', 'What the whole corpus covers', 'Global questions'],
        ),
      ],
      mc(
        'q3',
        'Why does GraphRAG summarise communities rather than just storing the graph?',
        ['A community summary is a readable, pre-computed answer to "what is this cluster about", which is what global and thematic questions need', 'Summaries turn structure into something the model can read directly.'],
        [
          ['Because graphs cannot be stored in a database', 'Graphs are stored perfectly well.'],
          ['To reduce the number of entities to one', 'Entities are kept. Summaries sit above them.'],
          ['To encrypt the relationships', 'Summarisation is not security.'],
        ],
      ),
    ),
    piece(
      'Local and global search',
      [
        P('With that index, GraphRAG answers in two modes. **Local search** starts from the entities mentioned in the question, walks out to their neighbours and the chunks they came from, and answers from that neighbourhood: good for multi-hop questions. **Global search** goes the other way: it asks **many community summaries** to each contribute a partial answer, then **combines** those into one, which is a map-reduce over the corpus.'),
        FLOW(['Global question'], ['Each community summary gives a partial answer'], ['Rank and merge the partials'], ['Final synthesised answer']),
      ],
      predict(
        'q4',
        'Global search sends the question to each of 40 community summaries, then makes one final combining call. How many model calls is that? What does this print?',
        'communities = 40\nprint(communities + 1)',
        ['41', 'Forty partial answers plus one combining call. Global search is powerful and clearly more expensive than a single top-k query.'],
        [
          ['40', 'The final step that merges the partial answers is another call.'],
          ['1', 'That would be simple RAG, which cannot answer a global question.'],
          ['80', 'Each community is asked once, not twice.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'What it costs',
      [
        P('Be honest about the price. Building the graph means a model call over **every chunk** for extraction, plus summarisation of every community, so indexing a large corpus can cost hundreds or thousands of times more than embedding it. Queries cost more too, especially global search. And the graph must be **rebuilt or patched** when documents change. That is why GraphRAG is reserved for corpora where these questions genuinely matter.'),
        TABLE(
          ['', 'Vector RAG', 'GraphRAG'],
          ['Indexing cost', 'One embedding call per chunk', 'Extraction and summarisation calls per chunk and community'],
          ['Query cost', 'One call', 'One for local search, many for global'],
          ['Updates', 'Re-embed changed chunks', 'Re-extract and re-cluster affected parts'],
          ['Best at', 'Specific factual lookups', 'Multi-hop and whole-corpus questions'],
        ),
        NOTE('A cheaper middle path, when you only need thematic answers: hierarchical summarisation (RAPTOR-style). Summarise clusters of chunks into a tree, with no entity extraction, and retrieve from any level.'),
      ],
      mc(
        'q5',
        'Your users ask specific factual questions about a 50,000-page manual, with no multi-hop or thematic questions. Is GraphRAG the right choice?',
        ['No: strong vector plus keyword retrieval with reranking fits those questions, and the graph\'s indexing cost would buy nothing', 'Match the index to the questions you actually get.'],
        [
          ['Yes, because GraphRAG is always better', 'It is better at specific kinds of question, and more expensive everywhere.'],
          ['Yes, because the corpus is large', 'Size alone does not call for a graph.'],
          ['Only if the manual is in English', 'Language is not the deciding factor.'],
        ],
      ),
      { goDeeper: [GRAPHRAG_REPO, HIER] },
    ),
    piece(
      'When you already have a graph',
      [
        P('If your organisation already maintains **structured relationships** (a product catalogue, an org chart, an asset database, an existing knowledge graph), you do not need to extract one from text. You can let the model **query it directly**: translate the question into a graph query or SQL, run it, and give the result to the model as context. That is exact, cheap and auditable, and it combines well with vector search over the surrounding documents.'),
        CODE('# hybrid: structured facts plus text\nfacts  = graph.query("MATCH (p:Person)-[:MANAGES]->(q) WHERE q.id = $id RETURN p")\nchunks = vector_store.search(question, k=4)'),
      ],
      mc(
        'q6',
        'A question asks who manages the owner of ticket 42, and your company already has an org chart database. What is the best approach?',
        ['Query the org chart for the exact relationship, and give that result to the model alongside any relevant text', 'Existing structured data answers relationship questions exactly, with no extraction step.'],
        [
          ['Extract a new graph from documents with a language model', 'That would reinvent, less reliably, data you already hold.'],
          ['Embed the org chart as plain text and hope the right chunk is retrieved', 'A precise relationship lookup is better served by a query.'],
          ['Ask the model to guess from its training data', 'It has never seen your org chart.'],
        ],
      ),
    ),
  ],
  summary: [
    'Top-k retrieval cannot answer global questions (about the whole corpus) or multi-hop questions (facts spread across documents).',
    'GraphRAG extracts entities and relationships from every chunk, clusters them into communities, and summarises those into a hierarchy.',
    'Local search walks the neighbourhood of the question\'s entities. Global search collects partial answers from many community summaries and merges them.',
    'The indexing and query cost is high, so use it only for those question types. If structured data already exists, query it directly instead.',
  ],
  goDeeper: [EDGE, GRAPHRAG_REPO, NOTEBOOK, HIER],
})
