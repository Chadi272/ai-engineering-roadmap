import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const RAGAS = { label: 'Es et al. 2023: RAGAS, automated evaluation of RAG (PDF in your folder)', local: '04_Generative_AI/pdfs/Es_2023_RAGAS.pdf' }
const RAGAS_DOCS = { label: 'RAGAS documentation', url: 'https://docs.ragas.io/en/stable/' }
const DEEPEVAL = { label: 'deepeval (repo in your folder)', local: '04_Generative_AI/repos/deepeval' }

export default lesson({
  id: 'reval-ragas',
  title: 'RAGAS: faithfulness, relevancy and context metrics',
  module: 'genai',
  topic: 'rag-eval',
  minutes: 8,
  pieces: [
    piece(
      'Automated evaluation without labels',
      [
        P('Labelling every question with its correct answer is slow. **RAGAS** (retrieval-augmented generation assessment) is a framework that scores a RAG pipeline **without reference answers** for several of its metrics, by using a language model as the judge. Its contribution is not a magic score but a set of **decomposed, repeatable definitions** you can compute on every build.'),
        TABLE(
          ['Metric', 'Compares', 'Needs a reference answer?'],
          ['Faithfulness', 'Answer against retrieved context', 'No'],
          ['Answer relevancy', 'Answer against question', 'No'],
          ['Context precision', 'Ranking of retrieved context', 'Usually a reference or ground-truth answer'],
          ['Context recall', 'Retrieved context against the reference answer', 'Yes'],
        ),
        NOTE('Library APIs and metric names change between versions, so check the current RAGAS documentation. The definitions below are the stable ideas.'),
      ],
      mc(
        'q1',
        'What makes RAGAS useful for a pipeline you change often?',
        ['Several of its metrics need no reference answers, so you can score every build automatically with the same definitions', 'Repeatable automated scores make regressions visible.'],
        [
          ['It replaces the need for any human review', 'Human review is still needed to validate the judge.'],
          ['It guarantees the answers are correct', 'It scores properties of the pipeline, not truth about the world.'],
          ['It trains your embedding model', 'It evaluates, it does not train.'],
        ],
      ),
      { goDeeper: [RAGAS, RAGAS_DOCS] },
    ),
    piece(
      'Faithfulness, by claim decomposition',
      [
        P('RAGAS computes faithfulness in two steps, which is why it is more reliable than asking a model "is this grounded?". First, **break the answer into atomic claims**. Then **check each claim against the context** and ask whether the context supports it. The score is the share of supported claims.'),
        FLOW(['Answer'], ['Split into atomic claims'], ['Check each claim against the context'], ['Score = supported / total']),
        P('Decomposition matters because a four-sentence answer can be 90% correct with one invented detail. A single overall judgement often misses that detail, while claim-by-claim checking finds it and tells you which sentence was wrong.'),
      ],
      predict(
        'q2',
        'An answer decomposes into four claims, and the context supports three of them. What does this print for faithfulness?',
        'claims = ["supported", "supported", "unsupported", "supported"]\nprint(claims.count("supported") / len(claims))',
        ['0.75', 'Three of four claims are grounded, so one statement in the answer is unsupported and should be flagged.'],
        [
          ['1.0', 'One claim is unsupported.'],
          ['0.25', 'That is the share of unsupported claims.'],
          ['3', 'The score is a share, not a count.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Answer relevancy, by reverse questions',
      [
        P('To check whether an answer addresses the question, RAGAS uses a neat trick: ask a model to **generate the questions that this answer would be answering**, then measure how **similar** those generated questions are to the **real** question. If the answer is on topic, the reverse-engineered questions resemble the original. If the answer wandered, they do not.'),
        CODE('# conceptually\ngenerated = llm("What questions would this answer be answering?", answer)\nscore = mean(cosine_similarity(embed(q), embed(real_question)) for q in generated)'),
      ],
      predict(
        'q3',
        'Three reverse-engineered questions have these similarities to the real question. What does this print for answer relevancy?',
        'sims = [0.91, 0.88, 0.85]\nprint(round(sum(sims) / len(sims), 3))',
        ['0.88', 'The generated questions all closely resemble the real one, so the answer is addressing what was asked.'],
        [
          ['0.91', 'That is the highest similarity, not the mean.'],
          ['2.64', 'That is the sum, before dividing by three.'],
          ['0.85', 'That is the lowest similarity.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Context precision and context recall',
      [
        P('The two context metrics look at retrieval from different angles.'),
        TABLE(
          ['Metric', 'Asks', 'Low score means'],
          ['Context precision', 'Are the useful chunks ranked **near the top**?', 'The right material is buried under noise, so improve ranking or reranking'],
          ['Context recall', 'Does the retrieved context contain **everything the reference answer needs**?', 'Material is missing entirely, so fix chunking, the query, or the candidate count'],
        ),
        P('Context recall is the one that usually needs a reference answer: RAGAS breaks the reference into claims and asks whether each could be derived from the retrieved context. It is the clearest signal that retrieval, not generation, is the bottleneck.'),
      ],
      mc(
        'q4',
        'Context recall is 0.45 and context precision is 0.9. What does this pattern mean?',
        ['What is retrieved is well ranked, but much of the needed material was never retrieved, so fix retrieval coverage rather than the ranking', 'Good precision with poor recall means a coverage problem.'],
        [
          ['The ranking is broken, so add a reranker', 'Precision of 0.9 says the ranking is fine.'],
          ['The model is hallucinating', 'That would show up in faithfulness.'],
          ['Everything is working well', 'Over half the needed material is missing.'],
        ],
      ),
    ),
    piece(
      'What the scores cost',
      [
        P('These metrics are **model calls**. Faithfulness needs a decomposition call plus a verification call per claim, and answer relevancy needs a generation call plus embeddings. Across a few hundred test questions, an evaluation run is a real expense and takes real time, which shapes how you use it.'),
      ],
      predict(
        'q5',
        'Each question costs about 6 judge calls at $0.0015 each. What does this print for the cost of evaluating 300 questions across 4 pipeline variants?',
        'calls, price, questions, variants = 6, 0.0015, 300, 4\nprint(round(calls * price * questions * variants, 2))',
        ['10.8', 'About $11 per full comparison. Cheap enough to run on every release, and expensive enough that you would not run it on every commit.'],
        [
          ['2.7', 'That is one variant, not four.'],
          ['43.2', 'That is four times too much.'],
          ['0.0015', 'That is the price of a single call.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Using the numbers honestly',
      [
        P('These scores are **judgements by a model**, so treat them as instruments that need calibration, not as ground truth. Three rules keep them useful:'),
        TABLE(
          ['Rule', 'Why'],
          ['Compare, do not worship the absolute value', 'A faithfulness of 0.86 means little alone. 0.86 against last week\'s 0.79 on the same set means a lot'],
          ['Validate the judge on a sample you label yourself', 'If its judgements disagree with yours, fix the judge prompt before trusting any score'],
          ['Keep the test set and judge model fixed', 'Change the measuring instrument and your history becomes meaningless'],
        ),
        NOTE('Pin the judge model version. When a provider silently updates the judge, every score shifts and it looks like your pipeline changed.'),
      ],
      mc(
        'q6',
        'Your faithfulness score jumps from 0.72 to 0.85 with no change to your pipeline. What is the first thing to suspect?',
        ['The judge changed: a different model, model version or judge prompt, which shifts every score', 'The measuring instrument must be held constant for scores to be comparable.'],
        [
          ['The pipeline improved by itself', 'Nothing improves without a change.'],
          ['The users got better at asking questions', 'The test set is fixed, so user behaviour is not involved.'],
          ['Faithfulness always rises over time', 'It has no such tendency.'],
        ],
      ),
    ),
  ],
  summary: [
    'RAGAS gives repeatable, mostly reference-free definitions for faithfulness, answer relevancy, context precision and context recall.',
    'Faithfulness decomposes the answer into atomic claims and checks each against the context, which catches single invented details.',
    'Answer relevancy generates the questions the answer would answer and compares them with the real question. Context recall needs a reference answer and shows missing coverage.',
    'Scores come from a judge model, so compare rather than worship absolute values, validate the judge against your own labels, and pin the judge version and test set.',
  ],
  goDeeper: [RAGAS, RAGAS_DOCS, DEEPEVAL],
})
