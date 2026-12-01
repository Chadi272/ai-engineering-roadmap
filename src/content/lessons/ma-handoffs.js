import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const AGENT_FRAMEWORK = { label: 'Microsoft Agent Framework (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/agent-framework' }
const ANTHROPIC = { label: 'Anthropic: Building Effective Agents, routing', url: 'https://www.anthropic.com/research/building-effective-agents' }
const AUTOGEN = { label: 'AutoGen (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/autogen' }

export default lesson({
  id: 'ma-handoffs',
  title: 'Handoffs and routing',
  module: 'agents',
  topic: 'multi-agent',
  minutes: 7,
  pieces: [
    piece(
      'Routing versus handing off',
      [
        P('Two related patterns, often confused. **Routing** happens **once, at the start**: classify the request and send it to the right specialist. A **handoff** happens **mid-conversation**: whoever is currently handling the conversation decides someone else should take over, and transfers control.'),
        TABLE(
          ['', 'Routing', 'Handoff'],
          ['When', 'At the start', 'At any point'],
          ['Who decides', 'A classifier or a cheap router call', 'The agent currently in control'],
          ['Control afterwards', 'The specialist handles it to the end', 'The new agent takes over, and may hand back'],
          ['Suits', 'Clearly distinguishable request types', 'Conversations that change subject'],
        ),
        FLOW(['Request'], ['Router classifies'], ['Billing agent'], ['Subject changes'], ['Handoff to technical agent']),
      ],
      mc(
        'q1',
        'A customer starts asking about an invoice, then switches to a broken device. Which pattern handles this?',
        ['A handoff: the billing agent recognises the change of subject and transfers control to the technical agent', 'The decision happens mid-conversation, not at the start.'],
        [
          ['Routing, which already chose billing at the start', 'The initial route is already spent, and the subject has moved.'],
          ['A group chat with all agents present', 'Heavier and less predictable than a targeted transfer.'],
          ['Nothing: the billing agent should answer about devices too', 'That defeats the purpose of specialists.'],
        ],
      ),
      { goDeeper: [ANTHROPIC] },
    ),
    piece(
      'Routing is cheap, so route well',
      [
        P('A router should be the **cheapest call in your system**: a small model, a short prompt, and a fixed set of destinations returned as a single label. Validate the label against the allowed set, and have an explicit fallback for "unclear" rather than letting a free-text answer leak into your control flow.'),
        CODE('ROUTES = {"billing", "technical", "account", "other"}\n\ndef route(message: str) -> str:\n    label = small_model(ROUTER_PROMPT, message=message).strip().lower()\n    return label if label in ROUTES else "other"'),
        NOTE('Measure your router like any classifier: build a labelled set of real requests and track its accuracy. A router at 80% sends one request in five to the wrong specialist, and the user feels it immediately.'),
      ],
      predict(
        'q2',
        'A router was tested on 200 real requests and got 182 right. What does this print for its accuracy and the number misrouted per 1,000 requests?',
        'correct, total = 182, 200\nacc = correct / total\nprint(acc, round((1 - acc) * 1000))',
        ['0.91 90', '91% accuracy sounds respectable, and it still misroutes 90 requests in every thousand, which is a lot of frustrated users.'],
        [
          ['0.91 9', 'Nine percent of a thousand is ninety, not nine.'],
          ['182 18', 'The first value should be the accuracy as a fraction.'],
          ['0.09 910', 'The accuracy is 0.91, and the misroute rate is 0.09.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'A handoff is a tool call',
      [
        P('The neat implementation trick: give each agent a **tool for transferring** to another agent. The model already knows how to choose tools, so handing off needs no new machinery. Your loop sees a transfer call, switches the active agent, and continues.'),
        CODE('def transfer_to_technical(summary: str, open_question: str) -> Handoff:\n    """Transfer the conversation to the technical support agent.\n    Call this when the request is about a device or software fault."""\n    return Handoff(target="technical", summary=summary, question=open_question)'),
        P('Notice that the transfer tool takes **arguments**: a summary of what has happened and the specific open question. That is what makes the handoff useful rather than a reset.'),
      ],
      mc(
        'q3',
        'Why should a transfer tool take a summary and the open question as arguments?',
        ['The receiving agent does not share the previous context, so the transfer must carry what it needs to continue', 'Without it, the new agent starts blind and asks the user to repeat themselves.'],
        [
          ['To make the tool call look more professional', 'It serves a functional purpose.'],
          ['So the model can skip calling the next agent', 'The transfer is how the next agent is invoked.'],
          ['Because tools must always have two arguments', 'There is no such rule.'],
        ],
      ),
    ),
    piece(
      'What travels, and what does not',
      [
        P('Decide deliberately what crosses a handoff. Sending the **entire history** is expensive and drags in irrelevant context, and sending **nothing** makes the user repeat themselves. A good middle: the structured facts, a short summary, and the open question.'),
        TABLE(
          ['Carry across', 'Leave behind'],
          ['Identifiers: customer, order, ticket', 'The previous agent\'s internal reasoning'],
          ['Facts established, with their source', 'Raw tool dumps already summarised'],
          ['What the user actually wants now', 'Resolved side-threads'],
          ['What has already been tried', 'Pleasantries'],
        ),
      ],
      fixbug(
        'q4',
        'After a handoff, the technical agent asks the customer for information they already gave. Find the faulty line, then pick the fix.',
        [
          [0, 'if call.name == "transfer_to_technical":'],
          [1, 'active = agents["technical"]'],
          [1, 'messages = [{"role": "user", "content": original_request}]'],
          [1, 'continue'],
        ],
        3,
        'messages = [{"role": "user", "content": handoff_brief(call.arguments, facts=state["facts"])}]',
        [
          ['messages = []', 'The new agent would have nothing at all to work from.'],
          ['messages = all_messages', 'It works, but drags the whole history and the previous agent\'s reasoning into a fresh context, at high cost.'],
          ['active = agents["billing"]', 'That keeps the wrong specialist in control.'],
        ],
        {
          lineWhy: { 1: 'Detecting the transfer call is correct.', 2: 'Switching the active agent is correct.', 4: 'Continuing the loop is correct.' },
          correct: 'The context was reset to the original request, so everything learned since was discarded. Build a brief from the transfer arguments plus the established facts in your state, which carries what matters without the whole history.',
        },
      ),
    ),
    piece(
      'Stopping the ping-pong',
      [
        P('The characteristic failure of handoffs: two agents transfer back and forth, each deciding the other is responsible. The user watches, and your budget drains. Guards: **count the handoffs** and cap them, **forbid immediately transferring back** to the agent you just came from, and define a **default owner** who must handle anything nobody else claims.'),
        CODE('if len(state["handoffs"]) >= MAX_HANDOFFS or target == state["handoffs"][-1:]:\n    active = agents[DEFAULT_OWNER]   # someone must own it'),
      ],
      predict(
        'q5',
        'Each handoff costs about $0.015 in extra model calls, and a ping-pong ran 14 handoffs before the cap. What does this print for the wasted cost, and the cost if the cap had been 3?',
        'per_handoff = 0.015\nprint(round(14 * per_handoff, 3), round(3 * per_handoff, 3))',
        ['0.21 0.045', 'Fourteen handoffs cost 21 cents of pure coordination and produced nothing. A cap of three would have contained it at under 5 cents, and escalated to a human.'],
        [
          ['0.015 0.045', 'The first figure should cover all 14 handoffs.'],
          ['0.21 0.21', 'A cap of three would have stopped it much earlier.'],
          ['14.0 3.0', 'Those are the counts, not the costs.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Tell the user, and keep the thread',
      [
        P('Two product details that matter more than they sound. **Tell the user** a transfer happened, in one line ("I am bringing in our technical specialist, who can see your case"), because a silent change of persona is disorienting. And keep **one conversation thread and one trace id** across all the agents, so support staff and your logs see a single coherent interaction rather than fragments.'),
        TABLE(
          ['Do', 'Why'],
          ['Announce the transfer briefly', 'The user understands the change in tone and knowledge'],
          ['One thread, one trace id', 'Debugging and support need the whole story in one place'],
          ['Record which agent said what', 'So you can attribute a bad answer to the right prompt'],
          ['Escalate to a human after N handoffs', 'Repeated transfers mean nobody can help'],
        ),
      ],
      mc(
        'q6',
        'Why keep a single trace id across all agents in a conversation?',
        ['So the whole interaction can be reconstructed in one place when debugging or supporting the user, including which agent handled each part', 'Fragmented traces make multi-agent incidents very hard to diagnose.'],
        [
          ['To reduce the number of model calls', 'Tracing does not change call volume.'],
          ['Because agents cannot share information otherwise', 'Information passes in the handoff brief.'],
          ['To hide the handoff from the user', 'The handoff should be announced, not hidden.'],
        ],
      ),
      { goDeeper: [AGENT_FRAMEWORK, AUTOGEN] },
    ),
  ],
  summary: [
    'Routing decides once at the start; a handoff transfers control mid-conversation when the subject changes.',
    'Make the router the cheapest call, with a validated label from a fixed set and an explicit fallback, and measure its accuracy on real requests.',
    'Implement a handoff as a tool whose arguments carry a summary, the established facts and the open question, rather than the whole history or nothing.',
    'Cap the number of handoffs, forbid immediate transfers back, name a default owner, announce transfers to the user, and keep one thread and trace id.',
  ],
  goDeeper: [ANTHROPIC, AGENT_FRAMEWORK, AUTOGEN],
})
