import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const AUTOGEN = { label: 'AutoGen: group chat patterns (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/autogen' }
const AGENT_FRAMEWORK = { label: 'Microsoft Agent Framework (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/agent-framework' }
const ANTHROPIC = { label: 'Anthropic: Building Effective Agents', url: 'https://www.anthropic.com/research/building-effective-agents' }

export default lesson({
  id: 'ma-group-chat',
  title: 'Group chat and debate',
  module: 'agents',
  topic: 'multi-agent',
  minutes: 7,
  pieces: [
    piece(
      'Several agents in one shared conversation',
      [
        P('In a **group chat**, several agents share **one message history**. Each takes a turn, sees what everyone else has said, and adds to it. Unlike orchestrator and workers, there is no single owner of the plan: the result emerges from the exchange. This is the pattern popularised by AutoGen.'),
        FLOW(['Shared conversation'], ['Agent A speaks'], ['Agent B responds'], ['Agent C adds'], ['A speaks again', 'until a stop rule']),
        P('Because everyone sees everything, there is **no context loss between agents**, which is its real advantage. The price is that every message is paid for by every subsequent turn.'),
      ],
      mc(
        'q1',
        'What distinguishes a group chat from orchestrator and workers?',
        ['All agents share one message history and see each other\'s contributions, with no single agent owning the plan', 'The structure is a conversation rather than a hub with spokes.'],
        [
          ['Group chats use only one agent', 'They use several.'],
          ['Group chats cannot use tools', 'Agents in a group chat can have tools.'],
          ['Group chats are always cheaper', 'They are usually more expensive, because the shared history grows for everyone.'],
        ],
      ),
      { goDeeper: [AUTOGEN] },
    ),
    piece(
      'Who speaks next',
      [
        P('The central design decision is the **speaker selection** rule. Get this wrong and the chat either loops among two agents or wanders. The options, from most to least predictable:'),
        TABLE(
          ['Rule', 'How it works', 'Predictability'],
          ['Round robin', 'A fixed rotation', 'Highest, and may waste turns on agents with nothing to add'],
          ['Rule-based', 'Your code picks, based on the state', 'High, and needs you to write the rules'],
          ['Manager-selected', 'A model chooses the next speaker', 'Moderate, and flexible'],
          ['Self-selection', 'Agents volunteer', 'Lowest, and prone to the loudest dominating'],
        ),
        NOTE('Start with round robin. It is boring, cheap to reason about, and makes the transcript easy to read when something goes wrong.'),
      ],
      mc(
        'q2',
        'Which speaker selection rule is the most predictable, and therefore the best starting point?',
        ['Round robin, a fixed rotation through the agents', 'Predictability is worth more than cleverness while you are learning the behaviour.'],
        [
          ['Self-selection by whichever agent wants to speak', 'Least predictable, and one agent tends to dominate.'],
          ['A model that chooses the speaker each turn', 'Flexible, but harder to reason about than a fixed rotation.'],
          ['Random selection', 'Random is not more predictable than a fixed order.'],
        ],
      ),
    ),
    piece(
      'The cost grows with the square',
      [
        P('Here is the arithmetic that decides whether a group chat is viable. The shared history grows with every message, and **every agent resends all of it** on their turn. So the total tokens billed grow roughly with the **square** of the number of turns.'),
      ],
      predict(
        'q3',
        'The history starts at 400 tokens and each turn adds 250. What does this print for the total input tokens billed over 4 turns and over 12 turns?',
        'def total(turns, start=400, step=250):\n    return sum(start + i * step for i in range(turns))\nprint(total(4), total(12))',
        ['3100 21300', 'Tripling the turns multiplies the input cost by nearly seven. A long group chat is dramatically more expensive than its number of turns suggests.'],
        [
          ['1600 4800', 'That charges the starting size each turn, ignoring the growing history.'],
          ['3100 9300', 'Growth is quadratic, so twelve turns bills far more than three times four turns.'],
          ['2500 15000', 'Recompute: the turns bill 400, 650, 900 and 1150 tokens.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Debate: deliberate disagreement',
      [
        P('A specific and genuinely useful variant. Give two agents **opposing briefs** (one argues for a proposal, one argues against), let them exchange a fixed number of rounds, and have a **third agent decide**. It helps on judgement calls because it forces the weaknesses of a position into the transcript, where a single agent would have smoothed over them.'),
        FLOW(['Proposer argues for'], ['Critic argues against'], ['One or two more rounds'], ['Judge decides, citing the arguments']),
        TABLE(
          ['Debate helps', 'Debate wastes money'],
          ['Should we adopt this design?', 'What is this customer\'s order number?'],
          ['Is this contract clause risky?', 'Convert this file to JSON'],
          ['Which of two plans is safer?', 'Anything with one correct, checkable answer'],
        ),
      ],
      mc(
        'q4',
        'For which question is a two-agent debate worth the cost?',
        ['"Is this architecture a good fit for our constraints?"', 'A judgement call where the arguments against are valuable and would otherwise go unsaid.'],
        [
          ['"What is 17% of 4,200?"', 'One correct answer, best computed in code.'],
          ['"What is this customer\'s email address?"', 'A lookup, not a judgement.'],
          ['"Reformat this date."', 'Deterministic.'],
        ],
      ),
    ),
    piece(
      'Give every agent a distinct brief',
      [
        P('A group chat only works if the agents **differ**. Three agents with the same prompt produce three versions of the same answer and pay three times for it. Differentiate them by **role**, by the **tools** they hold, by the **criteria** they are told to care about, and by what they are told to **ignore**.'),
        CODE('AGENTS = {\n  "architect": "Propose designs. Optimise for simplicity. Do not discuss cost.",\n  "security":  "Find security and privacy risks only. Ignore style and cost.",\n  "finance":   "Estimate cost and licensing only. Do not propose designs.",\n}'),
        NOTE('"Do not discuss X" is as important as "discuss Y". Without it, every agent drifts into being a generalist and the diversity you paid for disappears.'),
      ],
      mc(
        'q5',
        'Three agents in a group chat keep giving nearly identical answers. What is the likely cause?',
        ['Their prompts are not meaningfully different, so there is no distinct perspective and you are paying three times for one opinion', 'Diversity has to be designed into the briefs and tools.'],
        [
          ['The model is too small', 'Identical prompts give similar answers at any size.'],
          ['The speaker selection rule is wrong', 'That changes who speaks, not what they are for.'],
          ['There are too few turns', 'More turns of the same perspective adds nothing.'],
        ],
      ),
    ),
    piece(
      'Make it stop, and keep the output structured',
      [
        P('Two final requirements. **Stopping**: a group chat does not end on its own, so set a maximum number of turns, a condition that marks the task complete, a no-progress detector (nobody added new information for two turns), and a cost cap. **Output**: a transcript is not a deliverable, so end with one agent producing the **structured result** your system needs, rather than handing a conversation to the next piece of code.'),
        CODE('result = chat.run(agents, task,\n                  speaker="round_robin",\n                  max_turns=8,\n                  stop_when=lambda s: "DECISION:" in s.last_message,\n                  finaliser=summarise_decision)   # returns a typed object'),
      ],
      mc(
        'q6',
        'Why should a group chat finish with a finalising step rather than returning the transcript?',
        ['Downstream code needs a structured result, and a transcript is an unstructured record of how the agents got there', 'The conversation is the process; the deliverable has to be extracted from it.'],
        [
          ['Transcripts cannot be stored', 'They can, and should be, for debugging.'],
          ['Because the agents would otherwise keep talking', 'Stopping is handled by the stop rules.'],
          ['To hide the disagreement from the user', 'The reasoning can be shown. The point is a usable output.'],
        ],
      ),
      { goDeeper: [AGENT_FRAMEWORK, ANTHROPIC] },
    ),
  ],
  summary: [
    'In a group chat all agents share one history, which avoids context loss between them but makes every message a recurring cost.',
    'Speaker selection is the key design choice. Start with round robin for predictability.',
    'Cost grows roughly with the square of the turns, because the whole history is resent on every turn.',
    'Debate (proposer, critic, judge) suits judgement calls. Give every agent a distinct brief with explicit exclusions, enforce stop rules, and finish with a structured result rather than a transcript.',
  ],
  goDeeper: [AUTOGEN, AGENT_FRAMEWORK, ANTHROPIC],
})
