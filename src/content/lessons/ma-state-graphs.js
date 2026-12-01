import { CODE, FLOW, NOTE, P, TABLE, arrange, lesson, mc, piece, predict } from '../kit.js'

const LANGGRAPH = { label: 'LangGraph (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/langgraph' }
const TEMPORAL = { label: 'Temporal: durable execution documentation', url: 'https://docs.temporal.io/' }
const AGENT_FRAMEWORK = { label: 'Microsoft Agent Framework (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/agent-framework' }

export default lesson({
  id: 'ma-state-graphs',
  title: 'State graphs',
  module: 'agents',
  topic: 'multi-agent',
  minutes: 8,
  pieces: [
    piece(
      'Make the structure explicit',
      [
        P('Conversational multi-agent systems are hard to reason about because the possible paths are **implicit**: they depend on what the models decide. A **state graph** makes them explicit. You define a **state** object, write **nodes** that read it and return updates, and connect them with **edges**, some of which are conditional. Now the possible paths are visible in the code, and each one can be tested.'),
        FLOW(['State', 'a typed object'], ['Node', 'a function: state in, update out'], ['Edge', 'what runs next'], ['Conditional edge', 'a branch you can read']),
        TABLE(
          ['Conversational multi-agent', 'State graph'],
          ['Paths emerge at run time', 'Paths are declared in code'],
          ['State lives in the message history', 'State is an explicit object'],
          ['Hard to test a single step', 'Each node is a testable function'],
          ['Hard to resume after a crash', 'State can be checkpointed and resumed'],
        ),
      ],
      mc(
        'q1',
        'What is the main advantage of modelling a multi-agent system as a state graph?',
        ['The possible paths and the state are explicit in code, so the system can be read, tested, checkpointed and resumed', 'Explicit structure is what makes it operable.'],
        [
          ['It removes the need for a language model', 'Nodes still call models.'],
          ['It guarantees the agents will agree', 'Agreement is not what a graph provides.'],
          ['It makes every run take the same path', 'Conditional edges still branch, but the branches are declared.'],
        ],
      ),
      { goDeeper: [LANGGRAPH] },
    ),
    piece(
      'The state is the design',
      [
        P('Spend your design effort on the **state shape**, because everything else follows from it. It should hold the goal, the accumulated findings, the plan, the control counters and anything a node needs. If a node needs something that is not in the state, either add it, or the node is in the wrong place.'),
        CODE('class TriageState(TypedDict):\n    ticket: Ticket\n    facts: list[Fact]            # accumulated findings, with sources\n    plan: list[PlanStep]\n    draft: str | None\n    approvals: list[str]\n    steps_used: int\n    cost_usd: float'),
        NOTE('Put your **counters in the state**: steps used, cost so far, handoffs made. Then a conditional edge can enforce a limit, and the limit survives a checkpoint and resume.'),
      ],
      mc(
        'q2',
        'Why keep the step count and cost in the state object rather than in a local variable?',
        ['They are part of the run, so they must survive checkpointing and resumption, and conditional edges can then enforce limits on them', 'A local variable is lost when the process restarts.'],
        [
          ['It makes the counters more accurate', 'Accuracy is the same: durability and visibility are the gain.'],
          ['Because TypedDict requires numeric fields', 'It does not.'],
          ['So the model can change them', 'Your code should own the counters, not the model.'],
        ],
      ),
    ),
    piece(
      'Nodes and conditional edges',
      [
        P('A node is an ordinary function. A **conditional edge** is an ordinary function too: it reads the state and returns the name of the next node. That is the whole mechanism, and it is enough to express loops, branches, retries and approvals.'),
        CODE('def should_continue(state: TriageState) -> str:\n    if state["steps_used"] >= MAX_STEPS or state["cost_usd"] >= MAX_COST:\n        return "finalise"\n    if state["draft"] is None:\n        return "investigate"\n    return "review"\n\ngraph.add_conditional_edges("investigate", should_continue,\n                            {"investigate": "investigate",\n                             "review": "review",\n                             "finalise": "finalise"})'),
      ],
      arrange(
        'q3',
        'Put the parts of building and running a state graph in order.',
        [
          [0, 'Define the state shape'],
          [0, 'Write the nodes as functions over that state'],
          [0, 'Connect them with edges, including conditional ones'],
          [0, 'Compile the graph with a checkpointer'],
          [0, 'Run it, and resume from a checkpoint if it is interrupted'],
        ],
        {
          solution: 'Define state, write nodes, connect edges, compile with a checkpointer, run and resume',
          correct: 'Yes. The state comes first because nodes and edges are both functions of it, and the checkpointer is what makes interruption and resumption possible.',
          wrong: 'Nodes and edges are written in terms of the state, so the state shape must come first, and compiling precedes running.',
        },
      ),
    ),
    piece(
      'Checkpoints: resume, inspect, rewind',
      [
        P('If the state is saved after every node, three valuable things become possible. You can **resume** a run that crashed or was interrupted, instead of starting again. You can **inspect** the exact state at any step when debugging. And you can **rewind** to an earlier step, change something, and re-run from there, which is sometimes called time travel.'),
        TABLE(
          ['Capability', 'What it saves you'],
          ['Resume', 'A long expensive run is not lost to a restart or a deploy'],
          ['Inspect', 'No guessing about what the agent knew at step 7'],
          ['Rewind and retry', 'Test a fix from the failing point, not from the beginning'],
          ['Pause for a human', 'A run can wait hours for an approval, then continue'],
        ),
      ],
      predict(
        'q4',
        'A run of 14 nodes crashes at node 11, and each node costs $0.02. What does this print for the cost of restarting from the beginning, and of resuming from the checkpoint?',
        'per_node, total_nodes, crashed_at = 0.02, 14, 11\nprint(round(total_nodes * per_node, 2), round((total_nodes - crashed_at + 1) * per_node, 2))',
        ['0.28 0.08', 'A full restart pays for all 14 nodes again. Resuming repeats only node 11 onwards, which is four nodes, at 8 cents.'],
        [
          ['0.28 0.28', 'Resuming does not repeat the first ten nodes.'],
          ['0.22 0.06', 'The full run is 14 nodes at 2 cents, which is 28 cents.'],
          ['14.0 4.0', 'Those are node counts, not costs.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Human in the loop, as a graph edge',
      [
        P('With checkpointing, a human approval is just a node that **interrupts**. The graph stops, the state is persisted, and your application shows the pending action to a person. When the approval arrives, possibly the next day, you resume the run with the decision added to the state. No long-lived process has to sit waiting.'),
        FLOW(['draft node'], ['interrupt: await approval'], ['state persisted'], ['human approves hours later'], ['resume at the send node']),
        CODE('graph.add_node("await_approval", interrupt_before=True)\n# later, from an HTTP handler:\napp.update_state(thread_id, {"approvals": ["manager:ok"]})\napp.invoke(None, thread_id)   # continues from the checkpoint'),
      ],
      mc(
        'q5',
        'Why is an interrupting node a better way to implement approval than keeping a process alive while waiting?',
        ['The state is persisted, so nothing is held in memory and the run can resume hours later, surviving restarts and deployments', 'Durability makes long waits free.'],
        [
          ['It approves the action automatically', 'It waits for a real decision.'],
          ['It makes the approval faster', 'The human takes as long as they take.'],
          ['It removes the need to log the decision', 'The decision should be recorded in the state and the log.'],
        ],
      ),
      { goDeeper: [TEMPORAL] },
    ),
    piece(
      'Agents as nodes, not as conversationalists',
      [
        P('This is how state graphs tame multi-agent systems. Each **agent becomes a node**, with a declared input and output in the state. The routing between them is a **conditional edge** you wrote, not an emergent negotiation. You keep the benefit of specialists, and you lose the unpredictability of a free-form conversation.'),
        TABLE(
          ['Group chat', 'Agents as graph nodes'],
          ['Who speaks next is decided at run time', 'Declared in conditional edges'],
          ['Shared growing history', 'Each node receives only what it needs from the state'],
          ['Hard to cap cost per role', 'Counters in the state, enforced at edges'],
          ['Hard to test', 'Each agent node is a function with fixtures'],
        ),
        NOTE('This is the pattern most production multi-agent systems converge on: specialists as nodes in an explicit graph, with human approval at the risky edges.')
      ],
      mc(
        'q6',
        'A production multi-agent system needs predictable paths, cost caps per role, testable parts and approval before external actions. What design fits?',
        ['A state graph with each agent as a node, conditional edges enforcing the limits, and an interrupting approval node before external actions', 'Every requirement maps onto an explicit element of the graph.'],
        [
          ['An open group chat with all the agents present', 'Paths, costs and testing are all harder to control.'],
          ['One agent with every tool and no limits', 'That gives up both specialisation and control.'],
          ['A fixed pipeline with no branching', 'It cannot express the conditional routing or the approval wait.'],
        ],
      ),
      { goDeeper: [AGENT_FRAMEWORK] },
    ),
  ],
  summary: [
    'A state graph makes the state and the possible paths explicit: nodes are functions over a typed state, and conditional edges declare what runs next.',
    'Design the state shape first, and keep control counters (steps, cost, handoffs) in it so edges can enforce limits durably.',
    'Checkpointing after each node gives resume, inspection, rewind and the ability to pause for a human approval that arrives much later.',
    'Making each agent a node with declared inputs and outputs gives specialisation with predictable routing, per-role limits and testable parts.',
  ],
  goDeeper: [LANGGRAPH, TEMPORAL, AGENT_FRAMEWORK],
})
