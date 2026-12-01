import { FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const TRULENS = { label: 'TruLens: the RAG triad', url: 'https://www.trulens.org/getting_started/core_concepts/rag_triad/' }
const RAGAS = { label: 'Es et al. 2023: RAGAS (PDF in your folder)', local: '04_Generative_AI/pdfs/Es_2023_RAGAS.pdf' }
const DEEPEVAL = { label: 'deepeval (repo in your folder)', local: '04_Generative_AI/repos/deepeval' }

export default lesson({
  id: 'reval-triad',
  title: 'The RAG triad: what to measure',
  module: 'genai',
  topic: 'rag-eval',
  minutes: 7,
  pieces: [
    piece(
      'One score hides the problem',
      [
        P('"Our RAG system is 72% good" tells you nothing you can act on. A RAG answer can fail in **three different places**, and the fix for each is completely different. So measure the three separately. This set is known as the **RAG triad**.'),
        TABLE(
          ['Measure', 'Question it answers', 'Compares'],
          ['Context relevance', 'Did retrieval find the right material?', 'Question against retrieved context'],
          ['Faithfulness (groundedness)', 'Does the answer stick to that material?', 'Answer against retrieved context'],
          ['Answer relevance', 'Does the answer address what was asked?', 'Answer against question'],
        ),
        FLOW(['Question'], ['Retrieved context', 'context relevance'], ['Answer', 'faithfulness'], ['Back to the question', 'answer relevance']),
      ],
      mc(
        'q1',
        'Why measure three scores rather than one overall quality score?',
        ['Each one points at a different stage, so a low score tells you which part to fix: retrieval, grounding, or the answering prompt', 'A single number says something is wrong without saying where.'],
        [
          ['Because three numbers always look more professional', 'The reason is diagnostic, not presentational.'],
          ['Because one score is impossible to compute', 'It is computable, just not actionable.'],
          ['Because users want to see three numbers', 'This is for the engineers building the system.'],
        ],
      ),
      { goDeeper: [TRULENS, RAGAS] },
    ),
    piece(
      'Context relevance: did we retrieve the right thing?',
      [
        P('This asks whether the retrieved chunks actually bear on the question. It is the **retrieval** score, and the one to check first, because nothing downstream can recover from bad retrieval. A low score points at chunking, the embedding model, the query, or the ranking, which are the subjects of the retrieval lessons.'),
        P('In practice it is measured either by **judging each retrieved chunk** for relevance (what share of the context was useful?) or, where you have labelled data, by the retrieval metrics in the next lesson.'),
      ],
      predict(
        'q2',
        'Six chunks were retrieved, and a judge marked which ones bear on the question. What does this print for the share of relevant context?',
        'judgements = [1, 0, 1, 0, 0, 0]\nprint(round(sum(judgements) / len(judgements), 3))',
        ['0.333', 'Only two of six chunks are relevant, so two-thirds of the context is noise that costs tokens and can distract the model.'],
        [
          ['2', 'The metric is a share between 0 and 1, not a count.'],
          ['0.667', 'That is the share of irrelevant chunks.'],
          ['1.0', 'Four of the six chunks were judged irrelevant.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Faithfulness: is the answer supported?',
      [
        P('This is the score users care about most, even if they never name it. It asks: **is every claim in the answer supported by the retrieved context?** An unfaithful answer is the dangerous failure, because it sounds authoritative and cites real documents while saying something they do not say.'),
        P('It is measured by splitting the answer into individual **claims** and checking each one against the context. The score is the share of claims that are supported.'),
        NOTE('Faithfulness is not the same as correctness. An answer can be perfectly faithful to a context that was itself wrong or out of date. Faithfulness checks the chain from context to answer, not the truth of the world.'),
      ],
      predict(
        'q3',
        'An answer makes five claims, and four are supported by the context. What does this print for faithfulness?',
        'claims_supported, claims_total = 4, 5\nprint(claims_supported / claims_total)',
        ['0.8', 'Four of five claims are grounded, so one statement in the answer is unsupported, which is exactly the sentence a user might act on wrongly.'],
        [
          ['1.0', 'One claim is unsupported.'],
          ['0.2', 'That is the share of unsupported claims.'],
          ['4', 'The metric is a share, not a count.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Answer relevance: did we answer the question?',
      [
        P('The third failure is subtle: a perfectly grounded answer about **something else**. Asked "can I get a refund after 20 days?", the system faithfully summarises the whole refund policy without ever saying yes or no. Answer relevance catches this by comparing the answer with the **question**, ignoring the context entirely.'),
        TABLE(
          ['Question', 'Answer', 'Faithful?', 'Relevant?'],
          ['"Refund after 20 days?"', '"Refunds are available within 14 days."', 'Yes', 'Partly: it implies no, but does not say it'],
          ['"Refund after 20 days?"', '"Our shipping takes 3 days."', 'Yes, if the context said so', 'No'],
          ['"Refund after 20 days?"', '"No. The limit is 14 days [1]."', 'Yes', 'Yes'],
        ),
      ],
      mc(
        'q4',
        'An answer is fully grounded in the context, but never addresses what the user asked. Which score catches this?',
        ['Answer relevance, because it compares the answer with the question', 'Faithfulness would be high, since every claim is supported.'],
        [
          ['Faithfulness', 'A grounded but off-topic answer scores well on faithfulness.'],
          ['Context relevance', 'That judges the retrieved chunks, not the answer.'],
          ['None of them', 'This is precisely what answer relevance measures.'],
        ],
      ),
    ),
    piece(
      'Reading the pattern',
      [
        P('The value of three scores is in their **combination**. Each pattern has a different first action:'),
        TABLE(
          ['Context relevance', 'Faithfulness', 'Answer relevance', 'Diagnosis and first action'],
          ['Low', 'Any', 'Any', 'Fix retrieval first: chunking, query, ranking'],
          ['High', 'Low', 'High', 'The model is inventing: strengthen the prompt, add a support check, lower the temperature'],
          ['High', 'High', 'Low', 'The model is evading or rambling: fix the answering prompt'],
          ['High', 'High', 'High', 'The pipeline is working. Check correctness and user satisfaction next'],
        ),
      ],
      mc(
        'q5',
        'Context relevance is 0.9, faithfulness 0.5, and answer relevance 0.9. What is the diagnosis?',
        ['Retrieval is working and the answers are on topic, but the model is adding claims the context does not support, so tighten the answering prompt and add a support check', 'Good context with poor grounding points at the generation step.'],
        [
          ['Retrieval is broken, so change the embedding model', 'Context relevance of 0.9 says retrieval is fine.'],
          ['The answers are off topic, so rewrite the question handling', 'Answer relevance of 0.9 says they are on topic.'],
          ['Everything is fine, since two of three scores are high', 'Unsupported claims are the most damaging failure of the three.'],
        ],
      ),
    ),
    piece(
      'What the triad leaves out',
      [
        P('The triad covers the pipeline, not the product. Round out your measurements with these, which later lessons develop:'),
        TABLE(
          ['Also measure', 'Why'],
          ['Correctness against known answers', 'Faithful to a wrong document is still wrong'],
          ['Refusal behaviour', 'Does it say "not found" when the answer genuinely is not there, rather than guessing?'],
          ['Citation accuracy', 'Do the cited sources really contain the claims?'],
          ['Latency and cost per answer', 'A perfect answer in 30 seconds may fail the product'],
          ['Harmful or leaked content', 'Did it return something a user should not see?'],
        ),
        NOTE('Add a set of questions whose answers are deliberately **not** in the corpus. A system that scores well on the triad but invents answers to those is not ready.'),
      ],
      mc(
        'q6',
        'Why should an evaluation set include questions whose answers are not in the corpus at all?',
        ['To check that the system declines honestly instead of inventing an answer, which is a failure the three main scores can miss', 'Refusal behaviour has to be tested deliberately.'],
        [
          ['To make the average score look higher', 'These questions usually make it harder, not easier.'],
          ['Because unanswerable questions never occur in production', 'They happen constantly in production.'],
          ['To test the speed of retrieval', 'Speed is measured separately.'],
        ],
      ),
    ),
  ],
  summary: [
    'Measure RAG in three parts: context relevance (retrieval), faithfulness (answer against context) and answer relevance (answer against question).',
    'Context relevance is the share of retrieved chunks that bear on the question, and it is the first thing to check.',
    'Faithfulness is the share of answer claims supported by the context. It is not the same as correctness.',
    'Read the three together to decide what to fix, and add correctness, refusal behaviour, citation accuracy, cost and safety checks.',
  ],
  goDeeper: [TRULENS, RAGAS, DEEPEVAL],
})
