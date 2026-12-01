import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const BEDROCK = { label: 'Amazon Bedrock documentation', url: 'https://docs.aws.amazon.com/bedrock/' }
const SAMPLES = { label: 'amazon-bedrock-samples (repo in your folder)', local: '06_Cloud_and_Enterprise/repos/amazon-bedrock-samples' }

export default lesson({
  id: 'br-knowledge-bases',
  title: 'Knowledge bases',
  module: 'cloud',
  topic: 'bedrock',
  minutes: 7,
  pieces: [
    piece(
      'Managed RAG on AWS',
      [
        P('A Bedrock **knowledge base** is the managed RAG pipeline you met in the previous topic, in AWS form. You point it at a **data source** (typically documents in object storage), choose an **embedding model** and a **vector store**, and it handles parsing, chunking, embedding and indexing. At query time you either **retrieve** chunks or ask it to **retrieve and generate** an answer with citations.'),
        FLOW(['Documents in storage'], ['Ingestion job: parse, chunk, embed'], ['Vector store'], ['Retrieve, or retrieve and generate'], ['Answer with citations']),
        TABLE(
          ['You choose', 'Examples'],
          ['The data source', 'A bucket, or other supported sources'],
          ['The embedding model', 'One of the available embedding models'],
          ['The vector store', 'A managed option, or a store you already run'],
          ['The chunking strategy', 'Fixed size, hierarchical, or semantic'],
          ['The generation model', 'For the retrieve-and-generate path'],
        ),
        NOTE('Available sources, vector stores and chunking options change. The architecture is what matters here: the same stages you built by hand, with AWS managing them.'),
      ],
      mc(
        'q1',
        'What does a knowledge base manage for you?',
        ['Parsing, chunking, embedding and indexing your documents, and retrieval (optionally with generation) at query time', 'It is the managed form of the pipeline you built by hand.'],
        [
          ['Training a model on your documents', 'It retrieves rather than trains.'],
          ['Writing your prompts', 'You still control the prompt in the generation step.'],
          ['Deciding who may see which document', 'Access filtering remains your design responsibility.'],
        ],
      ),
      { goDeeper: [BEDROCK] },
    ),
    piece(
      'Two query paths, and why the first matters',
      [
        P('The **retrieve** path returns chunks and lets you build the prompt yourself. The **retrieve and generate** path returns a finished answer with citations. The second is faster to ship; the first gives you control of the prompt, the reranking, the refusal behaviour and the citation format.'),
        TABLE(
          ['', 'Retrieve', 'Retrieve and generate'],
          ['Returns', 'Chunks with scores and metadata', 'An answer with citations'],
          ['You control', 'The prompt, the ordering, the refusal wording', 'Less'],
          ['Suits', 'Production systems with their own prompt discipline', 'Prototypes and simple assistants'],
          ['Evaluation', 'Retrieval and generation measurable separately', 'Harder to separate'],
        ),
        P('That last row is the strongest argument for the retrieve path: the RAG evaluation topic rests on measuring retrieval and generation **separately**, which is only straightforward when you can see the retrieved chunks.'),
      ],
      mc(
        'q2',
        'Why might a production team prefer the retrieve path over retrieve-and-generate?',
        ['They keep control of the prompt, ordering, refusal behaviour and citations, and can measure retrieval and generation separately', 'Control and measurability both improve.'],
        [
          ['It is cheaper because retrieval is free', 'Retrieval has a cost, and the generation call is the same either way.'],
          ['It produces better embeddings', 'Embeddings are unchanged.'],
          ['It removes the need for a generation model', 'You still generate the answer: you just do it yourself.'],
        ],
      ),
    ),
    piece(
      'Chunking choices, with familiar consequences',
      [
        P('A knowledge base lets you choose a chunking strategy, and the trade-offs are exactly those from the RAG lessons. This is where understanding the earlier module pays: the options are not mysterious settings but the techniques you already know.'),
        TABLE(
          ['Strategy', 'What it does', 'Suits'],
          ['Fixed size with overlap', 'Cuts every n tokens, with an overlap', 'Uniform prose, a safe default'],
          ['Hierarchical (parent-child)', 'Retrieves small chunks, returns larger parents', 'Mixed pinpoint and passage questions'],
          ['Semantic', 'Splits where the meaning shifts', 'Dense factual documents'],
          ['No chunking', 'One chunk per file', 'Short documents that are already atomic'],
        ),
        NOTE('Changing the chunking strategy means **re-ingesting** everything, so test it on a sample of your real documents with a real evaluation set before committing to a large corpus.'),
      ],
      mc(
        'q3',
        'Half your questions are pinpoint lookups and half need a whole passage. Which chunking strategy fits?',
        ['Hierarchical, which retrieves small chunks for precision and returns the larger parent for context', 'It serves both question types without compromising either.'],
        [
          ['Fixed size with a very large chunk', 'Pinpoint questions would match vaguely.'],
          ['Fixed size with a very small chunk', 'Passage questions would lack context.'],
          ['No chunking at all', 'Whole documents retrieve imprecisely and waste context.'],
        ],
      ),
    ),
    piece(
      'Filtering, and who may see what',
      [
        P('A knowledge base can attach **metadata** to each document and let you **filter** at query time. This is the mechanism for the enterprise requirement from the previous topic: store the permitted groups (or a tenant id) as metadata, and filter by the signed-in user at retrieval time, so restricted content is never retrieved.'),
        CODE('response = client.retrieve(\n    knowledgeBaseId=KB_ID,\n    retrievalQuery={"text": question},\n    retrievalConfiguration={"vectorSearchConfiguration": {\n        "numberOfResults": 8,\n        "filter": {"in": {"key": "group", "value": user.groups}},\n    }},\n)'),
        P('The same mechanism serves **multi-tenancy**: one knowledge base with a tenant filter is simpler to operate than one per tenant, and it puts the entire burden of correctness on that filter being applied **every time**. Decide deliberately, and test it.'),
      ],
      mc(
        'q4',
        'You serve many customers from one knowledge base, filtered by tenant id. What is the main risk?',
        ['A query path that forgets the filter returns another tenant\'s content, so the filter must be enforced centrally and tested', 'Shared storage makes the filter a single point of failure.'],
        [
          ['Tenants cannot be stored as metadata', 'They can, which is how this works.'],
          ['Filtering makes retrieval less accurate', 'A correct filter narrows the candidates appropriately.'],
          ['One knowledge base cannot hold several tenants', 'It can, which is why the filter matters so much.'],
        ],
      ),
    ),
    piece(
      'Ingestion, freshness and cost',
      [
        P('Documents reach the index through an **ingestion job**, which you run on a schedule or trigger when data changes. Two operational facts follow, the same as in the previous topic: there is a **freshness lag**, and **deletions must propagate** or the assistant will keep quoting documents that no longer exist. Ingestion also has a **cost**: embedding every chunk is a real charge, and re-ingesting a large corpus is a budget event.'),
      ],
      predict(
        'q5',
        'A corpus has 2,000,000 tokens to embed, at $0.02 per million tokens. What does this print for the cost of one full ingestion, and of re-ingesting 30 times while tuning chunking?',
        'tokens, price = 2_000_000, 0.02\none = tokens / 1_000_000 * price\nprint(round(one, 4), round(one * 30, 3))',
        ['0.04 1.2', 'Four cents for this corpus, and $1.20 for thirty experiments: negligible here. Scale the same calculation to two billion tokens and each experiment costs $40, which is why you tune chunking on a sample.'],
        [
          ['0.02 0.6', 'Two million tokens is two units of a million, at $0.02 each.'],
          ['40.0 1200.0', 'That would be a corpus of two billion tokens.'],
          ['2.0 60.0', 'Divide the tokens by a million before multiplying by the price.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'When to keep it, and when to build your own',
      [
        P('The decision mirrors the managed-RAG decision from the previous topic. A knowledge base is an excellent default and a limited ceiling. Keep it while it meets your evaluation targets; replace or supplement it when you need control it does not expose.'),
        TABLE(
          ['Sign', 'What you need'],
          ['Follow-up questions retrieve badly', 'Query rewriting from the conversation'],
          ['Specialised parsing needed (scans, tables)', 'Your own ingestion pipeline'],
          ['Custom reranking or fusion', 'Control of the retrieval stage'],
          ['Multi-step or agentic retrieval', 'Decisions between retrieval rounds'],
          ['Stage-by-stage evaluation', 'Visibility of intermediate results'],
        ),
        NOTE('As before, a middle path exists: use the knowledge base only for **retrieval**, and own the query handling, reranking and prompt yourself.'),
      ],
      mc(
        'q6',
        'Your knowledge base retrieves well for direct questions but poorly for follow-ups like "and in the EU?". What is the fix?',
        ['Rewrite the query into a standalone question before retrieving, which means owning the query step yourself', 'The managed path embeds the question as given.'],
        [
          ['Re-ingest with smaller chunks', 'Chunking is not what makes a pronoun resolvable.'],
          ['Switch to a larger generation model', 'The problem is retrieval, before generation.'],
          ['Ask users to repeat the full question each time', 'That pushes the problem onto users.'],
        ],
      ),
      { goDeeper: [SAMPLES] },
    ),
  ],
  summary: [
    'A knowledge base is managed RAG: you choose the data source, embedding model, vector store and chunking strategy, and it parses, chunks, embeds and indexes.',
    'The retrieve path returns chunks for your own prompt and separate evaluation; retrieve-and-generate returns a cited answer with less control.',
    'Chunking options are the techniques from the RAG module, and changing them means re-ingesting, so tune on a sample.',
    'Use metadata filters for permissions and multi-tenancy, plan for ingestion lag, deletion propagation and embedding cost, and own the query step when follow-ups or custom retrieval matter.',
  ],
  goDeeper: [BEDROCK, SAMPLES],
})
