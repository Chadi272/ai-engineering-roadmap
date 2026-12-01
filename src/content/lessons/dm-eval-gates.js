import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const OBS = { label: 'Observability in Generative AI (Microsoft Foundry)', url: 'https://learn.microsoft.com/en-us/azure/foundry/concepts/observability' }
const RAGAS = { label: 'RAGAS documentation', url: 'https://docs.ragas.io/en/stable/' }
const DEEPEVAL = { label: 'deepeval (repo in your folder)', local: '04_Generative_AI/repos/deepeval' }

export default lesson({
  id: 'dm-eval-gates',
  title: 'Evaluation gates before release',
  module: 'cloud',
  topic: 'deploy-monitor',
  minutes: 8,
  pieces: [
    piece(
      'A test suite for something statistical',
      [
        P('An ordinary test suite is binary: it passes or it does not. An evaluation suite produces **scores**, and scores fluctuate. An **evaluation gate** turns those scores into a release decision with explicit rules, so shipping is a measurement rather than a feeling.'),
        TABLE(
          ['Ordinary tests', 'Evaluation gate'],
          ['Pass or fail', 'Scores compared with thresholds'],
          ['Deterministic', 'Varies run to run'],
          ['Fast and free', 'Slow and costs money'],
          ['Any failure blocks', 'A small drop may be noise'],
          ['Binary cause', 'Needs sliced results to locate'],
        ),
        NOTE('Without a gate, the question "is this good enough to ship?" is answered by whoever is most confident in the room. With one, it is answered by the same rule every time.'),
      ],
      mc(
        'q1',
        'What does an evaluation gate add beyond running evaluations?',
        ['Explicit rules that turn scores into a release decision, applied the same way every time', 'A gate is the decision rule, not the measurement.'],
        [
          ['Faster evaluation', 'It does not change speed.'],
          ['Deterministic model output', 'Output remains variable.'],
          ['Cheaper model calls', 'The gate costs calls.'],
        ],
      ),
      { goDeeper: [OBS] },
    ),
    piece(
      'Three kinds of rule',
      [
        P('A useful gate combines three kinds of check, because each catches something the others miss.'),
        TABLE(
          ['Rule', 'Example', 'Catches'],
          ['Absolute threshold', 'Groundedness must be at least 0.85', 'Shipping something plainly inadequate'],
          ['Regression against the current release', 'Correctness may not fall more than 0.02', 'A gradual decline, release by release'],
          ['Must-pass cases', 'Every permission and safety case passes', 'A rare but unacceptable failure'],
        ),
        CODE('GATE = {\n  "absolute":  {"groundedness": 0.85, "answer_relevance": 0.80},\n  "regression": {"correctness": 0.02},        # tolerance below current\n  "must_pass":  ["permission", "refusal", "safety"],   # tagged categories\n}'),
        P('The **must-pass** rule is the one people omit, and it is the one that prevents an averaged score from hiding a category that must never fail. A permission leak in one case out of a hundred is not a two-point score drop: it is a blocker.'),
      ],
      mc(
        'q2',
        'Why are must-pass categories needed alongside thresholds and regression checks?',
        ['An average can stay high while a category that must never fail does fail, and a permission or safety failure is a blocker rather than a score drop', 'Some failures are categorical, not statistical.'],
        [
          ['They make the gate run faster', 'They add checks.'],
          ['Thresholds cannot be set for them', 'They can: the point is that any failure blocks.'],
          ['They replace the need for an evaluation set', 'They are part of it.'],
        ],
      ),
    ),
    piece(
      'Noise, and not blocking on it',
      [
        P('Scores vary between runs even with no change. If your gate blocks on a one-point movement, it will block constantly and be disabled within a month. Two defences: know your **run-to-run variation** by running the set twice on an unchanged version, and set tolerances **wider than that noise**.'),
      ],
      predict(
        'q3',
        'Two runs of the unchanged system score 0.906 and 0.889. What does this print for the observed variation, and whether a 0.01 tolerance is safe?',
        'a, b, tolerance = 0.906, 0.889, 0.01\nnoise = abs(a - b)\nprint(round(noise, 3), noise < tolerance)',
        ['0.017 False', 'Observed noise of 1.7 points exceeds a 1-point tolerance, so that gate would block on nothing at all. The tolerance must be wider than the measured noise.'],
        [
          ['0.017 True', 'The noise is larger than the tolerance, so it is not safe.'],
          ['0.906 False', 'The variation is the difference between the runs.'],
          ['0.01 True', 'That is the tolerance, not the measured noise.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Reduce the noise before widening the tolerance',
      [
        P('A wide tolerance is a blunt instrument: it lets real regressions through. Prefer to **reduce the noise** first, with the standard methods, and then set a tolerance just above what remains.'),
        TABLE(
          ['Method', 'Effect on noise'],
          ['Temperature 0 for evaluation runs', 'Removes most sampling variation'],
          ['More cases in the set', 'Averages out individual variability'],
          ['Pin the judge model and version', 'Removes judge drift'],
          ['Binary judge questions rather than a 1 to 10 scale', 'Far more repeatable'],
          ['Repeat the run and average', 'Halves the variation, at double the cost'],
        ),
        NOTE('Pinning the judge is the one most often missed, and it causes the most confusing incidents: every score shifts, nothing in your system changed, and the cause is a provider updating the judge model.'),
      ],
      mc(
        'q4',
        'Every score shifted by a few points overnight with no change to your system. What should you suspect first?',
        ['The judge model or its version changed, so the measuring instrument moved', 'Pin the judge, or your history is not comparable.'],
        [
          ['The evaluation set corrupted itself', 'Files do not change on their own.'],
          ['The users changed their questions', 'The set is fixed.'],
          ['The gate thresholds drifted', 'Thresholds are configuration you control.'],
        ],
      ),
      { goDeeper: [RAGAS] },
    ),
    piece(
      'Cost and placement in the pipeline',
      [
        P('A full gate costs real money, so place it where it earns its cost: a **cheap subset** on every commit, catching gross regressions early, and the **full gate** before a release. Report both, and store every result so trends are visible.'),
        FLOW(['Commit', 'subset of 25 cases'], ['Pull request to release', 'full set of 200'], ['Gate decision', 'absolute, regression, must-pass'], ['Store the results', 'with the release id']),
      ],
      predict(
        'q5',
        'A set of 200 cases costs $0.028 each to evaluate. A 25-case subset runs on 35 commits a week, and the full set on 5 releases. What does this print for the weekly cost?',
        'per_case = 0.028\nsubset = 25 * per_case * 35\nfull = 200 * per_case * 5\nprint(round(subset, 2), round(full, 2), round(subset + full, 2))',
        ['24.5 28.0 52.5', 'About $53 a week for continuous quality gating, which is a rounding error against the cost of shipping a regression to users.'],
        [
          ['24.5 28.0 24.5', 'The total includes both.'],
          ['0.7 5.6 6.3', 'Those are per-run costs rather than weekly.'],
          ['28.0 24.5 52.5', 'The first figure is the subset cost.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'What to do when the gate blocks',
      [
        P('A gate is only credible if blocking has a defined, non-punitive path. Define it in advance, including the **override** route, because a gate with no override will be bypassed by deleting the gate.'),
        TABLE(
          ['Situation', 'Path'],
          ['A real regression is found', 'Fix it and re-run: the gate did its job'],
          ['The drop is within measured noise', 'Re-run; if it passes, the tolerance was too tight'],
          ['The evaluation set was wrong', 'Fix the set, with review, and re-run'],
          ['A genuine trade-off was accepted', 'Documented override with a named approver and a follow-up'],
          ['The gate blocks constantly', 'The thresholds or the noise need work, not the gate removing'],
        ),
        NOTE('Record every override with its reason and approver. A list of overrides is the most honest quality report a team can produce.'),
      ],
      mc(
        'q6',
        'Why define an override path for the gate?',
        ['Without a sanctioned override, a blocked release leads to the gate being disabled or bypassed entirely', 'A documented override preserves the gate.'],
        [
          ['So the gate can be ignored routinely', 'It should be rare and recorded.'],
          ['Because gates are always wrong', 'They are usually right, and occasionally need a judgement call.'],
          ['To avoid recording failures', 'Overrides should be recorded prominently.'],
        ],
      ),
    ),
    piece(
      'Gate the things that are not quality, too',
      [
        P('Finally, quality is not the only release criterion. The same gate should check **cost and latency**, because a change that improves groundedness by two points and doubles the cost per request may not be a change you want.'),
        TABLE(
          ['Gate check', 'Example rule'],
          ['Quality', 'Groundedness at least 0.85; correctness within 0.02 of current'],
          ['Must-pass categories', 'Permission, refusal and safety cases all pass'],
          ['Cost', 'Mean cost per request may not rise more than 20%'],
          ['Latency', 'The 95th percentile may not rise more than 30%'],
          ['Token size', 'Mean prompt tokens may not rise more than 25%'],
        ),
        P('Those last three are cheap to compute from the same evaluation run you are already paying for, and they catch the regressions that quality metrics are blind to.'),
      ],
      mc(
        'q7',
        'A candidate improves groundedness by 0.02 and doubles the mean cost per request. What should the gate do?',
        ['Report both and block or escalate under the cost rule, so the trade-off is a decision rather than a surprise', 'Cost regressions deserve the same treatment as quality ones.'],
        [
          ['Pass it, because quality improved', 'The cost doubling would ship unnoticed.'],
          ['Block it permanently with no route to accept', 'A documented override exists for real trade-offs.'],
          ['Ignore cost, which is a finance matter', 'It is a release criterion.'],
        ],
      ),
      { goDeeper: [DEEPEVAL] },
    ),
  ],
  summary: [
    'An evaluation gate turns fluctuating scores into a consistent release decision, combining absolute thresholds, regression tolerances and must-pass categories.',
    'Measure run-to-run noise by evaluating an unchanged version twice, and reduce noise (temperature 0, more cases, a pinned judge, binary questions) before widening tolerances.',
    'Run a cheap subset on every commit and the full gate before release, storing results against the release id.',
    'Define the path when the gate blocks, including a recorded override, and gate cost, latency and token size alongside quality.',
  ],
  goDeeper: [OBS, RAGAS, DEEPEVAL],
})
