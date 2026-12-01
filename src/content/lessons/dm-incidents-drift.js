import { CODE, FLOW, NOTE, P, TABLE, arrange, lesson, mc, piece, predict } from '../kit.js'

const OBS = { label: 'Observability in Generative AI (Microsoft Foundry)', url: 'https://learn.microsoft.com/en-us/azure/foundry/concepts/observability' }
const NIST = { label: 'NIST AI Risk Management Framework', url: 'https://www.nist.gov/itl/ai-risk-management-framework' }
const ARCH = { label: 'Azure AI and machine learning architecture centre', url: 'https://learn.microsoft.com/en-us/azure/architecture/ai-ml/ai-overview' }

export default lesson({
  id: 'dm-incidents-drift',
  title: 'Incidents, rollback and drift',
  module: 'cloud',
  topic: 'deploy-monitor',
  minutes: 8,
  pieces: [
    piece(
      'The AI incident nobody pages for',
      [
        P('Ordinary incidents announce themselves: errors, timeouts, a failed deployment. AI systems have a second class of incident that produces **no errors at all**. The system is up, fast and within budget, and the answers are wrong. That class needs its own detection, its own response and its own definition of severity.'),
        TABLE(
          ['Loud incident', 'Quiet incident'],
          ['Errors, 5xx, timeouts', 'Confidently wrong answers'],
          ['Throttling and failures', 'Stale answers from a stopped indexer'],
          ['A failed deployment', 'A prompt change that degraded quality'],
          ['Obvious, paged, fixed', 'Found weeks later, by a user'],
        ),
        NOTE('Write quiet incidents into your severity definitions explicitly. "The assistant is confidently wrong about refund policy" should be a declarable incident, with the same response path as an outage.'),
      ],
      mc(
        'q1',
        'Why do AI systems need an incident class that produces no errors?',
        ['The system can be up, fast and within budget while the answers are wrong, which ordinary alerting cannot see', 'Quality failures are silent to infrastructure monitoring.'],
        [
          ['Because errors are impossible in AI systems', 'They happen too.'],
          ['Because quality cannot be measured', 'It can, which is how these are detected.'],
          ['Because users never notice', 'They do, which is usually how it is found.'],
        ],
      ),
      { goDeeper: [OBS] },
    ),
    piece(
      'Detect before the user does',
      [
        P('Each quiet failure has a leading indicator, and they are the metrics from the observability lesson. The point of listing them again here is the mapping: **this signal means that incident**.'),
        TABLE(
          ['Signal', 'Likely incident'],
          ['Index freshness rising', 'Ingestion stopped: stale answers'],
          ['Top retrieval score falling', 'An index or embedding problem, or a content gap'],
          ['"Not found" rate jumping up', 'Retrieval or ingestion broken'],
          ['"Not found" rate dropping sharply', 'Refusal behaviour lost: it may be guessing'],
          ['Sampled faithfulness falling', 'Quality drift, or a prompt or model change'],
          ['Rephrase or escalation rate rising', 'Users are not getting answers'],
          ['Tokens per request jumping', 'A prompt or context change, with cost consequences'],
        ),
        P('The fourth row is counter-intuitive and worth remembering: a **falling** refusal rate can be worse than a rising one, because the system may have stopped admitting when it does not know.'),
      ],
      mc(
        'q2',
        'Your "not found" rate halves overnight with no content added. What should you suspect?',
        ['That refusal behaviour was lost, perhaps by a prompt change, so the system is now guessing instead of declining', 'Fewer refusals without more content means more invention.'],
        [
          ['That retrieval improved dramatically', 'Unlikely without a change, and worth verifying.'],
          ['That users asked easier questions', 'A sharp overnight change points at the system.'],
          ['Nothing: fewer refusals is always good', 'It can mean the system stopped being honest.'],
        ],
      ),
    ),
    piece(
      'Respond: contain, then diagnose',
      [
        P('The order matters under pressure. **Contain first**: reduce the harm. **Then diagnose** with traces, with the system in a safe state. Containment options for an AI system are specific, and the first one is the cheapest thing you will ever build.'),
        FLOW(['Detect'], ['Contain', 'flag off, or roll back'], ['Diagnose', 'traces and release records'], ['Fix and gate'], ['Add an evaluation case and a monitor']),
        TABLE(
          ['Containment', 'When'],
          ['Turn the AI path off by a feature flag', 'Anything serious: fall back to a human or a simpler flow'],
          ['Roll back the release as a unit', 'The change is identifiable'],
          ['Repoint the deployment to the previous model version', 'A model upgrade is implicated'],
          ['Switch to the previous index version', 'An ingestion or chunking change is implicated'],
          ['Tighten a gate: require approval for all actions', 'An agent is misbehaving but still useful'],
          ['Reduce scope: disable one tool or one topic', 'The failure is localised'],
        ),
      ],
      arrange(
        'q3',
        'Put the steps of responding to a quality incident in order.',
        [
          [0, 'Detect it, from a monitor or a report'],
          [0, 'Contain it: turn off the path or roll back'],
          [0, 'Diagnose with traces and the release record'],
          [0, 'Fix, and verify through the evaluation gate'],
          [0, 'Add the case to the evaluation set and a monitor for its return'],
        ],
        {
          solution: 'Detect, contain, diagnose, fix and gate, then add a case and a monitor',
          correct: 'Yes. Containment comes before diagnosis, because users are affected while you investigate, and the final step is what stops it recurring silently.',
          wrong: 'Contain before diagnosing: the harm continues while you investigate. And finish by making the failure permanently detectable.',
        },
      ),
    ),
    piece(
      'Rolling back the right thing',
      [
        P('The versioning lesson established that behaviour comes from four things. Under incident pressure that becomes a practical question: **which of the four do I revert?** The release record answers it, which is why keeping one pays for itself the first time.'),
        TABLE(
          ['Evidence', 'Roll back'],
          ['Started exactly at a deployment', 'The release, as a unit'],
          ['Started with no deployment, traces show a new model version', 'The deployment\'s model version'],
          ['Started after an ingestion run', 'The index version'],
          ['Gradual, over weeks', 'Nothing: this is drift, not a change'],
          ['Only one feature affected', 'That feature\'s flag or prompt'],
        ),
        CODE('# the question a release record answers in seconds\ndiff release 2026-05-14.3 2026-05-12.1\n  prompts: answer.v7 <- answer.v6\n  model:   version B  <- version A\n  index:   docs_v4    <- docs_v4   (unchanged)'),
      ],
      mc(
        'q4',
        'Behaviour changed gradually over three weeks with no deployments. Is rollback the answer?',
        ['No: a gradual change with no deployment is drift, and rollback has nothing to revert to', 'Drift needs a different response from a regression.'],
        [
          ['Yes: roll back to a release from a month ago', 'Nothing changed in the releases, so that would revert nothing relevant.'],
          ['Yes: roll back the index', 'Only if an ingestion change is implicated, which gradual drift does not suggest.'],
          ['Yes: always roll back first', 'Containment may still apply, and rollback is not the fix.'],
        ],
      ),
    ),
    piece(
      'Drift: the slow kind of wrong',
      [
        P('**Drift** is quality declining without anything in your system changing, because the **world** changed. It is the counterpart of the data drift you met in the machine learning module, and it has AI-specific sources.'),
        TABLE(
          ['Drift source', 'Example'],
          ['Question drift', 'Users start asking about a new product the corpus does not cover'],
          ['Content drift', 'Documents change in style or structure, so chunking suits them less'],
          ['Coverage gaps', 'The business expanded and the documentation did not'],
          ['Expectation drift', 'Users ask more of the assistant as they trust it more'],
          ['Model drift', 'A provider updates a model behind an unpinned deployment'],
          ['Judge drift', 'Your measuring instrument changed, so only the numbers moved'],
        ),
        NOTE('Always check judge drift first when metrics move without a cause. It is the cheapest explanation to rule out, and surprisingly often the right one.'),
      ],
      predict(
        'q5',
        'Sampled faithfulness falls by 0.015 a month from 0.91. What does this print for the value after 6 months, and after 12?',
        'start, drop = 0.91, 0.015\nprint(round(start - drop * 6, 3), round(start - drop * 12, 3))',
        ['0.82 0.73', 'Imperceptible month to month, and a fall from 0.91 to 0.73 in a year. Drift is only visible against a baseline, which is why the measurement has to be continuous.'],
        [
          ['0.895 0.88', 'The monthly drop accumulates over the whole period.'],
          ['0.91 0.91', 'The score is falling.'],
          ['0.09 0.18', 'Those are the total drops, not the resulting scores.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Managing drift deliberately',
      [
        P('Drift is not an incident to fix once: it is a **maintenance obligation**. Treat it as routine work with a rhythm, and it stays manageable. Ignore it and the system quietly becomes worse than the day it launched.'),
        FLOW(['Monitor continuously', 'sampled quality, retrieval scores, refusal rate'], ['Review monthly', 'trends, new question types'], ['Refresh the evaluation set', 'add recent real questions'], ['Close coverage gaps', 'new content, new chunking'], ['Re-evaluate the model choice', 'the baseline has moved']),
        TABLE(
          ['Rhythm', 'Activity'],
          ['Continuous', 'Sampled quality scoring and leading indicators'],
          ['Monthly', 'Review trends, read a sample of failures, add cases to the set'],
          ['Quarterly', 'Re-run the model comparison; base models improve'],
          ['On a content change', 'Re-check chunking and retrieval on the new material'],
          ['On a deprecation notice', 'Rehearse and schedule the upgrade'],
        ),
      ],
      mc(
        'q6',
        'Why re-run the model comparison quarterly even if nothing in your system changed?',
        ['Base models improve, so your choice, including a custom or fine-tuned model, may no longer be the best option', 'The baseline moves even when you do not.'],
        [
          ['Because your model degrades over time', 'Weights do not change by themselves.'],
          ['Because prices always fall', 'They may, and that is not the main reason.'],
          ['Because evaluation sets expire', 'They should be refreshed, which is a separate activity.'],
        ],
      ),
    ),
    piece(
      'The post-incident step that actually matters',
      [
        P('Finish every incident the same way, and the system gets permanently better. Skip this step and the same failure returns with a different trigger. It is the loop that has closed every topic in this course, and it is the single most valuable habit in the module.'),
        TABLE(
          ['Step', 'Output'],
          ['Write what happened and why', 'A short record, not a blame exercise'],
          ['Add the failing case to the evaluation set', 'It is now checked on every release'],
          ['Add or adjust a monitor', 'It would be detected sooner next time'],
          ['Note what detection was missing', 'The gap, not just the bug'],
          ['Check whether the release record explained it', 'If not, improve the record'],
          ['Share it', 'Other teams have the same gap'],
        ),
        NOTE('If the incident was found by a user rather than a monitor, the most important output is not the fix: it is the monitor you did not have.'),
      ],
      mc(
        'q7',
        'An incident was found by a user, not a monitor. What is the most important output of the review?',
        ['The monitor that was missing, so the next occurrence is detected by the system rather than by a user', 'The detection gap is the deeper defect.'],
        [
          ['The code fix', 'Necessary, and it does not prevent the next silent failure.'],
          ['An apology to the user', 'Appropriate, and not an engineering output.'],
          ['A note that users are vigilant', 'Not a control.'],
        ],
      ),
      { goDeeper: [NIST, ARCH] },
    ),
  ],
  summary: [
    'AI systems have a second class of incident that produces no errors: the system is healthy and the answers are wrong. Define it as declarable, with leading indicators mapped to causes.',
    'Contain before diagnosing, with a feature flag, a release rollback, a model version repoint, an index switch or a tightened gate.',
    'Use the release record to decide which of code, prompts, model version or index to revert, and recognise that gradual change with no deployment is drift, not a regression.',
    'Manage drift as routine maintenance with a continuous, monthly and quarterly rhythm, and finish every incident by adding an evaluation case and the monitor that was missing.',
  ],
  goDeeper: [OBS, NIST, ARCH],
})
