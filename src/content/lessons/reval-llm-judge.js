import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const DEEPEVAL = { label: 'deepeval (repo in your folder)', local: '04_Generative_AI/repos/deepeval' }
const RAGAS = { label: 'Es et al. 2023: RAGAS (PDF in your folder)', local: '04_Generative_AI/pdfs/Es_2023_RAGAS.pdf' }
const JUDGE = { label: 'Zheng et al. 2023: Judging LLM-as-a-Judge (MT-Bench and Chatbot Arena)', url: 'https://arxiv.org/abs/2306.05685' }

export default lesson({
  id: 'reval-llm-judge',
  title: 'LLM-as-judge and its pitfalls',
  module: 'genai',
  topic: 'rag-eval',
  minutes: 8,
  pieces: [
    piece(
      'Why we use a model to grade a model',
      [
        P('Most of what you want to know about a generated answer cannot be checked with string matching. "Is this reply helpful, grounded and appropriately polite?" has no regular expression. Humans can judge it, but not for 500 answers on every release. So we use a **language model as the judge**, which is cheap, fast and consistent enough to run continuously.'),
        P('It works reasonably well, and it is **biased in known ways**. The whole skill is knowing those biases and designing around them.'),
        TABLE(
          ['Approach', 'Use when'],
          ['Exact or fuzzy match against a reference', 'There is one right answer (a label, a number, a date)'],
          ['Rules and assertions', 'The requirement is checkable (valid JSON, contains a citation, under 50 words)'],
          ['LLM judge', 'Quality is a matter of judgement: grounded, helpful, on tone'],
          ['Human review', 'Validating the judge, and for high-stakes or ambiguous cases'],
        ),
      ],
      mc(
        'q1',
        'Which check should NOT be done with an LLM judge?',
        ['Whether the output is valid JSON with the required keys', 'That is a rule: parse it in code, which is free, instant and exact.'],
        [
          ['Whether a reply is grounded in the retrieved context', 'That needs judgement, so a judge fits.'],
          ['Whether the tone matches the brand voice', 'That is a judgement call.'],
          ['Whether an answer is helpful to the user', 'Also judgement.'],
        ],
      ),
      { goDeeper: [JUDGE, DEEPEVAL] },
    ),
    piece(
      'The biases you must plan for',
      [
        P('Judges are not neutral instruments. The documented tendencies:'),
        TABLE(
          ['Bias', 'What happens', 'Mitigation'],
          ['Position bias', 'In an A-versus-B comparison, the first (or last) option is favoured', 'Run both orders and average, or discard inconsistent pairs'],
          ['Verbosity bias', 'Longer answers score higher regardless of quality', 'Say in the rubric that length is not a merit, and control for it'],
          ['Self-preference', 'A judge favours text written by itself or its own family', 'Use a different model family as the judge where you can'],
          ['Style over substance', 'Confident, well-formatted wrong answers beat hesitant right ones', 'Score correctness separately from presentation'],
          ['Leniency drift', 'Vague rubrics drift towards giving everything a 4 out of 5', 'Use a short scale with explicit criteria, or binary questions'],
        ),
        NOTE('If you take one thing from this lesson: **a vague rubric produces a meaningless score**, and the judge will look confident while producing it.'),
      ],
      mc(
        'q2',
        'You compare two systems by asking a judge "which answer is better, A or B?" and system A wins 70% of the time. What must you check first?',
        ['Position bias: rerun with the answers swapped, and see whether the winner follows the position rather than the system', 'If A wins in both positions, the result holds. If the first slot always wins, the measurement is an artefact.'],
        [
          ['Nothing: 70% is a clear result', 'It may be entirely explained by which slot each answer occupied.'],
          ['Whether the judge likes the font', 'Judges receive plain text.'],
          ['Whether users prefer A', 'That is a valuable separate study, but it does not fix this measurement.'],
        ],
      ),
    ),
    piece(
      'Writing a judge prompt that works',
      [
        P('The difference between a useless judge and a useful one is almost entirely the prompt. Five rules:'),
        TABLE(
          ['Rule', 'Why'],
          ['Ask one narrow question at a time', 'Combined judgements ("accurate and helpful and concise") average away the signal'],
          ['Define the criterion in concrete terms', '"Grounded means every factual claim appears in the context"'],
          ['Prefer binary or a short scale with labelled levels', '1 to 10 is noise. Yes/no, or 1 to 3 with definitions, is repeatable'],
          ['Require reasoning before the verdict', 'The judge reasons better when it must justify first'],
          ['Demand a parseable output', 'So your pipeline can aggregate it'],
        ),
        CODE('You are grading whether an answer is grounded in the context.\n\nGrounded means: every factual claim in the answer appears in the context.\nIgnore style, length and tone. An answer that says "not found" when the\ncontext lacks the answer IS grounded.\n\n<context>{context}</context>\n<answer>{answer}</answer>\n\nFirst list each factual claim and whether the context supports it.\nThen output exactly: VERDICT: grounded  or  VERDICT: not grounded'),
      ],
      mc(
        'q3',
        'Why ask the judge to list the claims before giving a verdict?',
        ['The judge reasons better when it must examine each claim explicitly, and the listed claims also tell you why it decided as it did', 'You get a more accurate verdict and a debuggable trace.'],
        [
          ['It makes the judge cheaper', 'It produces more tokens, so it costs more.'],
          ['It hides the judge\'s reasoning from you', 'It does the opposite.'],
          ['It removes the need for a rubric', 'The rubric is what defines the judgement.'],
        ],
      ),
    ),
    piece(
      'Validate the judge against yourself',
      [
        P('A judge is an **instrument**, and an uncalibrated instrument is worse than none, because it produces confident numbers. So calibrate it: label **50 to 100 examples by hand**, run the judge on the same examples, and measure the **agreement**. If the judge agrees with you on, say, 90% of cases, its scores are informative. If it agrees 60% of the time, fix the rubric before using any of its output.'),
        FLOW(['Label 50-100 examples yourself'], ['Run the judge on the same examples'], ['Measure agreement'], ['Agreement low? fix the rubric and repeat'], ['Agreement high? use the judge at scale']),
      ],
      predict(
        'q4',
        'You labelled 20 examples and the judge matched your label on these. What does this print for the agreement rate?',
        'human = [1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0]\njudge = [1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 0]\nagree = sum(h == j for h, j in zip(human, judge))\nprint(agree, round(agree / len(human), 2))',
        ['18 0.9', 'The judge agrees on 18 of 20, which is 90%: good enough to track changes, while remembering that roughly one judgement in ten is wrong.'],
        [
          ['20 1.0', 'Two judgements differ from the human labels.'],
          ['2 0.1', 'That counts the disagreements rather than the agreements.'],
          ['18 0.18', 'The rate is 18 ÷ 20 = 0.9.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Comparison beats absolute scoring',
      [
        P('Judges are far more reliable at **pairwise comparison** ("which of these two is better?") than at absolute scoring ("rate this 1 to 10"). So when you want to know whether a change helped, run **A versus B on the same inputs**, in both orders, and count wins. The resulting **win rate** is the single most trustworthy number an LLM judge can give you.'),
        TABLE(
          ['Question to the judge', 'Reliability'],
          ['"Rate this answer from 1 to 10"', 'Poor: drifts, clusters, not comparable across runs'],
          ['"Is this answer grounded? yes or no"', 'Good, with a concrete rubric'],
          ['"Which answer is better, and why?" (both orders)', 'Best for comparing two systems'],
        ),
      ],
      predict(
        'q5',
        'In a both-orders comparison over 50 questions, the new system won 32, lost 12 and tied 6. What does this print for its win rate over the decided comparisons?',
        'wins, losses, ties = 32, 12, 6\ndecided = wins + losses\nprint(decided, round(wins / decided, 3))',
        ['44 0.727', 'Among the 44 comparisons where the judge expressed a preference, the new system won 72.7%, which is a meaningful improvement.'],
        [
          ['50 0.64', 'Ties should normally be excluded from the win rate, or reported separately.'],
          ['44 0.273', 'That is the loss rate.'],
          ['32 0.727', 'The first number is the count of decided comparisons, which is 44.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Keep humans in the loop',
      [
        P('Automated judging scales, and human review anchors it. A sustainable rhythm: the judge runs on **every build**, a person reviews a **small random sample every week** (plus every case the judge and a rule disagree about), and the hand-labelled set **grows** from those reviews. Re-validate the judge whenever you change its model or rubric, and keep judge scores out of **safety-critical** decisions, where a person must decide.'),
        NOTE('Never use the same model, with the same prompt, as both the generator and the sole judge of its own output in a loop that optimises against the judge. You will optimise for the judge\'s blind spots rather than for quality.'),
      ],
      mc(
        'q6',
        'Why is it risky to tune your system to maximise a single LLM judge score?',
        ['You end up optimising for the judge\'s biases and blind spots rather than for real quality, which is reward hacking', 'A proxy metric stops being a proxy once you push hard against it.'],
        [
          ['The judge will run out of tokens', 'Cost is a practical limit, not the central risk.'],
          ['Judge scores cannot be improved', 'They can, which is exactly the problem.'],
          ['It makes the system slower', 'Speed is not the issue here.'],
        ],
      ),
    ),
  ],
  summary: [
    'Use rules for checkable requirements, and an LLM judge only for things that genuinely need judgement.',
    'Judges show position, verbosity, self-preference and style biases, and drift towards leniency with vague rubrics.',
    'Write narrow, concretely defined judge prompts with a short scale, reasoning before the verdict, and parseable output.',
    'Calibrate the judge against your own labels, prefer pairwise comparison in both orders, and keep a weekly human sample. Never optimise blindly against one judge score.',
  ],
  goDeeper: [JUDGE, RAGAS, DEEPEVAL],
})
