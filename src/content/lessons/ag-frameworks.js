import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece } from '../kit.js'

const LANGGRAPH = { label: 'LangGraph (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/langgraph' }
const AGENT_FRAMEWORK = { label: 'Microsoft Agent Framework (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/agent-framework' }
const AUTOGEN = { label: 'AutoGen (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/autogen' }
const ANTHROPIC = { label: 'Anthropic: Building Effective Agents', url: 'https://www.anthropic.com/research/building-effective-agents' }

export default lesson({
  id: 'ag-frameworks',
  title: 'Frameworks: LangGraph and Microsoft Agent Framework',
  module: 'agents',
  topic: 'agentic-ai',
  minutes: 7,
  pieces: [
    piece(
      'What a framework actually gives you',
      [
        P('You have seen that the agent loop is about twelve lines. So what are frameworks for? Not the loop. They exist for everything **around** it, which is where the real work lies in production.'),
        TABLE(
          ['What you get', 'Why it matters'],
          ['Durable state', 'Resume a run after a crash or a restart, instead of starting again'],
          ['Checkpoints and time travel', 'Inspect or rewind to any earlier step when debugging'],
          ['Human-in-the-loop pauses', 'Stop, wait for an approval that may come hours later, then continue'],
          ['Streaming and observability', 'Show progress to a user, and trace every step'],
          ['Composition', 'Branches, parallel paths, loops and sub-agents, without hand-rolling control flow'],
          ['Tool and model abstractions', 'Swap providers without rewriting the agent'],
        ),
        NOTE('If you need none of these, do not add a framework. A plain loop with your own state is easier to read, debug and keep.'),
      ],
      mc(
        'q1',
        'What is the strongest reason to adopt an agent framework?',
        ['The surrounding machinery: durable state, checkpoints, human-in-the-loop pauses, streaming and tracing', 'The loop is trivial, and the production concerns are not.'],
        [
          ['The loop is too complex to write', 'It is about a dozen lines.'],
          ['Frameworks make the model more capable', 'The model is unchanged.'],
          ['They remove the need for limits and guardrails', 'They help you implement them: you still have to decide them.'],
        ],
      ),
      { goDeeper: [ANTHROPIC] },
    ),
    piece(
      'LangGraph: the agent as a graph',
      [
        P('**LangGraph** models an agent as a **state graph**. You define a **state** shape, write **nodes** (functions that receive the state and return updates to it), and connect them with **edges**, which may be conditional. The framework runs the graph, persists the state at each step, and lets you interrupt and resume.'),
        CODE('# conceptual shape\ngraph = StateGraph(AgentState)\ngraph.add_node("plan", plan_node)\ngraph.add_node("act", act_node)\ngraph.add_node("review", review_node)\ngraph.add_edge("plan", "act")\ngraph.add_conditional_edges("act", needs_more, {"yes": "act", "no": "review"})\napp = graph.compile(checkpointer=store)'),
        P('The graph model is explicit, which is its strength: the possible paths are visible in the code, and a conditional edge is a decision you can read, test and reason about.'),
      ],
      mc(
        'q2',
        'In a LangGraph-style framework, what is a node?',
        ['A function that receives the current state and returns an update to it', 'Nodes are steps, and edges decide what runs next.'],
        [
          ['A separate language model', 'A node may call a model, but it is a step in the graph.'],
          ['A database table', 'State may be persisted, but a node is a step.'],
          ['A user of the system', 'Nodes are code.'],
        ],
      ),
      { goDeeper: [LANGGRAPH] },
    ),
    piece(
      'Microsoft Agent Framework',
      [
        P('**Microsoft Agent Framework** is Microsoft\'s open-source framework for building agents and multi-agent systems, bringing together the lineage of **Semantic Kernel** (enterprise integration, plugins, .NET and Python) and **AutoGen** (multi-agent conversation patterns). It emphasises what enterprises ask for: identity and authentication, connectors to business systems, observability, and deployment alongside Azure services, including the Foundry Agent Service you will meet in the cloud module.'),
        TABLE(
          ['Emphasis', 'What it means in practice'],
          ['Enterprise integration', 'Connectors, plugins and identity built in rather than bolted on'],
          ['Multi-agent patterns', 'Group chat, hand-offs and orchestration, inherited from AutoGen'],
          ['Observability', 'Tracing and telemetry aligned with standard tooling'],
          ['Languages', 'Python and .NET, which matters in Microsoft-centred organisations'],
        ),
        NOTE('These projects move quickly, and names and APIs change. Treat this lesson as a map of what each is **for**, and read the current documentation for how.'),
      ],
      mc(
        'q3',
        'Which lineage does Microsoft Agent Framework bring together?',
        ['Semantic Kernel\'s enterprise integration and AutoGen\'s multi-agent conversation patterns', 'It consolidates both lines of work into one framework.'],
        [
          ['PyTorch and TensorFlow', 'Those are deep learning frameworks, not agent frameworks.'],
          ['Docker and Kubernetes', 'Those are container tools.'],
          ['scikit-learn and pandas', 'Those are classical data and machine learning libraries.'],
        ],
      ),
      { goDeeper: [AGENT_FRAMEWORK, AUTOGEN] },
    ),
    piece(
      'The landscape, briefly',
      [
        P('You will meet others, and they cluster into recognisable kinds. Choosing between them matters far less than understanding the loop they wrap.'),
        TABLE(
          ['Kind', 'Examples', 'Suits'],
          ['Graph and state machines', 'LangGraph', 'Explicit control flow, durability, human-in-the-loop'],
          ['Enterprise frameworks', 'Microsoft Agent Framework (with Semantic Kernel and AutoGen)', 'Microsoft-centred organisations, multi-agent patterns'],
          ['Lightweight SDKs', 'Provider-supplied agent SDKs', 'Getting a single agent running quickly'],
          ['Hosted agent services', 'Foundry Agent Service, Bedrock Agents', 'Less infrastructure to run yourself'],
          ['No framework', 'Your own loop plus a state object', 'Simple, short-running agents'],
        ),
      ],
      mc(
        'q4',
        'You need an agent that pauses for a manager\'s approval, which may arrive the next day, and then continues. What capability is essential?',
        ['Durable state with interrupt and resume, so the run can be persisted and continued later', 'An in-memory loop would lose everything when the process ends.'],
        [
          ['A larger context window', 'The problem is persistence, not context size.'],
          ['More tools', 'Tools do not make a run survive a restart.'],
          ['A faster model', 'Speed does not help with a day-long wait.'],
        ],
      ),
    ),
    piece(
      'The questions to ask before adopting one',
      [
        P('Frameworks are a long-term commitment, so interrogate them before you build on one:'),
        TABLE(
          ['Question', 'Why it matters'],
          ['Can I see and control the exact prompt sent?', 'If not, you cannot debug or tune behaviour'],
          ['Where does state live, and can I inspect and resume it?', 'This is the main reason to adopt a framework at all'],
          ['How do I trace a single run end to end?', 'You will need this on your first production incident'],
          ['How are limits, retries and timeouts configured?', 'These are your cost and safety controls'],
          ['How much does it cost to leave?', 'Deep coupling to a fast-moving project is a real risk'],
        ),
        NOTE('A framework that hides the prompt is a framework you cannot debug. That one question eliminates a surprising number of candidates.'),
      ],
      mc(
        'q5',
        'Why insist on being able to see the exact prompt a framework sends?',
        ['Because almost all agent behaviour comes from the prompt, so if you cannot see it you cannot diagnose or improve what the agent does', 'Hidden prompts make behaviour unexplainable.'],
        [
          ['To copy it into a competitor\'s product', 'The reason is debugging your own system.'],
          ['Because prompts must be printed for compliance', 'Logging is useful, but the point here is debuggability.'],
          ['To reduce token cost automatically', 'Visibility helps you reduce it, but it is not automatic.'],
        ],
      ),
    ),
    piece(
      'A sensible progression',
      [
        P('What experienced teams tend to do, and what this course recommends:'),
        FLOW(['Write the loop yourself first', 'understand it'], ['Hit a real limitation', 'durability, pauses, tracing'], ['Adopt a framework for that', 'not before'], ['Keep your own state and prompts explicit', 'so you can leave']),
        P('Building the loop once by hand is the best investment in this topic. After that, every framework reads as a set of answers to problems you have already felt, and you can judge the answers instead of accepting them.'),
      ],
      mc(
        'q6',
        'What is the recommended progression for a team new to agents?',
        ['Build the loop by hand first, adopt a framework when a concrete limitation appears, and keep prompts and state explicit so leaving is possible', 'Understanding first, then tooling for the problems you actually have.'],
        [
          ['Choose the most popular framework before understanding the loop', 'Then you cannot judge what it is doing for you.'],
          ['Avoid frameworks permanently on principle', 'Durability, pauses and tracing are genuinely hard to build well.'],
          ['Use several frameworks at once for flexibility', 'That multiplies complexity without adding capability.'],
        ],
      ),
    ),
  ],
  summary: [
    'Frameworks are not for the loop, which is trivial. They provide durable state, checkpoints, human-in-the-loop pauses, streaming, tracing and composition.',
    'LangGraph models an agent as a state graph of nodes and conditional edges, with persistence and interrupt and resume.',
    'Microsoft Agent Framework consolidates Semantic Kernel\'s enterprise integration with AutoGen\'s multi-agent patterns, for Python and .NET.',
    'Insist on visible prompts, inspectable state, end-to-end tracing and configurable limits. Build the loop yourself first, and adopt a framework for a limitation you have actually hit.',
  ],
  goDeeper: [LANGGRAPH, AGENT_FRAMEWORK, AUTOGEN, ANTHROPIC],
})
