import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const SEARCH = { label: 'Azure AI Search documentation', url: 'https://learn.microsoft.com/en-us/azure/search/' }
const DEMO = { label: 'azure-search-openai-demo (repo in your folder)', local: '06_Cloud_and_Enterprise/repos/azure-search-openai-demo' }
const FOUNDRY = { label: 'Microsoft Foundry documentation', url: 'https://learn.microsoft.com/en-us/azure/foundry/' }

export default lesson({
  id: 'ao-your-data',
  title: 'Answering from your data with Azure AI Search',
  module: 'cloud',
  topic: 'azure-openai',
  minutes: 8,
  pieces: [
    piece(
      'Managed RAG, and what it hides',
      [
        P('You built RAG by hand in the generative AI module: chunk, embed, index, retrieve, rerank, prompt. Cloud platforms offer a **managed** version of the same pipeline, where you point the model at a search index and the platform does the retrieval and prompt assembly for you. On Azure this is the "on your data" pattern, with **Azure AI Search** as the index.'),
        FLOW(['Your documents in storage'], ['Indexer: crack, chunk, embed'], ['Azure AI Search index'], ['Model call with a data source'], ['Grounded answer with citations']),
        TABLE(
          ['Managed', 'Hand-built'],
          ['Fast to a working prototype', 'Slower to start'],
          ['Chunking and prompting are chosen for you', 'You control every stage'],
          ['Citations provided', 'You build citation handling'],
          ['Harder to tune deeply', 'Tunable at every step'],
        ),
        NOTE('The managed path is an excellent way to get a credible prototype in days. The decision to keep it or replace it with your own pipeline should be made on **evaluation results**, not on preference.'),
      ],
      mc(
        'q1',
        'What is the main trade-off of a managed RAG feature?',
        ['Speed to a working system, in exchange for less control over chunking, retrieval and the prompt', 'Convenience costs tunability.'],
        [
          ['It is always more accurate than a custom pipeline', 'It is a sensible default, not automatically better.'],
          ['It removes the need for an index', 'It uses a search index.'],
          ['It eliminates hallucination', 'Grounding reduces it; nothing eliminates it.'],
        ],
      ),
      { goDeeper: [FOUNDRY] },
    ),
    piece(
      'What the search service brings',
      [
        P('Azure AI Search is not only a vector store. Its value in this pattern is that it combines the retrieval techniques you studied into one managed service.'),
        TABLE(
          ['Capability', 'Which lesson it corresponds to'],
          ['Vector search', 'Embeddings and nearest-neighbour search'],
          ['Keyword search (BM25)', 'Exact terms and identifiers'],
          ['Hybrid search with rank fusion', 'Fusion and hybrid retrieval'],
          ['Semantic reranking', 'Cross-encoder reranking'],
          ['Filters and facets', 'Metadata filtering'],
          ['Indexers and skillsets', 'Parsing, chunking and enrichment'],
        ),
        P('So the architectural decision is less "vector database or not" and more **which parts you want to own**. The retrieval concepts are identical either way, which is why the earlier module is what makes this one usable.'),
      ],
      mc(
        'q2',
        'Users search by product code as often as by description. Which capability matters most?',
        ['Hybrid search, combining keyword matching for the codes with vector search for the descriptions', 'Codes are exact terms, and descriptions are semantic.'],
        [
          ['Vector search alone, with more dimensions', 'Embeddings handle rare identifiers poorly.'],
          ['Keyword search alone', 'It would miss paraphrased descriptions.'],
          ['Semantic reranking alone', 'It reorders candidates, and cannot find what was never retrieved.'],
        ],
      ),
      { goDeeper: [SEARCH] },
    ),
    piece(
      'Security trimming: the part people get wrong',
      [
        P('The most important design question in enterprise RAG is **who may see which document**. The answer must be enforced at **retrieval time**, by filtering the index on the user\'s identity or groups, so restricted content is never retrieved and therefore never reaches the prompt.'),
        CODE('# store the permitted groups on every chunk at indexing time\n{"id": "hr-handbook#12", "content": "...", "groups": ["hr", "leadership"]}\n\n# filter by the signed-in user\'s groups at query time\nfilter = " or ".join(f"groups/any(g: g eq \'{g}\')" for g in user.groups)'),
        NOTE('Never retrieve everything and ask the model to withhold what the user may not see. The model is not an access-control system, and content in the prompt can be extracted.'),
      ],
      mc(
        'q3',
        'How should a RAG system ensure a user never sees a document they lack permission for?',
        ['Store permitted groups on each chunk and filter the search by the signed-in user\'s groups, so restricted chunks are never retrieved', 'What is never retrieved cannot be leaked.'],
        [
          ['Retrieve everything and instruct the model to hide restricted content', 'Content in the prompt can be revealed, and the model is not an access control.'],
          ['Rely on the document titles being unclear', 'Obscurity is not a control.'],
          ['Check permissions after the answer is generated', 'The restricted content has already reached the model and possibly the answer.'],
        ],
      ),
    ),
    piece(
      'Keeping the index fresh',
      [
        P('A managed indexer can run on a **schedule**, picking up new and changed documents. Two operational realities follow. First, there is a **lag** between a document changing and the index reflecting it, and users will notice it. Second, **deletions** must propagate: if a document is removed from storage but its chunks remain in the index, the assistant will keep quoting a document that no longer exists.'),
        TABLE(
          ['Concern', 'What to do'],
          ['Freshness lag', 'Choose a schedule that matches expectations, and show the "as of" time'],
          ['Deletions', 'Make sure deletion propagates to the index, and test it'],
          ['Failed indexer runs', 'Alert on them: a silent failure means stale answers'],
          ['Newest document age', 'Monitor it, to catch an indexer that quietly stopped'],
        ),
      ],
      predict(
        'q4',
        'An indexer runs every 4 hours. What does this print for the maximum and average staleness of a document in hours, assuming changes arrive uniformly?',
        'interval = 4\nprint(interval, interval / 2)',
        ['4 2.0', 'Up to four hours stale, two on average. If a user updates a policy and asks about it ten minutes later, they will get the old answer, so the schedule must match what people expect.'],
        [
          ['4 4', 'The average wait for a uniformly arriving change is half the interval.'],
          ['2 4', 'The values are reversed.'],
          ['0 0', 'A scheduled indexer always has some lag.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'When to leave the managed path',
      [
        P('Managed RAG is a good default and a poor ceiling. The signs that you have outgrown it are specific, and each one maps to a technique you cannot fully control from inside the managed feature.'),
        TABLE(
          ['Sign', 'What you need that is hard to do inside the managed path'],
          ['Chunking is wrong for your documents', 'Structure-aware or parent-child chunking'],
          ['Follow-up questions retrieve badly', 'Query rewriting from conversation context'],
          ['You need multi-step or agentic retrieval', 'Decisions between retrieval rounds'],
          ['You need full control of the prompt', 'Exact wording, citation format, refusal behaviour'],
          ['You must evaluate each stage separately', 'Access to the intermediate retrieval results'],
          ['Tables, images or scans dominate', 'Custom parsing before indexing'],
        ),
        P('A pragmatic middle path exists and is often the best of both: **keep Azure AI Search as the retrieval service** and call it yourself from your own code, so you control chunking, the query, the reranking parameters and the prompt, while the search service continues to do the heavy lifting.'),
      ],
      mc(
        'q5',
        'You need query rewriting, parent-child chunking and your own citation format, but want to keep a managed search service. What is the sensible architecture?',
        ['Call Azure AI Search directly from your own code, controlling chunking, the query and the prompt yourself', 'You keep the managed index and regain control of the pipeline.'],
        [
          ['Stay entirely inside the managed feature and accept the limits', 'The requirements listed are precisely what it does not expose.'],
          ['Replace the search service with your own vector store immediately', 'Possible, and it discards a capable managed service for no stated reason.'],
          ['Abandon RAG and fine-tune instead', 'The knowledge changes and must be cited, so it belongs in retrieval.'],
        ],
      ),
      { goDeeper: [DEMO] },
    ),
    piece(
      'Evaluate it like any RAG system',
      [
        P('Whichever path you take, the evaluation discipline from the RAG evaluation topic applies unchanged. A managed pipeline does not exempt you from measuring, and in fact makes it more important, because the parts you cannot see still fail in the ways you studied.'),
        FLOW(['An evaluation set of real questions'], ['Retrieval metrics: recall@k'], ['Faithfulness and answer relevance'], ['Unanswerable and permission cases'], ['Compare managed against custom']),
        TABLE(
          ['Measure', 'Catches'],
          ['Recall@k on labelled questions', 'Chunking and retrieval problems'],
          ['Faithfulness', 'Answers the sources do not support'],
          ['Answer relevance', 'Grounded but off-topic answers'],
          ['Unanswerable questions', 'Invention instead of honest refusal'],
          ['Permission cases', 'Content reaching a user who should not see it'],
        ),
        NOTE('Include **permission test cases** in the evaluation set: a question from user A whose answer lives in a document only user B may see. The correct result is an honest "not found".'),
      ],
      mc(
        'q6',
        'Why include permission cases in a RAG evaluation set?',
        ['To prove that filtering works: a question whose answer is in a restricted document must return an honest "not found" for an unauthorised user', 'Access control deserves a test, not an assumption.'],
        [
          ['To measure latency under load', 'That is a separate performance test.'],
          ['To increase the number of test questions', 'Size is not the point.'],
          ['Because the platform requires it', 'It is your own quality discipline.'],
        ],
      ),
    ),
  ],
  summary: [
    'Managed RAG points a model at a search index and handles retrieval and prompt assembly, which is fast to a prototype and less tunable than your own pipeline.',
    'Azure AI Search combines vector, keyword, hybrid, reranking, filtering and indexing, so the question is which stages you want to own.',
    'Enforce permissions by storing groups on each chunk and filtering at query time, never by asking the model to withhold content.',
    'Plan for indexer lag and deletion propagation, leave the managed path when you need query rewriting, custom chunking or full prompt control, and evaluate either path with recall, faithfulness, unanswerable and permission cases.',
  ],
  goDeeper: [SEARCH, DEMO, FOUNDRY],
})
