import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const RAGAS_DOCS = { label: 'RAGAS documentation: test set generation', url: 'https://docs.ragas.io/en/stable/' }
const DEEPEVAL = { label: 'deepeval (repo in your folder)', local: '04_Generative_AI/repos/deepeval' }
const RAG_TECH = { label: 'RAG_Techniques: evaluation folder (repo in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/evaluation' }

export default lesson({
  id: 'reval-datasets',
  title: 'Building an evaluation dataset',
  module: 'genai',
  topic: 'rag-eval',
  minutes: 8,
  pieces: [
    piece(
      'The asset that makes everything else possible',
      [
        P('Every lesson in this topic depends on one thing: a **set of questions you can run repeatedly**. Without it, "we improved the prompt" is an opinion. With it, every change produces a number, and regressions are caught before users find them. This dataset, not the prompt or the index, is the asset that compounds in value.'),
        P('It does not need to be large. **30 to 50** well-chosen questions already catch most regressions, and **100 to 200** gives you reasonable confidence.'),
        NOTE('Start today with 20 questions in a file in version control. A small set that exists beats a large one you plan to build later.'),
      ],
      mc(
        'q1',
        'Why is a small evaluation set better than none, even if it is only 20 questions?',
        ['It turns every change from an opinion into a measurement, and already catches obvious regressions', 'A rough instrument used consistently beats no instrument.'],
        [
          ['Twenty questions give statistically precise scores', 'They do not. They catch big changes, not small ones.'],
          ['It removes the need for user feedback', 'User feedback is how the set grows.'],
          ['It proves the system is correct', 'It measures, it does not prove.'],
        ],
      ),
      { goDeeper: [RAGAS_DOCS, DEEPEVAL] },
    ),
    piece(
      'What one example contains',
      [
        P('A RAG evaluation example is more than a question. Store the fields you will need for the metrics you plan to compute:'),
        TABLE(
          ['Field', 'Used for'],
          ['question', 'The input'],
          ['expected_answer (reference)', 'Correctness, context recall'],
          ['expected_chunk_ids or source', 'Retrieval metrics (recall@k, MRR)'],
          ['answerable (true/false)', 'Testing honest refusal'],
          ['category or tag', 'Scoring by question type'],
          ['notes', 'Why this case is here, and who added it'],
        ),
        CODE('{"question": "Can I get a refund after 20 days?",\n "expected_answer": "No. Refunds are only available within 14 days of delivery.",\n "expected_chunk_ids": ["policy.pdf#12"],\n "answerable": true,\n "category": "policy-edge-case"}'),
      ],
      mc(
        'q2',
        'Why record the expected chunk ids, not just the expected answer?',
        ['It lets you measure retrieval separately, so you can tell a retrieval failure from a generation failure', 'The chunk ids are what retrieval metrics compare against.'],
        [
          ['To make the file larger', 'Size is not a goal.'],
          ['Because the answer text is unnecessary', 'Both are useful: one for retrieval, one for correctness.'],
          ['So the model can look up the answer', 'Evaluation data is never given to the system under test.'],
        ],
      ),
    ),
    piece(
      'Where the questions come from',
      [
        P('Four sources, best used together:'),
        TABLE(
          ['Source', 'Strength', 'Watch out for'],
          ['Real user questions from logs', 'The true distribution, including messy phrasing', 'Needs anonymising, and may need labelling'],
          ['Written by domain experts', 'Covers what matters, including tricky edges', 'Slow, and may miss how users actually phrase things'],
          ['Generated from your documents by a model', 'Fast coverage of the whole corpus', 'Tends to produce easy, answer-shaped questions'],
          ['Failures reported by users or found in review', 'Exactly the cases that broke', 'Collect them systematically or they are lost'],
        ),
        P('Generation is the fastest way to a first set: for each chunk, ask a model "what question does this passage answer?", keep the chunk id as the label, and have a person prune the nonsense. But a set built **only** this way flatters your system, because every question is phrased like the document that answers it.'),
      ],
      mc(
        'q3',
        'Why does a purely model-generated evaluation set tend to overstate your system\'s quality?',
        ['The generated questions are phrased in the words of the chunk they came from, so retrieval finds them easily, unlike real users\' phrasing', 'It tests an easier distribution than production.'],
        [
          ['Generated questions are always wrong', 'They are usually valid, just unrealistically easy.'],
          ['Models cannot write questions', 'They write them well.'],
          ['It makes retrieval slower', 'Speed is unaffected.'],
        ],
      ),
    ),
    piece(
      'Cover the hard cases deliberately',
      [
        P('A set of 50 straightforward questions tells you little. Deliberately include the categories that break systems, and **tag** them so you can score each category separately.'),
        TABLE(
          ['Category', 'Example'],
          ['Unanswerable', 'A question whose answer is genuinely not in the corpus'],
          ['Multi-document', 'Needs facts from two or more sources'],
          ['Negation and edge cases', '"After 20 days" when the policy says 14'],
          ['Ambiguous', 'Could mean two things, and the right reply is to ask'],
          ['Near-duplicate documents', 'Where two similar policies exist and only one applies'],
          ['Out of scope', 'A medical question to a billing assistant'],
          ['Adversarial', 'Prompt injection text, or an attempt to extract other users\' data'],
          ['Messy phrasing', 'Typos, slang, mixed languages, one-word queries'],
        ),
        NOTE('Tagging is what turns a score into a diagnosis: "overall 0.84, but multi-document questions are 0.41" tells you exactly what to build next.'),
      ],
      predict(
        'q4',
        'Scores by category are below. What does this print for the weakest category?',
        'scores = {"factual": 0.93, "multi-doc": 0.41, "unanswerable": 0.88, "edge-case": 0.72}\nprint(min(scores, key=scores.get))',
        ['multi-doc', 'Multi-document questions score 0.41 against 0.93 for simple factual ones, so that is where the next work belongs.'],
        [
          ['factual', 'That is the strongest category.'],
          ['edge-case', 'At 0.72 it is weak, but multi-doc is weaker.'],
          ['0.41', 'The code returns the category name, not the score.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Keeping it honest',
      [
        P('Three rules protect the set from quietly becoming useless:'),
        TABLE(
          ['Rule', 'Why'],
          ['Never tune against the test set alone', 'Keep a held-back portion you look at rarely, or you overfit to your own 50 questions'],
          ['Version it, in the repository', 'A score is only comparable if the questions were the same'],
          ['Grow it from real failures', 'Every production bug becomes a permanent regression test'],
        ),
        FLOW(['User reports a bad answer'], ['Reproduce it'], ['Add it as an evaluation example with the right answer'], ['Fix it'], ['It can never silently return']),
        P('That loop is the whole discipline. A team that adds every reported failure to the set is strictly better at this after a year than a team with a clever pipeline and no set.'),
      ],
      mc(
        'q5',
        'A user reports an answer that is wrong. Beyond fixing it, what should you do?',
        ['Add it to the evaluation set with the correct expected answer, so that this failure is checked on every future build', 'That is how a system stops repeating its mistakes.'],
        [
          ['Fix it quietly and move on', 'Then nothing stops it from returning after the next change.'],
          ['Remove the document that caused it', 'Deleting content is not a fix for a retrieval or generation problem.'],
          ['Add it only if it happens three times', 'By then it has already annoyed three users.'],
        ],
      ),
      { goDeeper: [RAG_TECH] },
    ),
    piece(
      'Running it as part of the work',
      [
        P('Finally, make the set **easy to run**: one command, a printed table of scores by category, and a stored record of each run. Run it before every release, and keep a **cheap subset** (perhaps 20 questions) that can run on every commit. The friction of running an evaluation is what decides whether it actually gets run.'),
        CODE('$ python eval.py --set eval/questions.jsonl --variant current\n\ncategory       n   recall@5  faithful  correct\nfactual       22      0.95      0.91     0.93\nmulti-doc     10      0.60      0.80     0.41\nunanswerable   8      n/a       1.00     0.88\nedge-case     10      0.80      0.85     0.72'),
      ],
      mc(
        'q6',
        'Why keep a small cheap subset of the evaluation set?',
        ['So it can run on every commit, catching big regressions immediately, while the full set runs before each release', 'Fast feedback on every change, thorough feedback before shipping.'],
        [
          ['Because the full set is unnecessary', 'The full set is what gives confidence before release.'],
          ['To make the scores look better', 'A subset is for speed, not for flattery.'],
          ['Because small sets are more accurate', 'They are less precise, but fast.'],
        ],
      ),
    ),
  ],
  summary: [
    'An evaluation set of 30 to 200 questions is the asset that makes every other improvement measurable. Start small, in version control.',
    'Store the question, expected answer, expected chunk ids, whether it is answerable, and a category tag.',
    'Build it from real logs, expert writing, model generation and reported failures, and deliberately include unanswerable, multi-document, edge-case, ambiguous, out-of-scope, adversarial and messy questions.',
    'Tag categories to turn scores into diagnoses, grow the set from every production failure, and make it one command to run.',
  ],
  goDeeper: [RAGAS_DOCS, DEEPEVAL, RAG_TECH],
})
