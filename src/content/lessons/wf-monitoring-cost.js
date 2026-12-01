import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const OBSERVABILITY = { label: 'Observability in Generative AI (Microsoft Foundry)', url: 'https://learn.microsoft.com/en-us/azure/foundry/concepts/observability' }
const GATEWAY = { label: 'AI gateway capabilities in Azure API Management', url: 'https://learn.microsoft.com/en-us/azure/api-management/genai-gateway-capabilities' }
const TEMPORAL = { label: 'Temporal: durable execution documentation', url: 'https://docs.temporal.io/' }

export default lesson({
  id: 'wf-monitoring-cost',
  title: 'Monitoring and cost control',
  module: 'agents',
  topic: 'workflow-automation',
  minutes: 8,
  pieces: [
    piece(
      'Know the unit economics',
      [
        P('Before monitoring anything, know your **cost per run**, measured rather than estimated. Add up the model calls, the tool calls and the retries for a real run, then multiply by your volume. This single number tells you whether the automation is viable, which step to optimise, and what a runaway would cost.'),
        CODE('cost_per_run = sum(step.tokens_in * price_in + step.tokens_out * price_out\n                   for step in run.steps)   # logged per step'),
        NOTE('Record cost **per step**, not just per run. The distribution is always lopsided, and the biggest step is rarely the one people guess.'),
      ],
      predict(
        'q1',
        'A run costs $0.08 and runs 12,000 times a day. What does this print for the daily and monthly cost (30 days)?',
        'per_run, runs = 0.08, 12_000\ndaily = per_run * runs\nprint(round(daily, 2), round(daily * 30, 2))',
        ['960.0 28800.0', 'Nearly a thousand a day and almost $29,000 a month. Eight cents a run sounds trivial until it is multiplied by the volume.'],
        [
          ['96.0 2880.0', 'Twelve thousand runs at eight cents is $960.'],
          ['960.0 960.0', 'The monthly figure is thirty times the daily one.'],
          ['0.08 2.4', 'Those are per-run figures.'],
        ],
        { py: true },
      ),
      { goDeeper: [OBSERVABILITY] },
    ),
    piece(
      'What to log, per step',
      [
        P('Log one record per step, tied to a **run id**, so any run can be reconstructed and any metric can be sliced. This is the same discipline as the agent trace, applied to workflows.'),
        TABLE(
          ['Field', 'Used for'],
          ['run_id, step name, attempt number', 'Reconstructing the run, and spotting retries'],
          ['input and output sizes (tokens)', 'Cost attribution'],
          ['model and prompt version', 'Explaining a change in behaviour'],
          ['latency', 'Finding the slow step'],
          ['outcome: ok, retried, failed, escalated', 'Success and intervention rates'],
          ['cost', 'Per-step economics'],
          ['the decision or label produced', 'Quality analysis later'],
        ),
      ],
      mc(
        'q2',
        'Why log the prompt version with every step?',
        ['So a change in behaviour or cost can be attributed to a specific prompt change rather than guessed at', 'Prompts are code, and their versions explain shifts.'],
        [
          ['To make the logs larger', 'Size is not a goal.'],
          ['Because providers require it', 'They do not.'],
          ['To let the model read its own history', 'Logs are for you, not for the model.'],
        ],
      ),
    ),
    piece(
      'The four dashboards worth having',
      [
        P('Monitor four things, and resist the urge to build more until these are used.'),
        TABLE(
          ['Dashboard', 'Shows', 'Acts on'],
          ['Volume and outcomes', 'Runs started, completed, failed, escalated', 'Is it working, and is the backlog clearing?'],
          ['Cost', 'Cost per run and per step, and the daily total', 'Which step to optimise, and whether spend is sane'],
          ['Latency', 'End to end, and per step', 'Where the time goes'],
          ['Quality', 'Intervention rate, rejection rate, sampled scores', 'Is the output actually good?'],
        ),
        P('The fourth is the one most teams omit, and the one that matters most. Volume, cost and latency can all look perfect while the output is quietly wrong.'),
      ],
      mc(
        'q3',
        'Your automation shows healthy volume, cost and latency. What could still be badly wrong?',
        ['The quality: it may be producing wrong output efficiently, which only an intervention rate or sampled review would reveal', 'Operational health is not output correctness.'],
        [
          ['Nothing: three green dashboards are sufficient', 'They say nothing about whether the answers are right.'],
          ['The logs are too detailed', 'Detail helps.'],
          ['The model is too fast', 'Speed is not a defect.'],
        ],
      ),
    ),
    piece(
      'Alert on what hurts',
      [
        P('Alerts should fire on things that need a person **today**. Two categories: **broken** (failures, backlog, dependencies) and **expensive or wrong** (spend, escalations, quality). Each needs a threshold you chose deliberately, and a cheap one is often "more than usual", measured against a rolling baseline.'),
        TABLE(
          ['Alert', 'Catches'],
          ['Failure rate above a threshold', 'A dependency or prompt that broke'],
          ['Queue depth growing', 'Work arriving faster than it is processed'],
          ['Spend above the daily budget', 'A loop, a retry storm, or a volume surge'],
          ['Escalation rate jumping', 'Inputs the automation no longer handles'],
          ['Retry rate jumping', 'A flaky dependency, before it fails outright'],
          ['Zero runs when runs are expected', 'A trigger that silently stopped'],
        ),
        NOTE('That last one is the most-missed alert in automation. A trigger that stops firing produces no errors at all, and nobody notices until someone asks why nothing has been processed for a week.'),
      ],
      mc(
        'q4',
        'Which failure would produce no errors and no alerts in a typical setup?',
        ['A trigger that silently stopped firing, so no runs start and nothing fails', 'Absence of work is invisible unless you alert on it.'],
        [
          ['A model returning invalid JSON', 'That shows up as validation failures.'],
          ['An API returning 503', 'That shows up as retries and failures.'],
          ['A queue backing up', 'That shows up as queue depth.'],
        ],
      ),
    ),
    piece(
      'Controls that bound the spend',
      [
        P('Monitoring tells you about a problem; **controls** prevent it. Put hard limits in place so a bug cannot produce an unbounded bill.'),
        TABLE(
          ['Control', 'Effect'],
          ['Per-run cost cap', 'One pathological run cannot run away'],
          ['Daily budget with automatic pause', 'A bad deployment cannot spend a month\'s budget overnight'],
          ['Per-tenant or per-user quota', 'One customer cannot consume everything'],
          ['Concurrency cap', 'Bounds the rate of spend, and protects dependencies'],
          ['An AI gateway in front of the models', 'Central quotas, keys, routing and usage reporting'],
        ),
        CODE('if run.cost_usd > MAX_RUN_COST:\n    return stop(run, reason="run cost cap")\nif today.spend_usd > DAILY_BUDGET:\n    pause_queue(reason="daily budget reached")   # alert, do not silently drop'),
      ],
      predict(
        'q5',
        'A bug makes each run retry its model step 5 times instead of once, at $0.08 a run normally. What does this print for the new cost per run and the daily cost at 12,000 runs?',
        'base, multiplier, runs = 0.08, 5, 12_000\nnew = base * multiplier\nprint(round(new, 2), round(new * runs, 2))',
        ['0.4 4800.0', 'Forty cents a run and $4,800 a day, five times the budget, from one bug in a retry policy. A daily budget with an automatic pause turns that into a contained incident.'],
        [
          ['0.08 960.0', 'Those are the costs before the bug.'],
          ['0.4 960.0', 'The daily cost rises with the per-run cost.'],
          ['0.016 192.0', 'Five retries multiply the cost rather than dividing it.'],
        ],
        { py: true },
      ),
      { goDeeper: [GATEWAY] },
    ),
    piece(
      'Where the savings actually are',
      [
        P('When the bill is too high, optimise in this order. The first three usually find most of the saving, and none of them requires a worse product.'),
        FLOW(['Attribute cost per step', 'find the big one'], ['Use a smaller model where judgement is not needed'], ['Shrink inputs: smaller results, trimmed context'], ['Cache repeated work'], ['Remove steps that do not earn their place']),
        TABLE(
          ['Lever', 'Typical effect'],
          ['A small model for routing and extraction', 'Often the largest single saving'],
          ['Smaller tool results and trimmed history', 'Large, because they recur every step'],
          ['Caching stable lookups and repeated questions', 'Large for skewed traffic'],
          ['Fewer model calls in the chain', 'Direct and permanent'],
          ['Prompt caching, where the provider offers it', 'Useful for a long fixed prefix'],
        ),
      ],
      mc(
        'q6',
        'Your cost attribution shows one extraction step is 70% of the bill, running on a large model. What is the first thing to try?',
        ['A smaller model for that step, measured against the same test set to confirm quality holds', 'The biggest step on the largest model is the obvious first experiment.'],
        [
          ['Reduce the number of runs by turning off the feature', 'That removes the value rather than the waste.'],
          ['Optimise the cheapest step first', 'It cannot yield much.'],
          ['Increase the retry limit', 'That would raise the cost.'],
        ],
      ),
    ),
    piece(
      'Close the loop, again',
      [
        P('The same loop that ends the RAG evaluation topic applies here. A production signal (a failure, an escalation, a cost spike) becomes an **investigation using the trace**, then a **test case**, then a fix, shipped with monitoring that would catch its return. Automations that run this loop get steadily cheaper and better. Those that do not drift until someone switches them off.'),
        FLOW(['Signal from production'], ['Investigate the trace'], ['Add a test case'], ['Fix and measure'], ['Ship with monitoring']),
      ],
      mc(
        'q7',
        'What should happen after you diagnose and fix a production failure in a workflow?',
        ['Add it as a test case and make sure a monitor would catch its return, so the fix is permanent and verifiable', 'Otherwise the same failure returns after the next change.'],
        [
          ['Nothing further: the fix is deployed', 'Without a test, the next change can reintroduce it.'],
          ['Delete the failing input from the logs', 'That destroys the evidence you need.'],
          ['Disable the alert that fired', 'The alert worked, which is why you found it.'],
        ],
      ),
      { goDeeper: [TEMPORAL] },
    ),
  ],
  summary: [
    'Measure cost per run and per step, then multiply by volume, because small per-run figures become large monthly ones.',
    'Log one record per step tied to a run id, including sizes, model and prompt versions, latency, outcome and cost.',
    'Monitor volume and outcomes, cost, latency and quality, and alert on failures, backlog, spend, escalations, retries and the silent case of no runs at all.',
    'Enforce per-run caps, daily budgets with a pause, per-tenant quotas and concurrency limits, optimise from the biggest attributed step down, and feed every production failure back into a test.',
  ],
  goDeeper: [OBSERVABILITY, GATEWAY, TEMPORAL],
})
