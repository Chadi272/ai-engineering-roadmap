import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const ANTHROPIC = { label: 'Anthropic documentation: tool use', url: 'https://docs.anthropic.com/en/docs/agents-and-tools/tool-use/overview' }
const GORILLA = { label: 'Patil et al. 2023: Gorilla (PDF in your folder)', local: '05_AI_Agents_and_MCP/pdfs/Patil_2023_Gorilla_Tool_Calling.pdf' }
const LANGGRAPH = { label: 'LangGraph (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/langgraph' }

export default lesson({
  id: 'tc-parallel-multistep',
  title: 'Parallel and multi-step calls',
  module: 'agents',
  topic: 'tool-calling',
  minutes: 7,
  pieces: [
    piece(
      'Independent or dependent',
      [
        P('The distinction that decides everything in this lesson: are the calls **independent**, or does one need another\'s result? Independent calls can happen **in parallel**, in one turn. Dependent calls must be **sequential**, one turn each, because the model cannot write an argument it has not yet seen.'),
        TABLE(
          ['Request', 'Shape'],
          ['"Weather in Lisbon, Madrid and Porto"', 'Three independent calls, parallel'],
          ['"Weather where my order is being delivered"', 'Sequential: find the order, then its city, then the weather'],
          ['"Status of tickets 1, 2 and 3"', 'Parallel'],
          ['"The most recent ticket\'s owner\'s manager"', 'Sequential, three hops'],
        ),
      ],
      mc(
        'q1',
        'Why must dependent calls be sequential?',
        ['The argument for the second call comes from the first call\'s result, which does not exist until that call has run', 'The model cannot fill in a value it has not seen.'],
        [
          ['Providers do not allow more than one call per turn', 'Many allow several in one turn.'],
          ['Sequential calls are cheaper', 'They cost more turns, not fewer.'],
          ['Parallel calls always fail', 'They work well for independent work.'],
        ],
      ),
      { goDeeper: [ANTHROPIC] },
    ),
    piece(
      'Parallel calls in one turn',
      [
        P('Most current models can return **several tool calls in a single assistant turn** when the work is independent. Your loop should run them **concurrently** and append **all** the results before calling the model again. Each result must carry its own call id, or the model cannot tell which answer belongs to which request.'),
        CODE('calls = reply.tool_calls                  # possibly several\nresults = await asyncio.gather(*[run(c) for c in calls])\nfor c, r in zip(calls, results):\n    messages.append(tool_result(c.id, r))    # id ties each result to its call\n# only now call the model again'),
      ],
      predict(
        'q2',
        'Three independent calls take 0.9, 1.4 and 0.6 seconds. What does this print for the elapsed time sequentially and in parallel?',
        'times = [0.9, 1.4, 0.6]\nprint(round(sum(times), 1), max(times))',
        ['2.9 1.4', 'Sequentially the user waits 2.9 seconds; in parallel, only as long as the slowest call. The token cost is identical either way.'],
        [
          ['2.9 0.6', 'In parallel you wait for the slowest, not the fastest.'],
          ['1.4 2.9', 'The values are reversed.'],
          ['0.9 1.4', 'The sequential total is the sum of all three.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'The id-matching bug',
      [
        P('When several calls are in flight, the **only** thing connecting an answer to its question is the call id. Two mistakes are common: appending results in the wrong order without ids, and appending only some of the results. Both confuse the model badly, and the second is usually rejected by the provider, because every call in a turn must be answered.'),
        TABLE(
          ['Mistake', 'Symptom'],
          ['Results appended without their ids', 'The model attributes answers to the wrong city or record'],
          ['One call left unanswered', 'An API error, or a model that waits for the missing result'],
          ['A result for an id that was never requested', 'An API error'],
          ['Results appended before the assistant turn', 'An incoherent history'],
        ),
        NOTE('Rule: for every tool call in an assistant turn, append **exactly one** result with that call\'s id, before calling the model again.'),
      ],
      mc(
        'q3',
        'A turn contains three tool calls, and your code appends results for only two of them. What happens?',
        ['The history is invalid, because every call in a turn must have a matching result, so the provider usually errors or the model behaves unpredictably', 'Calls and results must pair up exactly.'],
        [
          ['The model ignores the missing one silently', 'It cannot: the turn is incomplete.'],
          ['The third call runs automatically later', 'Nothing runs it unless your code does.'],
          ['The results are reordered to compensate', 'Order does not substitute for a missing result.'],
        ],
      ),
    ),
    piece(
      'Multi-step: the model plans one hop at a time',
      [
        P('For dependent work, each step is a full round trip: model, tool, model, tool. That means **latency and cost grow with the number of hops**, and each hop is another chance to fail. This is the strongest argument for the task-level tools from the schema lesson: collapsing three hops into one tool removes two round trips and two failure points.'),
        FLOW(['Model: find the order'], ['Tool result'], ['Model: get its delivery city'], ['Tool result'], ['Model: get the weather'], ['Tool result'], ['Model: answer']),
      ],
      predict(
        'q4',
        'Each hop takes 1.2 seconds of model time plus 0.4 of tool time. What does this print for a 3-hop chain, and for one combined tool?',
        'model_time, tool_time = 1.2, 0.4\nprint(round(3 * (model_time + tool_time), 1), round(1 * (model_time + tool_time), 1))',
        ['4.8 1.6', 'Three hops take 4.8 seconds against 1.6 for a single combined tool, and the chain also has three times the chances to go wrong.'],
        [
          ['1.6 4.8', 'The values are reversed.'],
          ['4.8 4.8', 'One tool call is a single hop.'],
          ['3.6 1.2', 'Each hop includes the tool time as well as the model time.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'What to parallelise, and what not to',
      [
        P('Parallelism is not free of consequences. Safe to run concurrently: **reads**, which do not interfere. Risky: **writes**, which can race, exhaust rate limits or arrive in a surprising order. Bound the concurrency, and serialise writes to the same resource.'),
        TABLE(
          ['Calls', 'Parallel?', 'Why'],
          ['Several independent reads', 'Yes', 'No interference'],
          ['Writes to different records', 'With care', 'Watch rate limits and partial failure'],
          ['Writes to the same record', 'No', 'They race, and the last one wins unpredictably'],
          ['Calls to a rate-limited API', 'Bounded', 'Use a semaphore to cap concurrency'],
          ['Anything irreversible', 'No', 'Approve and run one at a time'],
        ),
        CODE('sem = asyncio.Semaphore(4)          # at most 4 at once\n\nasync def run_bounded(call):\n    async with sem:\n        return await run(call)'),
      ],
      mc(
        'q5',
        'The model returns six parallel calls that each send a customer email. What should your loop do?',
        ['Not run them in parallel: route them through approval and send one at a time, since they are irreversible outward-facing actions', 'Irreversible actions need deliberate, serialised handling.'],
        [
          ['Run all six at once for speed', 'Six irreversible actions firing together is exactly what you do not want.'],
          ['Run them in parallel but log them', 'Logging does not undo a wrongly sent email.'],
          ['Pick one at random and ignore the rest', 'That silently drops requested work.'],
        ],
      ),
    ),
    piece(
      'Partial failure',
      [
        P('With several calls in one turn, some can succeed and others fail. Do not abandon the turn: append a **result for every call**, with the error text for the ones that failed, and let the model decide what to do with a partial picture. It will often proceed with what it has and mention the gap, which is the behaviour you want.'),
        CODE('for c, r in zip(calls, results):\n    if isinstance(r, Exception):\n        messages.append(tool_result(c.id, error(str(r))))   # still answered\n    else:\n        messages.append(tool_result(c.id, r))'),
      ],
      mc(
        'q6',
        'Two of three parallel reads succeed and one times out. What is the right response?',
        ['Append all three results, with a readable error for the one that failed, and let the model continue with a partial picture', 'Every call must be answered, and the model can work with and report the gap.'],
        [
          ['Discard all three and restart the turn', 'That throws away successful work and pays for it again.'],
          ['Append only the two successes', 'The turn would be incomplete and invalid.'],
          ['Substitute a plausible value for the failure', 'Never fabricate data for the model to reason over.'],
        ],
      ),
      { goDeeper: [LANGGRAPH, GORILLA] },
    ),
  ],
  summary: [
    'Independent calls can be returned together in one turn and run in parallel; dependent calls must be sequential because arguments come from earlier results.',
    'Run parallel calls concurrently and append exactly one result per call, each with its matching id, before calling the model again.',
    'Multi-step chains multiply latency, cost and failure chances, which is why task-level tools that collapse hops are worth designing.',
    'Parallelise reads freely, bound concurrency for rate-limited APIs, serialise writes and irreversible actions, and on partial failure answer every call with a readable error.',
  ],
  goDeeper: [ANTHROPIC, LANGGRAPH, GORILLA],
})
