import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const ANTHROPIC = { label: 'Anthropic: Building Effective Agents, workflow patterns', url: 'https://www.anthropic.com/research/building-effective-agents' }
const LANGGRAPH = { label: 'LangGraph (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/langgraph' }
const PYDANTIC = { label: 'Pydantic documentation', url: 'https://docs.pydantic.dev/latest/' }

export default lesson({
  id: 'wf-chaining-routing',
  title: 'Chaining and routing model steps',
  module: 'agents',
  topic: 'workflow-automation',
  minutes: 7,
  pieces: [
    piece(
      'Chaining: small steps beat one big prompt',
      [
        P('When a task has stages, a **chain** of focused model calls beats one prompt asking for everything. Each call has one job, so each can be measured, tested and fixed on its own, and a cheap model can handle the easy stages.'),
        FLOW(['Extract the facts'], ['Decide the category'], ['Draft the reply'], ['Check it against the facts']),
        TABLE(
          ['One big prompt', 'A chain'],
          ['Does several things at once, often half-well', 'Each step does one thing'],
          ['One failure spoils everything', 'The failing step is identifiable'],
          ['Hard to test', 'Each step has its own test cases'],
          ['One model for everything', 'A cheap model where judgement is not needed'],
        ),
      ],
      mc(
        'q1',
        'What is the main engineering benefit of chaining focused model calls?',
        ['Each step can be tested, measured and fixed independently, and a failure can be located', 'Observability and testability improve with narrower steps.'],
        [
          ['It always costs less than one prompt', 'More calls often cost more: the gain is reliability.'],
          ['It removes the need for validation', 'Each hand-off needs validating.'],
          ['It makes the model bigger', 'The model is unchanged.'],
        ],
      ),
      { goDeeper: [ANTHROPIC] },
    ),
    piece(
      'Validate at every hand-off',
      [
        P('A chain is only as good as its joints. **Validate the output of each step before passing it on**, with a typed model. Without that, a bad extraction flows into the next step, which produces a plausible answer built on a wrong fact: the worst kind of failure, because it looks fine.'),
      ],
      fixbug(
        'q2',
        'A chain sometimes produces confident replies about the wrong order. Find the faulty line, then pick the fix.',
        [
          [0, 'facts = extract(email)                       # model'],
          [0, 'order = db.get_order(facts["order_id"])     # code'],
          [0, 'draft = write_reply(email, order)           # model'],
          [0, 'send(draft)'],
        ],
        2,
        'ref = OrderRef.model_validate(facts); order = db.get_order_or_none(ref.order_id) or escalate("order not found")',
        [
          ['order = db.get_order(facts.get("order_id", ""))', 'An empty id would either error or match nothing, with no escalation path.'],
          ['draft = write_reply(email, order, strict=True)', 'A flag on the drafting step does not validate the extraction.'],
          ['facts = extract(email, temperature=0)', 'Lower randomness reduces variation but does not validate the result.'],
        ],
        {
          lineWhy: { 1: 'Extraction is the right first step, and its output is what needs validating.', 3: 'Drafting from an order is fine, once the order is the right one.', 4: 'Sending should be gated, which is the next lesson, but the wrong order comes from here.' },
          correct: 'The extracted id went straight into a lookup with no validation of its shape or existence. Validating the reference and escalating when no order matches stops a wrong or invented id from flowing into a confident reply.',
        },
      ),
    ),
    piece(
      'Routing: classify, then take one known path',
      [
        P('**Routing** handles the case where different inputs need different handling. One cheap classification decides which path runs, and each path is a fixed chain you wrote. It is the pattern that replaces most people\'s first instinct to build an agent.'),
        CODE('route = classify(email)                     # one cheap call\nhandler = {\n  "refund":   handle_refund,\n  "delivery": handle_delivery,\n  "other":    handle_other,\n}[route]\nreturn handler(email)'),
        NOTE('Always include an **"other"** route that goes to a human or a generic reply. Without it, an unexpected input is forced down a path that does not fit.'),
      ],
      mc(
        'q3',
        'Why must a router always have a fallback route?',
        ['Real inputs include things you did not anticipate, and forcing them down a path that does not fit produces wrong actions', 'The fallback is where the unanticipated goes safely.'],
        [
          ['Because classifiers are always wrong', 'They are usually right, and sometimes faced with something new.'],
          ['To make the code symmetrical', 'It is a correctness requirement, not an aesthetic one.'],
          ['Because providers require three routes', 'There is no such rule.'],
        ],
      ),
    ),
    piece(
      'Make routing cheap and measurable',
      [
        P('A router is a classifier, so treat it as one. Use a **small model**, a **short prompt** and a **fixed label set**, validate the label, and measure accuracy on a labelled set of real inputs. Because it runs on every item, a small model here is one of the easiest savings in the whole workflow.'),
      ],
      predict(
        'q4',
        'Routing 50,000 items a day costs $0.0008 with a small model or $0.012 with a large one. What does this print for the two daily costs and the annual saving?',
        'items, small, large = 50_000, 0.0008, 0.012\nprint(round(items * small, 2), round(items * large, 2), round(items * (large - small) * 365, 2))',
        ['40.0 600.0 204400.0', '$40 a day against $600, which is over $200,000 a year for the same routing decision. Model choice on a high-volume step is a budget decision, not a technical detail.'],
        [
          ['40.0 600.0 560.0', 'The saving is per day multiplied by 365.'],
          ['600.0 40.0 204400.0', 'The small model is the cheaper of the two.'],
          ['0.04 0.6 204.4', 'The per-item prices multiply by 50,000 items.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Parallel steps, and combining',
      [
        P('When steps are **independent**, run them concurrently and combine the results. Two useful shapes: **fan-out and gather** (three independent extractions on the same document, merged) and **voting** (the same question answered three times, taking the majority for a decision that matters).'),
        CODE('risk, tone, entities = await asyncio.gather(\n    assess_risk(text), assess_tone(text), extract_entities(text)\n)\nreport = combine(risk, tone, entities)'),
        TABLE(
          ['Shape', 'Use for'],
          ['Fan-out and gather', 'Independent aspects of the same input'],
          ['Voting', 'A single decision where consistency matters'],
          ['Map over items', 'The same step applied to many records'],
        ),
      ],
      predict(
        'q5',
        'Three independent model steps take 1.1, 0.8 and 1.5 seconds. What does this print for the elapsed time sequentially and in parallel?',
        'times = [1.1, 0.8, 1.5]\nprint(round(sum(times), 1), max(times))',
        ['3.4 1.5', 'Parallel execution cuts the wait from 3.4 seconds to 1.5, for the same token cost. For a user waiting on a reply, that is the difference between acceptable and not.'],
        [
          ['3.4 0.8', 'In parallel you wait for the slowest step.'],
          ['1.5 3.4', 'The values are reversed.'],
          ['1.1 1.5', 'The sequential time is the sum of all three.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Keep the control flow in code',
      [
        P('The discipline that makes all of this worth doing: **the shape of the workflow lives in your code**, not in a prompt. Never let a model decide which step runs next in a workflow (that is an agent, and a deliberate choice). Keep each step\'s input and output typed, log every step with the workflow run id, and you have something you can test, cost, audit and change safely.'),
        TABLE(
          ['Belongs in code', 'Belongs in the model'],
          ['Which step runs next', 'Understanding the text'],
          ['Validation and limits', 'Classifying and extracting'],
          ['Retries and error handling', 'Drafting and summarising'],
          ['Approval gates', 'Judging quality against criteria'],
        ),
      ],
      mc(
        'q6',
        'A colleague suggests letting the model decide which workflow step runs next, "for flexibility". What is the implication?',
        ['That is no longer a workflow but an agent, so it should be a deliberate decision with step limits, tracing and the accompanying unpredictability accepted', 'Moving control flow to the model changes the system\'s nature.'],
        [
          ['It is a free improvement with no trade-offs', 'It trades predictability, testability and cost control.'],
          ['It is impossible to implement', 'It is entirely possible: that is what an agent is.'],
          ['It makes the workflow cheaper', 'It usually costs more and varies more.'],
        ],
      ),
      { goDeeper: [LANGGRAPH, PYDANTIC] },
    ),
  ],
  summary: [
    'Chain focused model calls instead of writing one prompt that does everything, and validate the output at every hand-off with a typed model.',
    'Route by a cheap classification into fixed paths, always with a fallback route for the unanticipated.',
    'Use a small model for high-volume routing and measure its accuracy, and run independent steps in parallel or by voting.',
    'Keep the control flow, validation, retries and approval gates in code, and use the model only for understanding, classifying, extracting, drafting and judging.',
  ],
  goDeeper: [ANTHROPIC, LANGGRAPH, PYDANTIC],
})
