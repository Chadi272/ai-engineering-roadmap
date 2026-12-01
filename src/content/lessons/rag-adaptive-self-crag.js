import { CODE, FLOW, NOTE, P, TABLE, arrange, lesson, mc, piece, predict } from '../kit.js'

const ADAPTIVE = { label: 'RAG_Techniques: adaptive retrieval (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/adaptive_retrieval.ipynb' }
const SELF_RAG = { label: 'RAG_Techniques: Self-RAG (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/self_rag.ipynb' }
const CRAG = { label: 'RAG_Techniques: corrective RAG, CRAG (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/crag.ipynb' }
const RELIABLE = { label: 'RAG_Techniques: reliable RAG (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/reliable_rag.ipynb' }

export default lesson({
  id: 'rag-adaptive-self-crag',
  title: 'Adaptive, Self-RAG and corrective RAG',
  module: 'genai',
  topic: 'rag-architecture',
  minutes: 8,
  pieces: [
    piece(
      'A fixed pipeline treats every question the same',
      [
        P('Everything so far runs the **same steps for every question**: retrieve k chunks, rerank, answer. That is wasteful for "hello", inadequate for "compare our 2023 and 2024 policies across all regions", and silent when retrieval returns nothing useful. The next family of techniques adds **decisions** to the pipeline: should I retrieve at all, did I retrieve well enough, and is my answer actually supported?'),
        TABLE(
          ['Technique', 'The decision it adds'],
          ['Adaptive RAG', 'What kind of question is this, and which retrieval strategy suits it?'],
          ['Self-RAG', 'Do I need to retrieve, and is what I retrieved relevant and supporting?'],
          ['Corrective RAG (CRAG)', 'Were the retrieved documents good? If not, correct course.'],
        ),
      ],
      mc(
        'q1',
        'What do adaptive, self and corrective RAG have in common?',
        ['They add decision points to the pipeline instead of running identical steps for every question', 'Each one judges something and changes what happens next.'],
        [
          ['They all replace the embedding model', 'The retrieval machinery stays. The control flow changes.'],
          ['They all remove the language model', 'The model does the judging as well as the answering.'],
          ['They are all cheaper than simple RAG', 'They usually cost more, in exchange for reliability.'],
        ],
      ),
      { goDeeper: [ADAPTIVE] },
    ),
    piece(
      'Adaptive RAG: classify, then choose a strategy',
      [
        P('**Adaptive RAG** first classifies the query, then routes it. A typical taxonomy: **factual** ("what is the per diem in Spain?") wants precise retrieval, **analytical** ("how has our refund rate changed?") wants broad coverage from several documents, **opinion** ("which plan is better for a small team?") wants diverse viewpoints, and **contextual** ("does that apply to me?") needs the conversation and user data first.'),
        FLOW(['Query'], ['Classify the type'], ['Pick the retrieval strategy'], ['Retrieve accordingly'], ['Answer']),
        P('The cheapest and most valuable version of this is simply: **decide whether to retrieve at all**. Greetings, small talk, and questions about the conversation itself need no search, and skipping it saves latency and avoids pasting irrelevant chunks.'),
      ],
      predict(
        'q2',
        'A simple router decides whether to search. What does this print?',
        'def needs_retrieval(q):\n    chit_chat = {"hi", "hello", "thanks", "thank you"}\n    return q.strip().lower() not in chit_chat\n\nfor q in ["Hello", "What is the per diem in Spain?", "thanks"]:\n    print(needs_retrieval(q))',
        ['False\nTrue\nFalse', 'Greetings and thanks skip retrieval, and the real question triggers it. A real router would use a small model rather than a word list, but the idea is the same.'],
        [
          ['True\nTrue\nTrue', 'Then every greeting would run a pointless search.'],
          ['False\nFalse\nFalse', 'The middle question does need retrieval.'],
          ['True\nFalse\nTrue', 'The results are inverted.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Self-RAG: the model grades its own work',
      [
        P('**Self-RAG** adds three judgements, usually implemented as small grading prompts (the original paper trains the model to emit special reflection tokens):'),
        TABLE(
          ['Judgement', 'Question', 'If the answer is no'],
          ['Retrieve?', 'Does this question need documents?', 'Answer directly'],
          ['Relevant?', 'Does this retrieved chunk bear on the question?', 'Drop the chunk'],
          ['Supported?', 'Is each claim in my draft answer backed by the chunks?', 'Revise, retrieve again, or say you do not know'],
        ),
        P('The support check is the most valuable of the three, because it catches the exact failure users hate: a fluent answer that the sources do not back.'),
      ],
      arrange(
        'q3',
        'Put the steps of a Self-RAG style flow in order.',
        [
          [0, 'Decide whether retrieval is needed at all'],
          [0, 'Retrieve candidate chunks'],
          [0, 'Grade each chunk for relevance, and drop the irrelevant ones'],
          [0, 'Draft an answer from the chunks that remain'],
          [0, 'Check that every claim is supported, and revise or decline if not'],
        ],
        {
          solution: 'Decide, retrieve, grade relevance, draft, check support',
          correct: 'Yes. The relevance grade filters the input, and the support check guards the output.',
          wrong: 'Each judgement needs the result of the step before it: you cannot grade chunks you have not retrieved, or check support for an answer you have not drafted.',
        },
      ),
      { goDeeper: [SELF_RAG] },
    ),
    piece(
      'Grading retrieved chunks',
      [
        P('A relevance grader is a tiny, cheap prompt per chunk, run in parallel: "Does this passage contain information that helps answer the question? Answer yes or no." Keep it binary and strict. Dropping three of eight chunks shortens the context and sharpens the answer.'),
        CODE('Question: {question}\n\n<passage>\n{chunk}\n</passage>\n\nDoes the passage contain information needed to answer the question?\nAnswer with exactly "yes" or "no".'),
      ],
      predict(
        'q4',
        'Five chunks were graded. What does this print for the number kept and the share dropped?',
        'grades = ["yes", "no", "yes", "no", "no"]\nkept = grades.count("yes")\nprint(kept, round((len(grades) - kept) / len(grades), 2))',
        ['2 0.6', 'Two chunks are relevant, and 60% were dropped, so the model reads a much cleaner context.'],
        [
          ['5 0.0', 'Grading dropped three of the five.'],
          ['3 0.4', 'The "yes" count is 2, not 3.'],
          ['2 0.4', 'Three of five were dropped, which is 0.6.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Corrective RAG: a plan for bad retrieval',
      [
        P('**CRAG** focuses on what to do when retrieval was **poor**. An evaluator scores the retrieved set, and the result picks one of three paths:'),
        TABLE(
          ['Evaluation', 'Action'],
          ['Correct (clearly relevant documents)', 'Refine: keep the useful strips of text and answer'],
          ['Ambiguous', 'Combine the internal documents with a fallback source'],
          ['Incorrect (nothing relevant)', 'Discard them, and fall back: rewrite the query, search the web, or say you do not know'],
        ),
        NOTE('The fallback matters more than the clever part. A system that honestly says "I could not find this in the documents" beats one that invents an answer from three irrelevant chunks.'),
        FLOW(['Retrieve'], ['Evaluate the retrieved set'], ['Correct → refine and answer', 'Ambiguous → add a fallback source', 'Incorrect → rewrite or decline']),
      ],
      mc(
        'q5',
        'The retrieval evaluator finds that none of the retrieved chunks is relevant. What is the CRAG-style response?',
        ['Discard them and fall back: rewrite the query and search again, use an external source if allowed, or tell the user it was not found', 'Answering from irrelevant chunks is the failure to avoid.'],
        [
          ['Send the irrelevant chunks to the model anyway and hope', 'That is how unsupported answers get produced.'],
          ['Return an empty string with no explanation', 'An honest message is better than silence.'],
          ['Increase the temperature so the model is more creative', 'Creativity cannot supply missing facts.'],
        ],
      ),
      { goDeeper: [CRAG, RELIABLE] },
    ),
    piece(
      'The cost of thinking',
      [
        P('Each judgement is another model call. A pipeline with a router, five relevance grades, a draft and a support check makes **eight calls** where simple RAG made one. Manage that: use a **small cheap model** for the grading steps, run the per-chunk grades **in parallel**, **cache** the router decision for repeated questions, and apply the expensive checks **only where the stakes justify them**.'),
      ],
      predict(
        'q6',
        'Simple RAG makes 1 call at $0.004. A self-correcting pipeline makes 1 answer call at $0.004 plus 7 grading calls at $0.0002 each. What does this print for the two costs and the multiple?',
        'simple = 0.004\nadvanced = 0.004 + 7 * 0.0002\nprint(simple, round(advanced, 4), round(advanced / simple, 2))',
        ['0.004 0.0054 1.35', 'Using a cheap model for the grading steps makes the self-correcting pipeline only 1.35 times the cost, not eight times.'],
        [
          ['0.004 0.032 8.0', 'That assumes every call costs as much as the answer call. Grading can use a much cheaper model.'],
          ['0.004 0.0042 1.05', 'Seven grading calls at $0.0002 add $0.0014, not $0.0002.'],
          ['0.004 0.004 1.0', 'The extra calls do add cost.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Which to adopt, and when',
      [
        P('These are not competing products: they are decisions you can add one at a time, each justified by a failure you have measured.'),
        TABLE(
          ['Measured failure', 'Add'],
          ['Pointless searches on greetings and follow-ups', 'A retrieval router (cheapest win)'],
          ['Noisy context with irrelevant chunks', 'Relevance grading'],
          ['Confident answers the sources do not support', 'A support check before returning'],
          ['Silent failure when nothing relevant exists', 'A retrieval evaluator with an honest fallback'],
          ['Different question types need different strategies', 'Query classification and routing'],
        ),
        P('Add them in that order, keep the simple path as the default, and let your evaluation set tell you whether each one earned its latency.'),
      ],
      mc(
        'q7',
        'Your main complaint from users is answers that sound right but are not in the documents. Which addition targets it most directly?',
        ['A support check: before returning, verify that each claim in the draft is backed by the retrieved chunks, and revise or decline if not', 'It inspects exactly the thing that is failing.'],
        [
          ['A query classifier', 'Routing by question type does not check whether an answer is grounded.'],
          ['More chunks in the context', 'More text does not make the answer faithful, and can dilute it.'],
          ['A faster embedding model', 'Speed does not address unsupported claims.'],
        ],
      ),
    ),
  ],
  summary: [
    'Adaptive, Self-RAG and corrective RAG add decisions to the pipeline: whether to retrieve, whether what came back is relevant, and whether the answer is supported.',
    'The cheapest win is a router that skips retrieval when the question does not need it. Relevance grading then drops noisy chunks.',
    'CRAG evaluates the retrieved set and either refines, adds a fallback source, or declines honestly.',
    'Each judgement is another call, so use small models, run grades in parallel, and add each step only to fix a measured failure.',
  ],
  goDeeper: [ADAPTIVE, SELF_RAG, CRAG, RELIABLE],
})
