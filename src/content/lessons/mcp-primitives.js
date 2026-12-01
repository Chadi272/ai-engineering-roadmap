import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const MCP = { label: 'Model Context Protocol: tools, resources and prompts', url: 'https://modelcontextprotocol.io/' }
const SDK = { label: 'MCP Python SDK (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/python-sdk' }
const SERVERS = { label: 'MCP reference servers (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/servers' }

export default lesson({
  id: 'mcp-primitives',
  title: 'Tools, resources and prompts',
  module: 'agents',
  topic: 'mcp',
  minutes: 7,
  pieces: [
    piece(
      'Three things a server can offer',
      [
        P('An MCP server exposes capabilities as three distinct **primitives**, and the distinction is about **who decides to use them**.'),
        TABLE(
          ['Primitive', 'What it is', 'Who initiates it'],
          ['Tool', 'An action the model can invoke, with typed arguments', 'The **model** decides'],
          ['Resource', 'Data the host can read, identified by a URI', 'The **host or user** decides'],
          ['Prompt', 'A reusable prompt template the server provides', 'The **user** chooses it'],
        ),
        NOTE('That one column is the whole lesson. If the model should choose when to use it, make it a tool. If the application or the user chooses, make it a resource or a prompt.'),
      ],
      mc(
        'q1',
        'What primarily distinguishes a tool from a resource in MCP?',
        ['A tool is invoked by the model\'s decision, while a resource is data the host or user chooses to read', 'The initiator is the defining difference.'],
        [
          ['Tools return text and resources return numbers', 'Both can return many content types.'],
          ['Tools are local and resources are remote', 'Either can be either.'],
          ['Resources cannot be read by the model', 'Their content can be given to the model: the host decides when.'],
        ],
      ),
      { goDeeper: [MCP] },
    ),
    piece(
      'Tools: actions with schemas',
      [
        P('A tool has a **name**, a **description** the model reads to decide whether to use it, an **input schema** for its arguments, and a result. In the Python SDK, a decorated function supplies all of it: the type hints become the schema and the docstring becomes the description.'),
        CODE('from mcp.server import MCPServer\n\nmcp = MCPServer("Demo")\n\n@mcp.tool()\ndef add(a: int, b: int) -> int:\n    """Add two numbers."""\n    return a + b'),
        P('Notice what you did not write: no JSON Schema, no argument parsing, no validation. The signature **is** the schema, which is why clear type hints and a precise docstring matter so much.'),
      ],
      snippet(
        'q2',
        'Write the decorator line that registers a function as an MCP tool on a server named `mcp` (using the Python SDK style shown above).',
        {
          placeholder: '@mcp. ...',
          accept: ['@mcp.tool()', '@mcp.tool'],
          hint: 'It is a decorator on the server object, named after the primitive.',
          near: [[/^@mcp\.resource\(\)$/, 'That registers a resource, which the host reads. A model-invoked action is a tool.']],
          correct: 'Yes. The function\'s type hints become the input schema and its docstring becomes the description the model reads.',
          wrong: 'Not quite. Use @mcp.tool() above the function.',
        },
      ),
    ),
    piece(
      'Resources: data behind a URI',
      [
        P('A **resource** is addressable data: a file, a record, a report, a configuration. It is identified by a **URI**, and the server can offer **templated** URIs with parameters. Resources suit content the application wants to **attach to the context** deliberately, rather than something the model fetches on a whim.'),
        CODE('@mcp.resource("greeting://{name}")\ndef greeting(name: str) -> str:\n    """Greet someone by name."""\n    return f"Hello, {name}!"'),
        TABLE(
          ['Good as a resource', 'Better as a tool'],
          ['The contents of a known file path', 'Search across files for a phrase'],
          ['A customer record by id, to attach to the context', 'Create or update a customer record'],
          ['Today\'s configuration', 'Change the configuration'],
        ),
      ],
      mc(
        'q3',
        'Why is "search the wiki for a phrase" better as a tool than a resource?',
        ['The model needs to decide when to search and with what query, which is a model-initiated action rather than a fixed piece of addressable data', 'Searching takes arguments the model chooses at run time.'],
        [
          ['Because resources cannot return text', 'They return text perfectly well.'],
          ['Because searching is always slow', 'Speed is not what decides the primitive.'],
          ['Because resources are only for local files', 'A resource can wrap anything addressable.'],
        ],
      ),
    ),
    piece(
      'Prompts: templates the user picks',
      [
        P('A **prompt** is a named, reusable prompt template that the server offers and the **user** selects, usually appearing in the host as a command or a menu item. It can take arguments and can embed resources. It is how a server ships expertise: the author of a Git server knows the best wording for "write a commit message from this diff" better than each user does.'),
        CODE('@mcp.prompt()\ndef review_diff(diff: str) -> str:\n    """Review a code diff for correctness and risk."""\n    return f"Review this diff. List bugs first, then risks.\\n\\n{diff}"'),
      ],
      mc(
        'q4',
        'What is the point of the prompt primitive?',
        ['A server can ship well-crafted, reusable prompt templates that the user selects, so expertise about using that system travels with it', 'The server author knows their own domain best.'],
        [
          ['It replaces the host\'s system prompt', 'It is an additional, user-chosen template.'],
          ['It lets the server force the model to behave a certain way', 'The user chooses to use it, and the host remains in control.'],
          ['It is the only way to send text to the model', 'Tools and resources also contribute content.'],
        ],
      ),
    ),
    piece(
      'Choosing between them',
      [
        P('A practical decision procedure. Ask who should decide, then what it does:'),
        FLOW(['Should the model decide when to use it?', 'tool'], ['Is it addressable data the app attaches?', 'resource'], ['Is it a wording the user invokes?', 'prompt']),
        TABLE(
          ['Capability', 'Primitive', 'Why'],
          ['Read the file at this path', 'Resource', 'Addressable data the host chooses'],
          ['Write to a file', 'Tool', 'An action with side effects, chosen by the model'],
          ['List open tickets for this customer', 'Tool', 'The model decides when and for whom'],
          ['Attach this specific ticket to the context', 'Resource', 'The user or host picks it'],
          ['"Summarise this repository\'s recent changes"', 'Prompt', 'A wording the user invokes'],
        ),
      ],
      mc(
        'q5',
        'Your server wraps a document store. The host wants to let users attach a specific document to the conversation by id. Which primitive fits?',
        ['A resource with a templated URI containing the document id', 'The user chooses the document, and it is addressable data.'],
        [
          ['A tool, so the model fetches whichever document it likes', 'The user is choosing, and letting the model pick defeats the intent.'],
          ['A prompt', 'A prompt is a wording, not the document itself.'],
          ['None: documents cannot be exposed over MCP', 'Resources exist for exactly this.'],
        ],
      ),
      { goDeeper: [SERVERS] },
    ),
    piece(
      'Keep the surface small',
      [
        P('A final piece of judgement that matters more than the taxonomy. Every tool you expose enters the model\'s prompt and competes for its attention, and the model\'s accuracy at choosing degrades as the list grows. Prefer **few, well-named, well-described tools** over many fine-grained ones, and group related operations behind one tool with a clear parameter when that is natural.'),
      ],
      predict(
        'q6',
        'Each tool definition averages 90 tokens in the prompt. What does this print for the prompt cost of 6 tools and of 40 tools?',
        'per_tool = 90\nprint(6 * per_tool, 40 * per_tool)',
        ['540 3600', 'Forty tools add 3,600 tokens to **every** call in the agent loop, as well as making the choice harder. A small, well-chosen surface is cheaper and more accurate.'],
        [
          ['90 90', 'Each tool contributes its own definition.'],
          ['540 540', 'Forty tools cost far more than six.'],
          ['6 40', 'Those are the tool counts, not token counts.'],
        ],
        { py: true },
      ),
    ),
  ],
  summary: [
    'MCP has three primitives, distinguished by who initiates them: tools (the model decides), resources (the host or user chooses addressable data) and prompts (the user invokes a template).',
    'In the Python SDK a decorated function becomes a tool, with its type hints as the schema and its docstring as the description.',
    'Resources are URI-addressed data, and may be templated. Prompts let a server ship expertise about using its own system.',
    'Keep the exposed surface small: every tool definition costs tokens on every call and makes the model\'s choice harder.',
  ],
  goDeeper: [MCP, SDK, SERVERS],
})
