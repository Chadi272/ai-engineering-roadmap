import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const AZURE_SEARCH = { label: 'Azure AI Search documentation: hybrid search', url: 'https://learn.microsoft.com/en-us/azure/search/hybrid-search-overview' }
const RETRIEVAL = { label: 'RetrievalTutorials (repo in your folder)', local: '04_Generative_AI/repos/RetrievalTutorials' }
const RAG_TECH = { label: 'RAG_Techniques: fusion retrieval (repo in your folder)', local: '04_Generative_AI/repos/RAG_Techniques' }

export default lesson({
  id: 'vdb-hybrid-filtering',
  title: 'Metadata filtering and hybrid search',
  module: 'genai',
  topic: 'embeddings-vectordb',
  minutes: 7,
  pieces: [
    piece(
      'Vectors are not enough',
      [
        P('A real search system rarely needs "the nearest vectors" alone. Users also say things like "only documents from 2024", "only for the US region", "only for my team", or "only PDFs". These are **metadata filters**. And some queries depend on **exact words**: a product code like `X-4471`, a person\'s name, or an error number. Vector search can miss these, because the meaning of a code is not captured well.'),
        TABLE(
          ['Query', 'Needs'],
          ['"How do I request time off?"', 'Meaning (vector search)'],
          ['"Error E-4021"', 'Exact term (keyword search)'],
          ['"Travel policy, 2024 only, EU"', 'Meaning plus metadata filters'],
        ),
      ],
      mc(
        'q1',
        'Why can pure vector search struggle with the query "error code E-4021"?',
        ['Embeddings capture general meaning, and a precise code string is a rare token that they may not match well, while exact keyword matching handles it directly', 'Keyword search is strong where exact terms matter.'],
        [
          ['Vectors cannot store numbers', 'Vectors are numbers. The issue is how codes are represented.'],
          ['Vector search only works in English', 'Many models are multilingual. The issue here is exact identifiers.'],
          ['Vector search is always slower than keyword search', 'Speed is not the reason.'],
        ],
      ),
      { goDeeper: [AZURE_SEARCH, RETRIEVAL] },
    ),
    piece(
      'Metadata filtering: pre or post?',
      [
        P('Each stored chunk carries **metadata** (source, date, language, department, access level). A filter restricts which chunks are eligible. The order matters:'),
        TABLE(
          ['Strategy', 'How', 'Risk'],
          ['Post-filtering', 'Take the top-k by similarity first, then remove those that fail the filter', 'May leave fewer than k results, or none'],
          ['Pre-filtering (filtered search)', 'Apply the filter during the search, so the top-k all pass', 'Needs index support for it, and is slower on very selective filters'],
        ),
        P('Good vector databases support filtered search directly. Prefer it whenever the filter matters, particularly for **access control**.'),
      ],
      predict(
        'q2',
        'The top 5 vector results are below, with the year of each document. You post-filter to year 2024. How many results remain? What does this print?',
        'top5 = [("a", 2021), ("b", 2024), ("c", 2020), ("d", 2022), ("e", 2024)]\nresult = [doc for doc, year in top5 if year == 2024]\nprint(len(result))',
        ['2', 'Only two of the five documents are from 2024, so a user who asked for 5 results gets 2. Filtering during the search would have returned 5.'],
        [
          ['5', 'Post-filtering removes the documents that do not match.'],
          ['0', 'Two documents (b and e) are from 2024.'],
          ['3', 'Three documents fail the filter, but two pass.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Keyword search: BM25',
      [
        P('The classic keyword method is **BM25**. It scores a document higher when it contains the query words, **especially rare ones**, and does not reward repeating a word endlessly. It is fast, needs no model, and is excellent at exact terms and names. Its weakness is the opposite of vector search: it does not understand that "car" and "automobile" mean the same thing.'),
        TABLE(
          ['', 'Keyword (BM25)', 'Vector'],
          ['Understands synonyms and paraphrases', 'No', 'Yes'],
          ['Exact codes, names, rare terms', 'Strong', 'Weak'],
          ['Needs an embedding model', 'No', 'Yes'],
        ),
      ],
      mc(
        'q3',
        'A user searches "automobile insurance" and the document says "car insurance policy". Which method is more likely to connect them?',
        ['Vector search, because the two phrases have similar meaning', 'Keyword search matches only shared words, and these phrases share "insurance" only.'],
        [
          ['BM25, because it understands synonyms', 'BM25 does not know synonyms.'],
          ['Neither can ever connect them', 'Embeddings capture this kind of similarity.'],
          ['Only a manual redirect can connect them', 'Embedding search does it automatically.'],
        ],
      ),
    ),
    piece(
      'Hybrid search',
      [
        P('**Hybrid search** runs **both** a vector search and a keyword search, then **merges** the two ranked lists. The result covers both meaning and exact terms, and it often beats either method alone. Many databases (Azure AI Search, Elasticsearch, Qdrant, Weaviate, and others) offer it built in.'),
        FLOW(['Query'], ['Vector search → ranked list A', 'Keyword search → ranked list B'], ['Merge (for example, with rank fusion)'], ['Final ranking']),
      ],
      mc(
        'q4',
        'Why is hybrid search often better than either vector or keyword search alone?',
        ['Vector search finds the right meaning, keyword search finds the exact terms, and merging the two covers both kinds of query', 'The strengths of each method fill the gaps of the other.'],
        [
          ['It uses fewer resources than either method', 'It runs both, so it uses more.'],
          ['It removes the need for embeddings', 'It still uses embeddings, plus keyword matching.'],
          ['It guarantees 100% recall', 'No search method guarantees that.'],
        ],
      ),
    ),
    piece(
      'Reciprocal rank fusion (RRF)',
      [
        P('The two lists have scores on **different scales** (a BM25 score and a cosine similarity cannot be added fairly). **Reciprocal rank fusion** sidesteps that by using only the **ranks**. Each document gets `1 / (k + rank)` from each list it appears in, with `k` typically 60, and the scores are added. Documents ranked high in both lists come out on top.'),
        CODE('score(d) = sum over lists of 1 / (k + rank_of_d_in_list)'),
      ],
      predict(
        'q5',
        'A document is rank 1 in the vector list and rank 3 in the keyword list. With k = 60, what does this print for its RRF score?',
        'k = 60\nprint(round(1 / (k + 1) + 1 / (k + 3), 4))',
        ['0.0323', '1 ÷ 61 = 0.0164 and 1 ÷ 63 = 0.0159, which add up to 0.0323. A document found by both lists beats one found by only one at the same rank.'],
        [
          ['0.0164', 'That counts only the vector list.'],
          ['0.0667', 'That would use k = 30. The formula adds 60 to each rank.'],
          ['0.25', 'That would be 1/1 + 1/3 scaled down incorrectly. Add k to each rank.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Access control belongs in the filter',
      [
        P('In a company, not every user may see every document. The safest design is to store an **access label** (team, role or tenant) as metadata on each chunk, and to apply a **mandatory filter** based on the logged-in user **inside the database query**, before anything reaches the language model. Do not retrieve everything and then ask the model to "ignore" restricted documents, because it may still leak them.'),
        NOTE('Security enforced by prompt instructions is weak. Security enforced by filters in the data layer is strong.'),
      ],
      mc(
        'q6',
        'A RAG assistant must never show HR documents to non-HR staff. What is the right design?',
        ['Tag each chunk with its access group, and apply a filter for the user\'s groups in the database query, so restricted chunks are never retrieved', 'What is not retrieved cannot be leaked.'],
        [
          ['Retrieve everything and tell the model not to mention HR documents', 'The model might still reveal the content.'],
          ['Hide the HR documents by giving them confusing names', 'Names are not security.'],
          ['Trust users not to ask about HR', 'That is not a control.'],
        ],
      ),
    ),
  ],
  summary: [
    'Real search needs metadata filters and exact-term matching as well as meaning-based search.',
    'Filter during the search (pre-filtering) when you can. Post-filtering can leave too few results.',
    'BM25 is strong on exact terms and names, vectors on meaning. Hybrid search merges both, often with reciprocal rank fusion: the sum of 1 / (k + rank).',
    'Enforce access control with filters in the data layer, not with prompts.',
  ],
  goDeeper: [AZURE_SEARCH, RAG_TECH, RETRIEVAL],
})
