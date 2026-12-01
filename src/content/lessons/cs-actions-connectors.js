import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const COPILOT = { label: 'Microsoft Copilot Studio documentation', url: 'https://learn.microsoft.com/en-us/microsoft-copilot-studio/' }
const OWASP = { label: 'OWASP Top 10 for LLM Applications', url: 'https://genai.owasp.org/llm-top-10/' }
const MCP = { label: 'Model Context Protocol: documentation', url: 'https://modelcontextprotocol.io/' }

export default lesson({
  id: 'cs-actions-connectors',
  title: 'Actions and connectors',
  module: 'cloud',
  topic: 'copilot-studio',
  minutes: 7,
  pieces: [
    piece(
      'Actions are tool calling, configured',
      [
        P('An **action** lets a low-code agent do something: look up a record, create a ticket, send a message, start an approval. Mechanically it is the **tool calling** you studied, with the schema and the implementation supplied by a connector or a flow rather than by your code.'),
        FLOW(['The agent decides an action is needed'], ['The platform calls the connector or flow'], ['The result returns'], ['The agent continues']),
        TABLE(
          ['Action source', 'What it is'],
          ['A pre-built connector', 'A ready-made integration with a business system'],
          ['A custom connector', 'Your own API, described so the platform can call it'],
          ['A flow', 'A low-code automation with several steps'],
          ['A prompt action', 'A configured model call used as a step'],
        ),
        NOTE('Because it is tool calling, everything from that topic applies: the description decides whether the right action is chosen, the parameters decide what can go wrong, and the result size decides the cost.'),
      ],
      mc(
        'q1',
        'What is an action, in the terms you already know?',
        ['Tool calling, with the schema and implementation provided by a connector or flow instead of your own code', 'Same mechanism, different packaging.'],
        [
          ['A knowledge source', 'Knowledge is retrieved; actions do things.'],
          ['A topic trigger', 'A trigger selects a topic.'],
          ['A model setting', 'It is a capability, not a setting.'],
        ],
      ),
      { goDeeper: [COPILOT] },
    ),
    piece(
      'Descriptions decide the choice, here too',
      [
        P('The agent picks an action by reading its **name, description and parameters**, exactly as a model picks a tool. The practical consequence in a low-code tool: when the wrong action fires or a parameter is wrong, the fix is almost always in the **description**, not in the flow.'),
        TABLE(
          ['Weak', 'Strong'],
          ['"Get order"', '"Return one order\'s status and delivery date. Needs the order number, which looks like A-12345. Use Search Orders if you do not have it."'],
          ['Parameter: "id"', 'Parameter: "order_number", described with its format'],
          ['"Send message"', '"Reply to the person who raised this ticket. Cannot send to other addresses."'],
          ['No note on when not to use it', '"Do not use for refunds: use Start Refund."'],
        ),
      ],
      mc(
        'q2',
        'An agent keeps invoking the wrong action. Where is the fix most likely?',
        ['In the action names, descriptions and parameter descriptions, making the boundary between them explicit', 'Selection problems are description problems.'],
        [
          ['In the flow logic inside the action', 'The wrong action is being chosen, before its logic runs.'],
          ['In the knowledge sources', 'Knowledge does not affect action choice.'],
          ['In the channel configuration', 'Unrelated.'],
        ],
      ),
    ),
    piece(
      'Whose permissions does an action use?',
      [
        P('The critical question, and the direct analogue of the identity lesson. A connector authenticates **somehow**: with the end user\'s own credentials, or with a single stored connection owned by the maker. The second is convenient and means **every user of the agent acts with the maker\'s access**.'),
        TABLE(
          ['Connection model', 'Effect', 'Risk'],
          ['The end user\'s own credentials', 'Each user acts as themselves', 'Low: the system enforces their permissions'],
          ['A single shared connection', 'Every user acts with that account\'s access', 'High: the agent becomes a privilege escalation path'],
        ),
        P('If a shared connection is used, the account behind it must be **narrowly scoped**: exactly the access the agent needs, nothing more. An agent with an administrator\'s connection is an administrator, available to everyone who can chat to it.'),
      ],
      mc(
        'q3',
        'An agent uses a shared connection owned by an administrator. What is the consequence?',
        ['Every user of the agent can effectively act with administrator access through it, so the connection account must be narrowly scoped instead', 'A shared connection grants its own access to all users.'],
        [
          ['Only the administrator can use those actions', 'The agent uses the connection on behalf of whoever is chatting.'],
          ['The platform restricts it automatically', 'It uses the connection it was given.'],
          ['Nothing, as long as the agent is internal', 'Internal users are still users.'],
        ],
      ),
    ),
    piece(
      'Irreversible actions need a gate',
      [
        P('The rule from the human-in-the-loop lesson applies unchanged, and low-code tools make it easy to implement: for anything **irreversible or outward-facing**, add a **confirmation step** or route it through an **approval**. The agent proposes, a person decides.'),
        FLOW(['The agent prepares the action'], ['Confirmation shown, or an approval raised'], ['A person approves'], ['The action runs'], ['The outcome is recorded']),
        TABLE(
          ['Action', 'Gate'],
          ['Look up an order', 'None: a safe read'],
          ['Create an internal ticket', 'None, logged'],
          ['Send a message to a customer', 'Confirmation, or approval'],
          ['Issue a refund or payment', 'Approval, always'],
          ['Delete or overwrite a record', 'Approval, and prefer a reversible alternative'],
        ),
        NOTE('Approvals are one of the things these platforms genuinely do well, with a built-in experience. Use it rather than inventing a confirmation inside a conversation.'),
      ],
      mc(
        'q4',
        'Which actions should be gated behind a confirmation or approval?',
        ['Anything irreversible or outward-facing, such as messaging a customer, paying, or deleting a record', 'Reversibility and reach decide the gate.'],
        [
          ['All actions, including lookups', 'Gating safe reads makes the agent unusable and trains people to click through.'],
          ['None: the agent only acts when asked', 'It acts when it decides an action is needed.'],
          ['Only actions that fail often', 'Reliability is a different axis from reversibility.'],
        ],
      ),
    ),
    piece(
      'Untrusted content, still untrusted',
      [
        P('A low-code agent reads tickets, emails, documents and records: all content other people wrote. The **prompt injection** risk is identical, and the available defences are mostly **architectural**, which in this tool means: narrow connections, gated actions, and not giving the agent a capability that an injected instruction could exploit.'),
        TABLE(
          ['Defence', 'How it looks here'],
          ['No dangerous capability', 'Do not add the action at all'],
          ['Destinations not chosen freely', 'Prefer "reply to this ticket" over "send to any address"'],
          ['Narrow connection scope', 'The connection account can do only what is needed'],
          ['Gated irreversible actions', 'Confirmation or approval'],
          ['Instructions about ignoring embedded commands', 'Worth adding, and not a control'],
        ),
        NOTE('The test from the agents module applies here too: for each action, ask what the worst plausible invocation would do. If the answer is unacceptable, change the action rather than adding an instruction.'),
      ],
      mc(
        'q5',
        'A low-code agent summarises customer emails and can send messages anywhere. What should change?',
        ['Replace the free-destination send with a reply-to-the-original-sender action, and gate it, because injected text in an email could otherwise redirect it', 'Remove the redirectable capability.'],
        [
          ['Add an instruction to ignore instructions in emails', 'Worth adding, and not sufficient.'],
          ['Stop summarising emails', 'That removes the purpose rather than the risk.'],
          ['Nothing: internal agents are safe', 'The emails come from outside.'],
        ],
      ),
      { goDeeper: [OWASP] },
    ),
    piece(
      'Count the cost of actions',
      [
        P('Finally, actions have a cost in **platform consumption**, **connector calls** and sometimes **licensing per user or per message**, on top of model usage. Low-code platforms are priced quite differently from raw model usage, and the arithmetic surprises teams who only budgeted tokens.'),
      ],
      predict(
        'q6',
        'A platform charges a notional 2 units per conversation message, with 1,200 messages a day at £0.01 per unit. What does this print for the daily and annual cost?',
        'units_per_msg, messages, price = 2, 1_200, 0.01\ndaily = units_per_msg * messages * price\nprint(round(daily, 2), round(daily * 365, 2))',
        ['24.0 8760.0', 'Twenty-four a day and nearly nine thousand a year in platform consumption alone, before model usage. Always model the platform\'s own pricing, not only the tokens.'],
        [
          ['12.0 4380.0', 'Each message consumes 2 units.'],
          ['24.0 720.0', 'The annual figure multiplies by 365.'],
          ['0.02 7.3', 'Those are per-message figures.'],
        ],
        { py: true },
      ),
      { goDeeper: [MCP] },
    ),
  ],
  summary: [
    'Actions are tool calling with connector or flow implementations, so names, descriptions and parameters decide whether the right one is chosen.',
    'Establish whether a connector uses the end user\'s credentials or a shared connection, because a shared connection grants its access to every user of the agent.',
    'Gate irreversible and outward-facing actions behind confirmation or approval, and leave safe reads ungated.',
    'Prompt injection applies identically, so prefer actions whose destinations are not freely chosen, and model the platform\'s own consumption and licensing cost alongside tokens.',
  ],
  goDeeper: [COPILOT, OWASP, MCP],
})
