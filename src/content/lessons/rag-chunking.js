import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const CHOOSE = { label: 'RAG_Techniques: choose chunk size (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/choose_chunk_size.ipynb' }
const SEMANTIC = { label: 'RAG_Techniques: semantic chunking (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/semantic_chunking.ipynb' }
const PROPOSITION = { label: 'RAG_Techniques: proposition chunking (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/proposition_chunking.ipynb' }
const CHROMA = { label: 'Chroma research: evaluating chunking', url: 'https://www.trychroma.com/research/evaluating-chunking' }

export default lesson({
  id: 'rag-chunking',
  title: 'Chunking strategies',
  module: 'genai',
  topic: 'rag-architecture',
  minutes: 7,
  pieces: [
    piece(
      'Why we split documents',
      [
        P('You cannot embed a whole 200-page manual as one vector (the model has an input limit, and one vector cannot hold everything), and you do not want to paste the whole manual into the prompt. So documents are split into **chunks**, each embedded and searched on its own. The chunk is the **unit of retrieval**, so chunking decisions directly decide what the model can find and read.'),
        TABLE(
          ['Chunks that are too small', 'Chunks that are too large'],
          ['Lose context: a sentence without its subject', 'Mix several topics, so the vector is a blurry average'],
          ['Many tiny pieces to rank and pay for', 'Waste prompt space on irrelevant text'],
        ),
      ],
      mc(
        'q1',
        'Why is the chunk the "unit of retrieval" in RAG?',
        ['Each chunk is embedded, searched and returned as a whole, so the model only ever sees the chunks that retrieval selects', 'Anything that is cut apart or merged badly at the chunking stage stays that way for the whole pipeline.'],
        [
          ['Because the database cannot store anything bigger than a sentence', 'Databases can store large texts. Chunking is a quality decision.'],
          ['Because chunks make the embedding model larger', 'The model\'s size is unchanged.'],
          ['Because chunks are only used for display', 'They are the thing that is searched.'],
        ],
      ),
      { goDeeper: [CHOOSE, CHROMA] },
    ),
    piece(
      'Fixed-size chunks with overlap',
      [
        P('The simplest method: cut every `size` tokens (or characters), and let consecutive chunks **overlap** by some amount so that an idea cut at a boundary appears whole in at least one chunk. The step between chunk starts is `size − overlap`. (The earlier lesson on chunk overlap, in the RAG evaluation topic, shows what overlap fixes and what it costs.)'),
        CODE('step = size - overlap\nstarts = range(0, len(tokens), step)\nchunks = [tokens[s : s + size] for s in starts]'),
      ],
      predict(
        'q2',
        'A document has 1,000 tokens, with a chunk size of 200 and an overlap of 50. How many chunks does this create (counting the shorter last one)? What does this print?',
        'n, size, overlap = 1000, 200, 50\nstep = size - overlap\nprint(len(range(0, n, step)))',
        ['7', 'The step is 150, so the chunks start at 0, 150, 300, 450, 600, 750 and 900, which makes seven, the last one being shorter.'],
        [
          ['5', 'That would be 1,000 ÷ 200 with no overlap. Overlap makes the step smaller, so there are more chunks.'],
          ['6', 'The seventh chunk starts at 900 and covers the last 100 tokens.'],
          ['20', 'That would be a step of 50, which is the overlap rather than the step.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Respect the structure of the text',
      [
        P('Cutting every 200 tokens ignores the text and can split a sentence, a table or a code block in half. **Recursive splitting** is the usual improvement: try to split on the **biggest natural boundary** (a heading or blank line), and only if a piece is still too long, fall back to a smaller boundary (a new line, then a sentence, then a word). Structure-aware splitters also exist for **Markdown, HTML and code**, and keep each heading with its section.'),
        FLOW(['Split on headings'], ['Too long? split on paragraphs'], ['Still too long? split on sentences'], ['Last resort: split on words']),
      ],
      fixbug(
        'q3',
        'The splitter cuts every 80 characters, and answers keep getting sentences that stop mid-word. Find the line, then pick the fix.',
        [
          [0, 'text = load_document("policy.md")'],
          [0, 'chunks = [text[i:i + 80] for i in range(0, len(text), 80)]'],
          [0, 'index(chunks)'],
        ],
        2,
        'chunks = recursive_split(text, separators=["\\n## ", "\\n\\n", ". ", " "], chunk_size=500)',
        [
          ['chunks = [text[i:i + 8] for i in range(0, len(text), 8)]', 'Smaller pieces cut even more words in half.'],
          ['chunks = text.upper().split()', 'That splits into single words, which loses all context.'],
          ['index(text)', 'Embedding the whole document as one chunk loses the benefit of retrieval.'],
        ],
        {
          lineWhy: { 1: 'Loading the document is fine.', 3: 'Indexing the chunks is fine. The chunks themselves are the problem.' },
          correct: 'A recursive splitter tries natural boundaries first (headings, paragraphs, sentences), so chunks keep complete thoughts, and only falls back to smaller separators when needed.',
        },
      ),
    ),
    piece(
      'Semantic and proposition chunking',
      [
        P('Two more advanced ideas. **Semantic chunking** embeds each sentence, and starts a **new chunk where the meaning shifts**, which is detected as a drop in similarity between neighbouring sentences. **Proposition chunking** uses a language model to rewrite the text as **small, self-contained factual statements**, where each pronoun is replaced by the name it refers to ("It was founded in 1998" becomes "Acme was founded in 1998"). Both cost more at indexing time, and work well for dense, factual text.'),
        TABLE(
          ['Method', 'Idea', 'Cost'],
          ['Fixed size', 'Cut every n tokens', 'Cheapest'],
          ['Recursive / structural', 'Cut on headings and paragraphs first', 'Cheap'],
          ['Semantic', 'Cut where the meaning changes', 'Embedding every sentence'],
          ['Proposition', 'Rewrite into standalone facts', 'A model call per passage'],
        ),
      ],
      mc(
        'q4',
        'A chunk reads "It was founded in 1998 and now employs 4,000 people." Why is it hard to retrieve for the question "When was Acme founded?"',
        ['"It" is not resolved, so the chunk does not say which company it describes, and proposition chunking would fix this by rewriting it with the name', 'A self-contained statement is much easier to match.'],
        [
          ['The chunk is too long', 'It is one short sentence.'],
          ['Numbers cannot be embedded', 'Numbers can be embedded. The problem is the missing subject.'],
          ['The question is too short', 'Short questions are normal.'],
        ],
      ),
      { goDeeper: [SEMANTIC, PROPOSITION] },
    ),
    piece(
      'Small to retrieve, large to read',
      [
        P('There is a tension: **small chunks** match questions precisely, but give the model too little context, while **large chunks** give context but match vaguely. **Parent-child (hierarchical) chunking** resolves it. Index small **child** chunks (a sentence or two) for retrieval, but when one matches, hand the model its larger **parent** (the whole section or surrounding paragraphs).'),
        FLOW(['Search matches a small child chunk'], ['Look up its parent section'], ['Give the parent to the model']),
      ],
      mc(
        'q5',
        'What is the main benefit of retrieving by small child chunks but returning the larger parent?',
        ['Precise matching from the small chunk, and enough surrounding context for the model to answer well', 'You get the strengths of both sizes.'],
        [
          ['It halves the storage required', 'It stores both levels, so it needs more.'],
          ['It removes the need for embeddings', 'The child chunks are still embedded.'],
          ['It always returns the whole document', 'It returns the parent section, not necessarily everything.'],
        ],
      ),
    ),
    piece(
      'Add context, and choose by testing',
      [
        P('A chunk lifted out of its document loses context. **Contextual chunk headers** prepend the document title and section heading to each chunk before embedding ("Acme Travel Policy > Meals > Per diem: ..."). Some pipelines also add a short model-written summary of where the chunk fits in the document. Whatever you choose, **measure it**: build an evaluation set, compare chunk sizes and strategies on retrieval metrics, and pick the best for **your** documents. There is no universal best size.'),
        NOTE('Tables, code and lists need special handling: keep a table with its header row, and a code block in one piece.'),
      ],
      mc(
        'q6',
        'A table of prices is split so that the header row ends up in one chunk and the data rows in another. What is the likely problem?',
        ['The data rows lose their column names, so they are hard to match and to interpret', 'Keep a table with its header, or repeat the header in each piece.'],
        [
          ['Nothing: tables do not need headers', 'Without headers, numbers have no meaning.'],
          ['The embedding model will rebuild the table automatically', 'It only sees the chunk it is given.'],
          ['Prices cannot be stored in a vector database', 'They can be stored. The issue is the lost structure.'],
        ],
      ),
    ),
  ],
  summary: [
    'The chunk is the unit of retrieval: too small loses context, too large blurs the meaning.',
    'Fixed-size chunks with overlap are the baseline. The step is size − overlap. Recursive and structure-aware splitting keep headings, paragraphs, tables and code together.',
    'Semantic chunking splits where the meaning shifts, and proposition chunking rewrites text as standalone facts.',
    'Parent-child chunking retrieves small and returns large. Contextual headers add context. Choose by measuring retrieval on your own data.',
  ],
  goDeeper: [CHOOSE, SEMANTIC, PROPOSITION, CHROMA],
})
