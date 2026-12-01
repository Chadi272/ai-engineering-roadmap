import { CODE, FLOW, NOTE, P, TABLE, arrange, fixbug, lesson, mc, piece, predict } from '../kit.js'

const ANTHROPIC = { label: 'Anthropic documentation: tool use', url: 'https://docs.anthropic.com/en/docs/agents-and-tools/tool-use/overview' }
const MCP = { label: 'Model Context Protocol: documentation', url: 'https://modelcontextprotocol.io/' }
const LANGGRAPH = { label: 'LangGraph (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/langgraph' }

export default lesson({
  id: 'tc-loop',
  title: 'The tool-calling loop',
  module: 'agents',
  topic: 'tool-calling',
  minutes: 7,
  pieces: [
    piece(
      'The loop, written out',
      [
        P('One tool call is rarely enough: a result often prompts another call. The loop is the same one you met in the agent lessons, written here with the details that matter in production.'),
        CODE('messages = [{"role": "user", "content": question}]\n\nfor step in range(MAX_STEPS):\n    reply = model(messages, tools=TOOLS)\n    messages.append(reply)                      # keep the assistant turn\n\n    if not reply.tool_calls:\n        return reply.text                       # finished\n\n    for call in reply.tool_calls:\n        result = dispatch(call)                 # validate, authorise, run\n        messages.append(tool_result(call.id, result))\n\nreturn partial(messages, reason="step limit")'),
        P('Three details do most of the work: **append the assistant turn** (including the call), **match every result to its call id**, and **exit on the first reply without tool calls**.'),
      ],
      arrange(
        'q1',
        'Put the steps of one iteration in order.',
        [
          [0, 'Call the model with the history and the tool definitions'],
          [0, 'Append the assistant turn, including any tool calls'],
          [0, 'If there are no tool calls, return the answer'],
          [0, 'Otherwise run each requested tool'],
          [0, 'Append each result with its matching call id, and loop'],
        ],
        {
          solution: 'Call the model, append the turn, check for calls, run them, append results and loop',
          correct: 'Yes. Appending the assistant turn before the results is what keeps the history coherent, because a result has to follow the call it answers.',
          wrong: 'The model must be called before there is anything to append, and the assistant turn must precede the results that answer it.',
        },
      ),
      { goDeeper: [ANTHROPIC] },
    ),
    piece(
      'Dispatch is where the safety lives',
      [
        P('`dispatch` is the single most important function in an agent, because **every** action passes through it. It is where you validate, authorise, bound and log, in that order. Writing it as one function rather than scattering checks keeps the guarantees provable.'),
        CODE('def dispatch(call):\n    fn = REGISTRY.get(call.name)\n    if fn is None:\n        return error(f"No tool named {call.name}.")\n    try:\n        args = fn.schema.model_validate(call.arguments)   # validate\n    except ValidationError as e:\n        return error(f"Invalid arguments: {e}")\n    if not policy.allows(fn, session.user):               # authorise\n        return error("Not permitted for this user.")\n    if budget.exceeded(fn):                               # bound\n        return error("Rate limit reached for this tool.")\n    log.call(call, user=session.user)                     # log\n    return fn(args)'),
        NOTE('Notice that every failure returns a **readable error to the model** rather than raising. The agent can then adapt, which is how it recovers.'),
      ],
      mc(
        'q2',
        'Why should `dispatch` return readable errors to the model rather than raising exceptions?',
        ['The agent can read the error and adapt, by fixing the arguments or choosing a different tool, which is how it recovers within the loop', 'An exception ends the run; a message continues it with information.'],
        [
          ['Exceptions are slower', 'Speed is irrelevant.'],
          ['Models cannot handle any errors', 'They handle readable ones rather well.'],
          ['To hide failures from the logs', 'Everything should still be logged.'],
        ],
      ),
    ),
    piece(
      'Unknown tool names',
      [
        P('A model will occasionally call a tool that does not exist, often a plausible variation of a real name. Never let that crash the loop: look up the name, and if it is missing, return an error that **lists the available tools**. The agent usually corrects itself on the next step.'),
      ],
      fixbug(
        'q3',
        'The loop crashes when the model calls `get_ticket_info`, which does not exist. Find the faulty line, then pick the fix.',
        [
          [0, 'for call in reply.tool_calls:'],
          [1, 'fn = REGISTRY[call.name]'],
          [1, 'result = fn(call.arguments)'],
          [1, 'messages.append(tool_result(call.id, result))'],
        ],
        2,
        'fn = REGISTRY.get(call.name)\nif fn is None:\n    result = error(f"No tool {call.name}. Available: {sorted(REGISTRY)}")',
        [
          ['fn = REGISTRY[call.name.lower()]', 'Lower-casing does not help when the name is genuinely different.'],
          ['try: fn = REGISTRY[call.name]\\nexcept KeyError: break', 'Breaking out of the loop abandons the task silently.'],
          ['fn = list(REGISTRY.values())[0]', 'Running an arbitrary tool instead is far worse than an error.'],
        ],
        {
          lineWhy: { 1: 'Iterating the calls is correct.', 3: 'Calling the function is correct, once it has been found and validated.', 4: 'Appending the result is correct.' },
          correct: 'Direct dictionary access raises on an unknown name. Looking it up safely and returning an error that lists the real tool names lets the agent correct itself on its next step.',
        },
      ),
    ),
    piece(
      'The history grows: keep results small',
      [
        P('Every iteration resends the whole history, so the cost of a large tool result is paid **repeatedly**. This is the economics of agents in one sentence, and it means a careless return value can dominate a run\'s cost. Cap result sizes in the tool, and say in the result when you truncated.'),
        CODE('text = fetch(url)\nif len(text) > 8_000:\n    text = text[:8_000] + "\\n[truncated: 8000 of %d characters]" % len(text)\nreturn text'),
      ],
      predict(
        'q4',
        'A tool returns 3,000 tokens instead of a 200-token summary, on step 2 of a 7-step run. What does this print for the extra tokens billed across the remaining steps?',
        'big, small, remaining_steps = 3000, 200, 6\nprint((big - small) * remaining_steps)',
        ['16800', 'The 2,800 extra tokens are resent on each of the six later steps, costing about 16,800 extra input tokens from one careless return value.'],
        [
          ['2800', 'That is the one-off difference, not the recurring cost.'],
          ['18000', 'The summary\'s 200 tokens would have been sent anyway.'],
          ['3000', 'That is the size of the oversized result.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Every limit, enforced in code',
      [
        P('The loop needs more than a step cap. Enforce all of these in **your** code, never in the prompt, and return a partial answer when one trips:'),
        TABLE(
          ['Limit', 'Why'],
          ['Max steps', 'The basic runaway guard'],
          ['Max tokens or cost per run', 'A few long steps can exceed many short ones'],
          ['Wall-clock timeout', 'A user is waiting, or a queue is backing up'],
          ['Per-tool call count', 'One tool in a loop is the usual pattern'],
          ['Repeated identical call detection', 'Catches no-progress loops early'],
          ['Max result size per call', 'Protects the context and the bill'],
        ),
        NOTE('Tripping a limit is an **event to log and alert on**, not just a value to return. Frequent limit hits mean the task or the tools need redesigning.'),
      ],
      mc(
        'q5',
        'Why is a step cap alone insufficient?',
        ['A run can exceed its cost or time budget within few steps if results are large or tools are slow, so tokens, money and wall-clock need their own limits', 'Steps are a poor proxy for the things you actually care about.'],
        [
          ['Step caps are not supported by providers', 'They are entirely your own code.'],
          ['Models ignore step caps', 'The cap is enforced by your loop, not by the model.'],
          ['A step cap prevents all tool use', 'It only bounds the number of iterations.'],
        ],
      ),
    ),
    piece(
      'Trace it, or you cannot debug it',
      [
        P('When a run goes wrong, you need to see what the model saw and decided, step by step. Log one record per step with the **run id, step number, tool name, arguments, result size, latency and cost**, plus the prompt version and model version. This is the difference between "it sometimes misbehaves" and "on step 4 it called search with an empty query because the earlier result was truncated".'),
        FLOW(['One run id'], ['One record per step'], ['Reconstruct what the model saw'], ['Find the step where it went wrong']),
      ],
      mc(
        'q6',
        'Which single addition most improves your ability to debug agent runs?',
        ['A per-step trace with the tool name, arguments, result size, latency and cost, tied to one run id', 'Reconstructing the decision sequence is what diagnosis requires.'],
        [
          ['A larger model', 'It would not explain past failures.'],
          ['A longer step cap', 'That lets bad runs go further.'],
          ['Hiding tool errors from the model', 'Errors are what let the agent recover.'],
        ],
      ),
      { goDeeper: [LANGGRAPH, MCP] },
    ),
  ],
  summary: [
    'The loop: call the model with tools, append its turn, exit if there are no tool calls, otherwise run each call and append results with matching ids.',
    'Put validation, authorisation, budget checks and logging in one dispatch function, and return readable errors to the model instead of raising.',
    'Handle unknown tool names by returning an error listing the real ones, and cap result sizes because the history is resent every step.',
    'Enforce steps, cost, time, per-tool counts, repeat detection and result size in code, and keep a per-step trace tied to one run id.',
  ],
  goDeeper: [ANTHROPIC, LANGGRAPH, MCP],
})
