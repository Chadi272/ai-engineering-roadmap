import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const OBSERVABILITY = { label: 'Observability in Generative AI (Microsoft Foundry)', url: 'https://learn.microsoft.com/en-us/azure/foundry/concepts/observability' }
const DEEPEVAL = { label: 'deepeval (repo in your folder)', local: '04_Generative_AI/repos/deepeval' }
const FEEDBACK = { label: 'RAG_Techniques: retrieval with a feedback loop (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/retrieval_with_feedback_loop.ipynb' }

export default lesson({
  id: 'reval-production',
  title: 'Evaluating in production',
  module: 'genai',
  topic: 'rag-eval',
  minutes: 8,
  pieces: [
    piece(
      'Offline scores are not enough',
      [
        P('Your evaluation set measures the questions **you thought of**, against the documents you had **when you wrote it**. Production brings questions you never imagined, documents that change, users who phrase things strangely, and failure modes that only appear at scale. So evaluation does not stop at release: part of it **lives in production**.'),
        TABLE(
          ['Offline evaluation', 'Production evaluation'],
          ['Fixed questions, repeatable', 'Real traffic, always shifting'],
          ['Known correct answers', 'Usually no ground truth'],
          ['Runs before release', 'Runs continuously'],
          ['Catches regressions', 'Catches reality'],
        ),
      ],
      mc(
        'q1',
        'Why is an offline evaluation set insufficient once a system is live?',
        ['It only covers the questions and documents you anticipated, while production brings new questions, changing documents and unexpected failures', 'Reality is broader than any fixed test set.'],
        [
          ['Offline sets stop working after deployment', 'They keep working, and remain essential for regressions.'],
          ['Production needs no measurement', 'Production is where the measurements matter most.'],
          ['Users always report every problem', 'Most users simply stop using the product.'],
        ],
      ),
      { goDeeper: [OBSERVABILITY] },
    ),
    piece(
      'Log enough to debug a single answer',
      [
        P('When a user says "this answer was wrong", you need to **reconstruct exactly what happened**. That means logging, for every request, a **trace** that ties the steps together under one id.'),
        TABLE(
          ['Log', 'Why you will need it'],
          ['Request id, time, user or tenant (carefully)', 'To find the case'],
          ['The original question and any rewritten query', 'To see what was actually searched'],
          ['Retrieved chunk ids and their scores', 'To tell a retrieval failure from a generation one'],
          ['The exact prompt sent, and the prompt version', 'Because prompts change'],
          ['The model name and version, and the settings', 'Behaviour depends on them'],
          ['The answer, token counts and latency per step', 'Cost and performance'],
        ),
        NOTE('Be careful with personal data in logs: retain only what you need, for a defined period, with access control. The lesson on security in the cloud module covers this.'),
      ],
      mc(
        'q2',
        'A user reports a wrong answer. Which logged field most quickly tells you whether retrieval or generation was at fault?',
        ['The retrieved chunk ids and scores, because you can read those chunks and see whether the answer was available at all', 'If the right chunk was never retrieved, generation was never the problem.'],
        [
          ['The total latency', 'Speed does not indicate correctness.'],
          ['The user\'s browser version', 'Irrelevant to the answer.'],
          ['The number of output tokens', 'Length does not reveal the cause.'],
        ],
      ),
    ),
    piece(
      'Signals you get for free',
      [
        P('Production gives you quality signals without any labelling, if you collect them. They are noisy individually and informative in aggregate.'),
        TABLE(
          ['Signal', 'Suggests'],
          ['Thumbs down, or a report', 'A direct quality complaint (rare but valuable)'],
          ['The user rephrases the same question', 'The first answer failed'],
          ['The user abandons the session right after an answer', 'Possible failure, or possible success'],
          ['A human edits the draft before sending', 'Exactly what was wrong (and a preference pair)'],
          ['Escalation to a human agent', 'The assistant could not do the job'],
          ['Low top retrieval score', 'Nothing relevant was found: often a content gap'],
          ['"Not found" rate rising', 'Either an index problem, or new topics users expect'],
        ),
        P('The **rephrase rate** is one of the most underrated metrics in a RAG product: it needs no labels, and it rises immediately when retrieval degrades.'),
      ],
      predict(
        'q3',
        'Of 500 sessions, 85 contained a rephrased repeat of the same question. What does this print for the rephrase rate as a percentage?',
        'sessions, rephrased = 500, 85\nprint(round(rephrased / sessions * 100, 1))',
        ['17.0', 'Seventeen percent of sessions show a user asking again, which is a strong unlabelled signal that first answers are missing the mark.'],
        [
          ['85.0', 'That is the count of sessions, not a percentage.'],
          ['5.9', 'That inverts the ratio.'],
          ['0.17', 'That is the fraction before multiplying by 100.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Online judging, on a sample',
      [
        P('You can run the triad metrics on **live traffic** too, using a judge model. But you do not need to score every request: judge a **random sample** (say 2 to 5%), plus **all** the requests that triggered a warning sign (a low retrieval score, a thumbs down, an unusually long answer). That keeps the cost small while covering both the typical and the suspicious.'),
        FLOW(['Live request'], ['Log the trace'], ['Sampled or flagged?'], ['Judge faithfulness and relevance'], ['Dashboard and alerts']),
      ],
      predict(
        'q4',
        'You get 40,000 requests a day, sample 3% for judging, and each judged request costs $0.009. What does this print for the daily judging cost?',
        'requests, rate, cost = 40_000, 0.03, 0.009\nprint(round(requests * rate * cost, 2))',
        ['10.8', 'About $11 a day to keep continuous quality measurement on live traffic, which is cheap compared with discovering a regression from user complaints.'],
        [
          ['360.0', 'That would be judging every request.'],
          ['1.08', 'That is ten times too small.'],
          ['1200.0', 'That multiplies by the wrong figures.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Alert on the things that break quietly',
      [
        P('Some RAG failures are loud (errors, timeouts). The dangerous ones are **silent**: the system answers happily while being wrong. Alert on the leading indicators of those.'),
        TABLE(
          ['Alert on', 'Catches'],
          ['Average top retrieval score falling', 'An index or embedding problem, or a new topic with no content'],
          ['"Not found" rate jumping up or down sharply', 'Broken ingestion, or a prompt change affecting refusals'],
          ['Age of the newest indexed document', 'Ingestion silently stopped, so answers are going stale'],
          ['Sampled faithfulness falling', 'The model is drifting towards unsupported claims'],
          ['Answer length or token use jumping', 'A prompt or model change with cost consequences'],
          ['Rephrase or escalation rate rising', 'Users are not getting what they need'],
        ),
        NOTE('The most common silent production failure in RAG is an ingestion pipeline that stopped. Nothing errors, and the assistant simply answers from last month\'s documents.'),
      ],
      mc(
        'q5',
        'Which alert would catch an ingestion pipeline that silently stopped three weeks ago?',
        ['The age of the newest indexed document, which would have been rising steadily', 'Freshness monitoring catches a pipeline that fails without erroring.'],
        [
          ['Request error rate', 'Nothing is erroring: the system answers from stale content.'],
          ['Average answer length', 'It would barely change.'],
          ['GPU temperature', 'Unrelated to index freshness.'],
        ],
      ),
    ),
    piece(
      'Shipping changes safely',
      [
        P('With traces, signals and sampled judging in place, you can change the pipeline **with evidence**. Run the new version on a slice of traffic (**A/B**) or on copies of live requests without showing the results (**shadow mode**), compare the metrics, and keep the ability to roll back in one step. Watch quality **and** cost and latency, since a change that improves faithfulness by two points and doubles latency may still be wrong for the product.'),
        CODE('# shadow mode: run both, serve one\nanswer_a = pipeline_v3(request)        # served\nanswer_b = pipeline_v4(request)        # logged only\nlog_comparison(request, answer_a, answer_b)'),
      ],
      mc(
        'q6',
        'You want to test a new retrieval pipeline on real traffic without risking the user experience. What fits best?',
        ['Shadow mode: run the new pipeline on live requests, log its results, and keep serving the current one', 'You get real-traffic evidence with zero user risk.'],
        [
          ['Replace the pipeline for everyone and watch complaints', 'That makes users the test instrument.'],
          ['Test only on the offline set and ship', 'The offline set cannot reveal real-traffic behaviour.'],
          ['Ask the model whether the new pipeline is better', 'The model cannot measure your production system.'],
        ],
      ),
    ),
    piece(
      'Close the loop',
      [
        P('The point of all this is not dashboards. It is a **loop**: production reveals a failure, the failure becomes a permanent evaluation example, the fix is measured offline, and the change ships with monitoring that would catch its return. Teams that run this loop improve steadily. Teams that ship on intuition oscillate.'),
        FLOW(['Production signal'], ['Investigate the trace'], ['Add to the evaluation set'], ['Fix and measure offline'], ['Ship with monitoring'], ['Back to production']),
      ],
      mc(
        'q7',
        'What is the purpose of the loop between production monitoring and the offline evaluation set?',
        ['Every real failure becomes a permanent test, so fixes are measurable and the same problem cannot silently return', 'The set grows to match reality, and improvements accumulate.'],
        [
          ['To create more dashboards for management', 'Dashboards are a means, not the purpose.'],
          ['To avoid ever changing the system', 'The loop exists to make change safe, not to prevent it.'],
          ['To replace offline evaluation entirely', 'The two reinforce each other.'],
        ],
      ),
    ),
  ],
  summary: [
    'Offline sets catch regressions, and production evaluation catches reality: new questions, changing documents and unexpected failures.',
    'Log a full trace per request (question, rewritten query, chunk ids and scores, prompt and model versions, answer, tokens, latency) so any single answer can be reconstructed.',
    'Use free signals (thumbs, rephrases, edits, escalations, low retrieval scores) and judge a small random plus flagged sample of live traffic.',
    'Alert on silent failures, especially index freshness, and ship changes through shadow mode or A/B with one-step rollback. Feed every real failure back into the evaluation set.',
  ],
  goDeeper: [OBSERVABILITY, DEEPEVAL, FEEDBACK],
})
