import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const CHOOSE = { label: 'RAG_Techniques: choose chunk size (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/choose_chunk_size.ipynb' }
const CHROMA = { label: 'Chroma research: evaluating chunking', url: 'https://www.trychroma.com/research/evaluating-chunking' }
const RAGAS_DOCS = { label: 'RAGAS documentation', url: 'https://docs.ragas.io/en/stable/' }

export default lesson({
  id: 'reval-chunk-size',
  title: 'Choosing chunk size',
  module: 'genai',
  topic: 'rag-eval',
  minutes: 7,
  pieces: [
    piece(
      'There is no universal best size',
      [
        P('People ask "what chunk size should I use?" and hope for a number. The honest answer is that it depends on your **documents**, your **questions** and your **embedding model**, and the only way to know is to **measure two or three options**. What you can learn in advance is the shape of the trade-off, so you test the right candidates instead of guessing blindly.'),
        TABLE(
          ['Small chunks (about 100-250 tokens)', 'Large chunks (about 800-1500 tokens)'],
          ['Precise matching, the vector describes one idea', 'Vague matching, the vector averages several ideas'],
          ['Little context, so the model may not understand the snippet', 'Plenty of context for the model to reason over'],
          ['More chunks: more storage, more candidates to rank', 'Fewer chunks: cheaper index'],
          ['More chunks fit in the prompt', 'Each chunk eats the context budget'],
        ),
      ],
      mc(
        'q1',
        'Why does a large chunk often match questions less precisely than a small one?',
        ['Its single vector has to represent several different ideas at once, so it sits in an average position that is close to nothing in particular', 'One vector per chunk means mixed content gives a blurred vector.'],
        [
          ['Large chunks are stored in a different database', 'They are stored the same way.'],
          ['Embedding models cannot read long text', 'Within the input limit they can. The issue is one vector for mixed content.'],
          ['Large chunks have no metadata', 'Metadata is independent of size.'],
        ],
      ),
      { goDeeper: [CHOOSE, CHROMA] },
    ),
    piece(
      'What your documents are telling you',
      [
        P('Before testing, look at the **natural unit of meaning** in your corpus, since that is usually the right target size. A FAQ\'s unit is a question and its answer, maybe 80 tokens. A legal contract\'s unit is a clause. A textbook\'s is a subsection. Matching the chunk to that natural unit beats any round number.'),
        TABLE(
          ['Corpus', 'Natural unit', 'Implied size'],
          ['FAQ pages', 'One question and answer', 'Small'],
          ['Policy or legal documents', 'One clause or sub-clause', 'Small to medium'],
          ['Technical manuals', 'One procedure or subsection', 'Medium'],
          ['Narrative reports, transcripts', 'A few paragraphs of flowing argument', 'Medium to large'],
        ),
      ],
      mc(
        'q2',
        'Your corpus is a FAQ where each entry is a question and a short answer. What is the sensible chunking choice?',
        ['One chunk per FAQ entry, so each chunk is exactly one self-contained question and answer', 'The document\'s own structure is the natural unit here.'],
        [
          ['A fixed 1,000-token window, ignoring the entries', 'That would merge unrelated questions into one vector.'],
          ['One chunk per sentence', 'The answer would be separated from its question.'],
          ['One chunk for the whole FAQ', 'Every query would retrieve everything, which is no retrieval at all.'],
        ],
      ),
    ),
    piece(
      'How your questions change the answer',
      [
        P('The second input is the **kind of question** you get. A **pinpoint factual** question ("what is the per diem in Spain?") is served by small chunks: the answer is one line. A question that needs **reasoning across a passage** ("why did we change the policy?") needs enough surrounding text to follow an argument. If you get both kinds, you do not have to choose: use small chunks with **parent retrieval**, or index at two sizes and merge the results.'),
        FLOW(['Mostly pinpoint facts', 'small chunks'], ['Mostly reasoning over passages', 'larger chunks'], ['Both', 'small chunks + parent retrieval']),
      ],
      mc(
        'q3',
        'Half your questions are pinpoint lookups and half need a whole passage. What is the best design?',
        ['Index small chunks for precise matching, but return their larger parent section to the model', 'Parent retrieval serves both kinds without compromising either.'],
        [
          ['Pick a middle size and accept that both kinds work badly', 'A compromise size is often worse than parent retrieval for both.'],
          ['Only support the pinpoint questions', 'That ignores half of your users.'],
          ['Use a larger language model and keep huge chunks', 'A larger model does not fix imprecise retrieval.'],
        ],
      ),
    ),
    piece(
      'Running the experiment',
      [
        P('The test itself is straightforward, and it is the part people skip. Build an index for **each candidate size**, run the **same evaluation questions** through each, and record retrieval and answer metrics plus cost. Change **only** the chunk size between runs, or you will not know what caused the difference.'),
        CODE('for size in [200, 400, 800]:\n    index = build_index(docs, chunk_size=size, overlap=int(size * 0.1))\n    scores[size] = evaluate(index, questions)   # recall@5, faithfulness, tokens, latency'),
        NOTE('Keep the overlap a constant **proportion** of the size (10 to 20% is typical), so the comparison is fair.'),
      ],
      predict(
        'q4',
        'Three chunk sizes were tested. What does this print for the size with the best recall@5?',
        'scores = {200: 0.78, 400: 0.91, 800: 0.84}\nprint(max(scores, key=scores.get))',
        ['400', 'The middle size wins on this corpus. Neither extreme was best, which is the usual shape of the result.'],
        [
          ['200', 'That scored 0.78, the lowest of the three.'],
          ['800', 'That scored 0.84, below the 400-token index.'],
          ['0.91', 'The code returns the size, not the score.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Count the cost, not just the score',
      [
        P('Chunk size changes more than quality. Smaller chunks mean **more vectors** (more memory and more candidates to rank), and the number of chunks you send multiplied by their size sets the **tokens per query**, which is the running bill. A size that wins by one point of recall but doubles the token cost may be the wrong choice.'),
      ],
      predict(
        'q5',
        'A corpus holds 2,000,000 tokens. What does this print for the number of chunks at 200 and at 800 tokens (ignoring overlap)?',
        'total = 2_000_000\nprint(total // 200, total // 800)',
        ['10000 2500', 'Ten thousand chunks at 200 tokens, against 2,500 at 800. Four times the vectors to store, index and rank.'],
        [
          ['2500 10000', 'The values are swapped: smaller chunks give more of them.'],
          ['10000 10000', 'The chunk count depends on the size.'],
          ['200 800', 'Those are the sizes, not the counts.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'What to do with the result',
      [
        P('Write the decision down, with its evidence: the sizes tested, the metrics, and why you chose what you chose. Then **retest when anything changes**: a new embedding model (with a different input limit), a new document type in the corpus, or a shift in the kinds of questions users ask. Chunk size is not a permanent setting, it is a tuned parameter with a recorded reason.'),
        TABLE(
          ['When to retest', 'Why'],
          ['New embedding model', 'Different input limit and different behaviour on long text'],
          ['New document type added', 'Its natural unit may differ from the rest'],
          ['Question mix changes', 'Pinpoint and passage questions prefer different sizes'],
          ['Cost pressure', 'A smaller context may be worth a point of recall'],
        ),
      ],
      mc(
        'q6',
        'You switch to a new embedding model with a 512-token input limit, and your chunks are 800 tokens. What must you do?',
        ['Re-chunk to fit within 512 tokens and re-test, because otherwise the end of every chunk is silently cut off before embedding', 'Content beyond the limit is never embedded, so it cannot be retrieved.'],
        [
          ['Nothing: the model will summarise the extra text', 'It truncates rather than summarising.'],
          ['Increase the chunk size to 1,600 for balance', 'That makes the truncation worse.'],
          ['Keep the chunks and lower the temperature', 'Temperature has nothing to do with embedding input limits.'],
        ],
      ),
    ),
  ],
  summary: [
    'There is no universal chunk size. Small chunks match precisely but lack context, and large ones give context but match vaguely.',
    'Start from the natural unit of meaning in your documents, and from the kind of questions you get.',
    'Test two or three sizes with the same questions, changing only the size, with overlap as a constant proportion.',
    'Weigh quality against the number of vectors and the tokens per query, and retest when the embedding model, documents or question mix change.',
  ],
  goDeeper: [CHOOSE, CHROMA, RAGAS_DOCS],
})
