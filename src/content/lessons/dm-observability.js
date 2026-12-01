import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const OBS = { label: 'Observability in Generative AI (Microsoft Foundry)', url: 'https://learn.microsoft.com/en-us/azure/foundry/concepts/observability' }
const OTEL = { label: 'OpenTelemetry documentation', url: 'https://opentelemetry.io/docs/' }
const ARCH = { label: 'Azure AI and machine learning architecture centre', url: 'https://learn.microsoft.com/en-us/azure/architecture/ai-ml/ai-overview' }

export default lesson({
  id: 'dm-observability',
  title: 'Logging, tracing and metrics',
  module: 'cloud',
  topic: 'deploy-monitor',
  minutes: 8,
  pieces: [
    piece(
      'Three different things, often confused',
      [
        P('These words are used loosely, and the distinction decides what you can answer. **Logs** are events: discrete records of something that happened. **Traces** connect the steps of one request into a tree, so you can see the whole journey. **Metrics** are aggregated numbers over time, which is what you alert on.'),
        TABLE(
          ['', 'Logs', 'Traces', 'Metrics'],
          ['Shape', 'Events', 'A tree of spans per request', 'Numbers over time'],
          ['Answers', '"What happened at 10:42?"', '"Why was this answer wrong?"', '"Is the system healthy now?"'],
          ['Volume', 'High', 'High, so often sampled', 'Low'],
          ['Retention', 'Days to weeks', 'Days, sampled longer', 'Months'],
          ['Alerts on', 'Rarely', 'No', 'Yes'],
        ),
        NOTE('For AI systems the **trace** is the most valuable of the three, because a wrong answer is almost never explicable from a single event.'),
      ],
      mc(
        'q1',
        'Which of the three best answers "why was this particular answer wrong?"',
        ['A trace, because it shows every step of that request: the query, what was retrieved, the prompt and the model call', 'Reconstructing the journey is what traces do.'],
        [
          ['A metric', 'Metrics are aggregates with no per-request detail.'],
          ['A log line', 'An isolated event rarely explains an answer.'],
          ['An alert', 'An alert tells you something is wrong, not why.'],
        ],
      ),
      { goDeeper: [OTEL] },
    ),
    piece(
      'The spans worth having',
      [
        P('For an AI request, these are the spans that make a trace diagnostic. Note that each boundary corresponds to a stage you can get wrong, which is exactly why it deserves a span.'),
        CODE('span handle_request  (2.3 s, release=2026-05-14.3, user=u_481)\n  span rewrite_query (0.3 s, in=140 out=22)\n  span retrieve      (0.2 s, k=8, filter=groups, top_score=0.71, ids=[...])\n  span rerank        (0.4 s, 8 -> 4)\n  span generate      (1.3 s, in=3100 out=280, model=..., prompt=answer.v7,\n                      finish=stop, filtered=false)\n  span validate      (0.01 s, schema=ok)'),
        TABLE(
          ['Span', 'The failure it localises'],
          ['rewrite_query', 'A follow-up question that lost its subject'],
          ['retrieve', 'The answer was never retrieved, or the filter was wrong'],
          ['rerank', 'The right chunk was found and buried'],
          ['generate', 'Ignored context, truncation, a filter block'],
          ['validate', 'Output that would have broken downstream code'],
          ['tool calls', 'Which tool, with what arguments, and what it returned'],
        ),
      ],
      mc(
        'q2',
        'Which span attribute most quickly separates a retrieval failure from a generation failure?',
        ['The retrieved chunk ids and the top score, because you can see whether the answer was available at all', 'If it was never retrieved, generation was never the problem.'],
        [
          ['The total request latency', 'Timing does not indicate correctness.'],
          ['The release id', 'Useful for when, not for which stage.'],
          ['The output token count', 'Length does not reveal the cause.'],
        ],
      ),
    ),
    piece(
      'Metrics worth alerting on',
      [
        P('Keep the list short and make every entry actionable. These are the ones that earn their place in an AI system, beyond the ordinary error rate and latency.'),
        TABLE(
          ['Metric', 'Alert when', 'Because'],
          ['Tokens per request (mean)', 'It rises sharply', 'A prompt or context change is consuming quota and money'],
          ['Cost per request', 'Above a threshold', 'Economics have changed'],
          ['429 and retry rate', 'Rising', 'You are at the capacity limit'],
          ['Top retrieval score (mean)', 'Falling', 'An index problem or a content gap'],
          ['"Not found" rate', 'Jumping either way', 'Ingestion broke, or refusal behaviour changed'],
          ['Age of newest indexed document', 'Rising', 'The silent failure: stale answers, no errors'],
          ['Filter or guardrail block rate', 'Jumping', 'A threshold change or a new traffic pattern'],
          ['Sampled faithfulness', 'Falling', 'Quality drift without a release'],
        ),
        NOTE('If you can have only three: tokens per request, index freshness and sampled faithfulness. They catch the expensive, the silent and the quiet-quality failures respectively.'),
      ],
      mc(
        'q3',
        'Which metric catches a failure that produces no errors at all?',
        ['The age of the newest indexed document, which rises when ingestion silently stops', 'Nothing errors: the answers simply go stale.'],
        [
          ['Request error rate', 'There are no errors in this failure.'],
          ['Output token count', 'It would barely change.'],
          ['Retry rate', 'Nothing is being retried.'],
        ],
      ),
    ),
    piece(
      'Sampling, and what it costs you',
      [
        P('Full traces at high volume are expensive to store and may hold sensitive content. **Sample** them: a percentage of normal traffic, plus **everything interesting** (errors, low retrieval scores, thumbs down, limit hits, guardrail blocks). That keeps the cases you actually need at a fraction of the volume.'),
        FLOW(['Every request', 'metrics always'], ['Sample 5% of normal traffic', 'full traces'], ['100% of flagged requests', 'errors, low scores, complaints'], ['Short retention on content, longer on structure']),
      ],
      predict(
        'q4',
        'You have 80,000 requests a day. Tracing everything costs $0.0006 per trace to store. What does this print for the daily cost of full tracing, and of 5% sampling plus 2% flagged?',
        'requests, cost = 80_000, 0.0006\nfull = requests * cost\nsampled = requests * 0.07 * cost\nprint(round(full, 2), round(sampled, 2))',
        ['48.0 3.36', 'Forty-eight dollars a day against three and a half, for a sample that still contains every interesting case. Storage is rarely the binding constraint, and sensitive content retention often is.'],
        [
          ['48.0 48.0', 'Sampling reduces the volume stored.'],
          ['3.36 48.0', 'The values are reversed.'],
          ['0.0006 0.07', 'Those are the per-trace cost and the sampling rate.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Privacy in the trace',
      [
        P('A trace of an AI request can contain the user\'s question, retrieved document content and the answer: all potentially personal data. Decide deliberately **what content is stored, for how long and who may read it**, and prefer **structure over content** wherever it still answers your questions.'),
        TABLE(
          ['Instead of', 'Store', 'You keep'],
          ['The full prompt text', 'The prompt id and variable names', 'Attribution of behaviour'],
          ['Chunk contents', 'Chunk ids and scores', 'Retrieval diagnosis'],
          ['The full answer', 'Its length, finish reason and validation result', 'Shape diagnosis'],
          ['Everything, for a year', 'Content for days, structure for months', 'Trend analysis with less exposure'],
        ),
        NOTE('Storing chunk **ids** rather than chunk **text** is the single best trade in this area: nearly all the debugging value for a fraction of the exposure.'),
      ],
      mc(
        'q5',
        'You need to diagnose retrieval failures without storing document content. What do you log?',
        ['Chunk ids with their scores, plus the filter applied, so you can look the chunks up when needed', 'Structure gives diagnosis; the content stays in the index.'],
        [
          ['Nothing about retrieval', 'Then retrieval failures become undiagnosable.'],
          ['Full chunk text, encrypted', 'Encryption does not reduce what is retained.'],
          ['Only the number of chunks', 'That cannot identify which were wrong.'],
        ],
      ),
    ),
    piece(
      'One trace across everything',
      [
        P('The practice that makes it all usable: **one trace id per request**, propagated through every component, including the hosted parts. If your agent runs on a platform service, capture its trace and attach it to yours, or you will have two halves of a story and no way to join them.'),
        CODE('# propagate the id across every hop\nheaders = {"traceparent": current_trace_context()}\n\n# attach a platform agent trace to your own span\nspan.set_attribute("platform.run_id", run.id)\nspan.add_event("platform_trace", attributes=summarise(run.trace))'),
        TABLE(
          ['Hop', 'Must carry the trace'],
          ['Browser or client to your API', 'Yes'],
          ['Your API to retrieval', 'Yes'],
          ['Your API to the model', 'Yes, recorded on your span'],
          ['A hosted agent run', 'Capture its run id and trace'],
          ['A tool implementation', 'Yes'],
          ['A background ingestion job', 'Its own trace, linked by document id'],
        ),
      ],
      mc(
        'q6',
        'Your agent runs on a hosted service. What must you do to keep debugging possible?',
        ['Capture the platform\'s run id and trace and attach them to your own trace, so the whole request is one story', 'Otherwise you have two unconnected halves.'],
        [
          ['Nothing: the platform trace is sufficient', 'It does not include your application\'s steps.'],
          ['Disable your own tracing to avoid duplication', 'You would lose your side entirely.'],
          ['Store only the final answer', 'That removes all diagnosis.'],
        ],
      ),
      { goDeeper: [OBS] },
    ),
    piece(
      'Make the dashboard answer a question',
      [
        P('Finally, resist building dashboards nobody reads. Each one should answer a **specific question** somebody asks regularly. Four is usually enough, and the fourth is the one that is missing when a team says "everything looks green but users are unhappy".'),
        TABLE(
          ['Dashboard', 'Question it answers'],
          ['Health', 'Is it up, fast and within error budget?'],
          ['Capacity', 'How close are we to quota, and is throttling happening?'],
          ['Cost', 'What are we spending, per feature and per request, and why?'],
          ['Quality', 'Sampled faithfulness, refusal rate, rephrase rate, intervention rate'],
        ),
      ],
      mc(
        'q7',
        'Which dashboard is most often missing, and most often needed?',
        ['Quality: sampled faithfulness, refusal and rephrase rates, because health, capacity and cost can all look fine while answers are wrong', 'Operational health is not answer correctness.'],
        [
          ['Health', 'Usually the first one built.'],
          ['Capacity', 'Commonly built once throttling appears.'],
          ['Cost', 'Usually built after the first invoice.'],
        ],
      ),
      { goDeeper: [ARCH] },
    ),
  ],
  summary: [
    'Logs are events, traces connect the steps of one request, and metrics are aggregates you alert on. For AI systems the trace is the most valuable.',
    'Span the stages that can fail: query rewriting, retrieval (with chunk ids, scores and the filter), reranking, generation (model, prompt version, finish reason) and validation.',
    'Alert on tokens per request, cost, throttling, retrieval score, "not found" rate, index freshness, block rate and sampled faithfulness.',
    'Sample normal traffic and keep all flagged requests, prefer structure over content for privacy, propagate one trace id through every hop including hosted services, and build only dashboards that answer a real question.',
  ],
  goDeeper: [OBS, OTEL, ARCH],
})
