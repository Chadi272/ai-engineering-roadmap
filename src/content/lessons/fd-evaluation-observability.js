import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const OBS = { label: 'Observability in Generative AI (Microsoft Foundry)', url: 'https://learn.microsoft.com/en-us/azure/foundry/concepts/observability' }
const FOUNDRY = { label: 'Microsoft Foundry documentation', url: 'https://learn.microsoft.com/en-us/azure/foundry/' }
const DEEPEVAL = { label: 'deepeval (repo in your folder)', local: '04_Generative_AI/repos/deepeval' }

export default lesson({
  id: 'fd-evaluation-observability',
  title: 'Evaluation and observability',
  module: 'cloud',
  topic: 'foundry',
  minutes: 8,
  pieces: [
    piece(
      'Platform evaluation, and what it is for',
      [
        P('The platform provides **evaluation** tooling: you supply a dataset of inputs (with expected answers or source context where relevant), choose evaluators, and run them against a model or application version, getting scored results you can compare. It is the discipline from the RAG evaluation topic, with the plumbing managed and the results stored where a team can see them.'),
        FLOW(['An evaluation dataset'], ['Choose evaluators'], ['Run against a version'], ['Scored results, stored'], ['Compare versions over time']),
        TABLE(
          ['Evaluator family', 'Measures', 'Corresponds to'],
          ['Groundedness', 'Whether the answer is supported by the context', 'Faithfulness'],
          ['Relevance', 'Whether the answer addresses the question', 'Answer relevance'],
          ['Retrieval quality', 'Whether the right context was retrieved', 'Context relevance and recall'],
          ['Similarity or exact match', 'Agreement with a reference answer', 'Correctness'],
          ['Safety and content risk', 'Harmful content in the output', 'Content filtering concerns'],
          ['Custom evaluators', 'Your own criteria, in code or by a judge', 'Your product rules'],
        ),
        NOTE('Evaluator names and availability change. What matters is that they map onto the metrics you already understand, and that custom evaluators exist for the rules only you know.'),
      ],
      mc(
        'q1',
        'A platform groundedness evaluator corresponds to which metric from the RAG evaluation topic?',
        ['Faithfulness: whether the answer is supported by the retrieved context', 'Same idea, managed tooling.'],
        [
          ['Recall@k', 'That is retrieval quality, measured separately.'],
          ['Perplexity', 'A language-modelling measure, not used here.'],
          ['Latency', 'A performance measure.'],
        ],
      ),
      { goDeeper: [OBS] },
    ),
    piece(
      'Managed evaluation does not supply the dataset',
      [
        P('The tooling runs evaluators. It does not know what your users ask, what a good answer looks like, or which edge cases matter. **The dataset remains the asset**, and everything from the evaluation-dataset lesson applies: real questions, expected answers, expected sources, tagged categories, unanswerable cases, adversarial cases, and permission cases.'),
        TABLE(
          ['The platform gives', 'You must supply'],
          ['Evaluators and scoring', 'The questions and what counts as right'],
          ['Runs, storage and comparison', 'The categories worth measuring separately'],
          ['Judge-based evaluation', 'Validation that the judge agrees with you'],
          ['Dashboards', 'The decision about what is good enough'],
        ),
        NOTE('Generated evaluation questions are a reasonable way to start, and a set built only from generated questions flatters your system, because each question is phrased like the document that answers it.'),
      ],
      mc(
        'q2',
        'Why does managed evaluation tooling not reduce the importance of your own dataset?',
        ['The tooling scores answers; only your dataset defines which questions matter and what a correct answer is', 'The judgement is in the data, not the runner.'],
        [
          ['It does: the platform generates a complete dataset for you', 'Generated questions are a starting point, not a substitute.'],
          ['Datasets are only needed for fine-tuning', 'They are needed for any evaluation.'],
          ['Evaluators infer the right answers automatically', 'They score against what you supply.'],
        ],
      ),
    ),
    piece(
      'Tracing, and the standard it uses',
      [
        P('For observability, the platform supports **tracing** built on **OpenTelemetry**, which means AI traces sit in the same system as the rest of your application telemetry rather than in a separate silo. A trace records the **spans** of a request: the retrieval call, each model call, each tool call, with timings, token counts and the prompt and model versions.'),
        CODE('# conceptually, one trace per request\nspan: handle_request        (2.4 s, user=u_481)\n  span: rewrite_query       (0.3 s, 120 tokens)\n  span: search              (0.2 s, 8 chunks, filter=groups)\n  span: rerank              (0.4 s, 8 -> 4)\n  span: generate            (1.4 s, in=3,100 out=280, model=..., prompt=v7)'),
        TABLE(
          ['Why a shared standard matters', 'Effect'],
          ['One trace across your app and the AI calls', 'The whole request in one place'],
          ['Existing tooling works', 'No separate observability stack to run'],
          ['Correlation with infrastructure metrics', 'A slow answer can be tied to a slow dependency'],
        ),
      ],
      mc(
        'q3',
        'What is the practical benefit of AI tracing using the same standard as the rest of your telemetry?',
        ['A single trace covers the whole request, from your application through retrieval and the model calls, in tooling you already run', 'No silo, and full-request diagnosis.'],
        [
          ['It reduces token cost', 'Tracing does not change token use.'],
          ['It removes the need for logging', 'Traces are how you log, in structured form.'],
          ['It evaluates quality automatically', 'Evaluation is separate.'],
        ],
      ),
    ),
    piece(
      'What to capture in a span',
      [
        P('A trace is only as useful as its contents. Capture enough to reconstruct the decision, and be deliberate about **sensitive content**: a prompt may contain personal data, so decide what is stored, for how long, and who may read it.'),
        TABLE(
          ['Capture', 'Why', 'Caution'],
          ['Model and version', 'Explaining behaviour changes', 'None'],
          ['Prompt version or template id', 'Attributing a change to a prompt', 'Store the id, not necessarily the filled prompt'],
          ['Token counts in and out', 'Cost attribution', 'None'],
          ['Retrieved chunk ids and scores', 'Telling retrieval failures from generation failures', 'Ids rather than full content'],
          ['Latency per span', 'Finding the slow step', 'None'],
          ['Outcome and finish reason', 'Truncation, refusal, filter block', 'None'],
          ['Prompt and answer content', 'Deep debugging', 'Personal data: sample, redact, limit retention'],
        ),
        NOTE('Storing chunk **ids** rather than chunk **text** gives you almost all the debugging value with a fraction of the privacy exposure.'),
      ],
      mc(
        'q4',
        'Why log retrieved chunk ids rather than their full text?',
        ['You keep the ability to tell a retrieval failure from a generation failure, with far less sensitive content stored', 'Nearly all the diagnostic value, much less exposure.'],
        [
          ['Ids are more accurate than text', 'Accuracy is not the issue.'],
          ['Text cannot be stored in a trace', 'It can, which is why the caution exists.'],
          ['Ids reduce token cost', 'Logging does not affect tokens.'],
        ],
      ),
    ),
    piece(
      'Evaluation in the pipeline, not in a notebook',
      [
        P('The point of managed evaluation is to make it **routine**. Run a cheap subset on every change, the full set before every release, and store the results so a regression is visible as a number rather than discovered by a user. This is the evaluation gate that the deployment topic develops.'),
        FLOW(['Change a prompt or model'], ['Cheap subset runs automatically'], ['Full set before release'], ['Compare with the previous version'], ['Release, or stop']),
        CODE('# a gate, conceptually\nresults = run_evaluation(version=candidate, dataset="eval/v12")\nif results.groundedness < 0.85 or results.correctness < baseline.correctness - 0.02:\n    fail("evaluation gate: regression")'),
      ],
      predict(
        'q5',
        'A candidate scores 0.83 groundedness against a threshold of 0.85, and 0.88 correctness against a baseline of 0.91 with a 0.02 tolerance. What does this print for whether each check passes?',
        'grounded, g_min = 0.83, 0.85\ncorrect, baseline, tol = 0.88, 0.91, 0.02\nprint(grounded >= g_min, correct >= baseline - tol)',
        ['False False', 'Both checks fail: groundedness is below the absolute threshold, and correctness is more than the tolerance below the baseline. The release is stopped by a number rather than by an opinion.'],
        [
          ['True True', 'Groundedness of 0.83 is below 0.85, and 0.88 is below 0.89.'],
          ['False True', 'The correctness tolerance allows 0.89, and the candidate scored 0.88.'],
          ['True False', 'Groundedness also fails its threshold.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Then keep measuring in production',
      [
        P('Finally, the loop from the production-evaluation lesson, now with platform support. Offline evaluation covers the questions you thought of; production brings the rest. Sample live traffic for judge-based scoring, collect the free signals, alert on the leading indicators, and feed every real failure back into the dataset.'),
        TABLE(
          ['Signal', 'Watch for'],
          ['Sampled groundedness and relevance', 'Quality drifting without a release'],
          ['Thumbs down and rephrase rate', 'Users not getting what they need'],
          ['Retrieval score distribution', 'A content gap or an index problem'],
          ['"Not found" rate', 'Ingestion stopped, or new topics appearing'],
          ['Cost and tokens per request', 'A prompt change consuming more'],
          ['Index freshness', 'The silent failure: stale answers, no errors'],
        ),
        NOTE('The habit that matters more than any tool: when something goes wrong in production, the fix is not finished until the case is in the evaluation dataset and a monitor would catch its return.'),
      ],
      mc(
        'q6',
        'When is the fix for a production quality failure actually complete?',
        ['When the case is in the evaluation dataset and a monitor would catch its return, as well as the behaviour being corrected', 'Otherwise the same failure returns after the next change.'],
        [
          ['When the code is deployed', 'Without a test, a later change can reintroduce it.'],
          ['When the user stops complaining', 'Silence is not evidence of correctness.'],
          ['When the trace has been read', 'Reading it is diagnosis, not completion.'],
        ],
      ),
      { goDeeper: [FOUNDRY, DEEPEVAL] },
    ),
  ],
  summary: [
    'Platform evaluation runs evaluators (groundedness, relevance, retrieval quality, similarity, safety, custom) against a dataset and stores comparable results.',
    'The dataset remains your asset: real questions, expected answers and sources, tagged categories, unanswerable, adversarial and permission cases.',
    'Tracing on a shared standard puts AI spans in the same trace as your application, capturing model and prompt versions, token counts, chunk ids, latency and outcome, with care over sensitive content.',
    'Make evaluation routine with a cheap subset on every change and a gate before release, then keep measuring in production and feed every failure back into the dataset.',
  ],
  goDeeper: [OBS, FOUNDRY, DEEPEVAL],
})
