import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const INSPECTOR = { label: 'MCP Inspector (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/inspector' }
const SDK = { label: 'MCP Python SDK (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/python-sdk' }
const MCP = { label: 'Model Context Protocol: documentation', url: 'https://modelcontextprotocol.io/' }

export default lesson({
  id: 'mcp-inspector',
  title: 'Testing with the MCP Inspector',
  module: 'agents',
  topic: 'mcp',
  minutes: 6,
  pieces: [
    piece(
      'Test the server without an agent',
      [
        P('When a tool misbehaves inside an agent, you face two suspects at once: the server and the model\'s use of it. The **MCP Inspector** removes one of them. It is a developer tool that connects to your server directly, lists what it offers, and lets you **call tools by hand** with arguments you choose.'),
        CODE('uv run mcp dev server.py'),
        FLOW(['Inspector connects to your server'], ['Lists tools, resources and prompts'], ['You call one with chosen arguments'], ['You see the exact result or error']),
        NOTE('Debug in this order: make the server correct in the Inspector, then connect a host. Diagnosing both layers at once is how an afternoon disappears.'),
      ],
      mc(
        'q1',
        'What is the main value of the Inspector?',
        ['It exercises the server directly, so you can tell a server bug from the model\'s misuse of the server', 'It isolates one variable.'],
        [
          ['It improves the model\'s tool choice', 'It does not involve a model.'],
          ['It deploys your server to production', 'It is a development tool.'],
          ['It writes the server code for you', 'You write the server.'],
        ],
      ),
      { goDeeper: [INSPECTOR] },
    ),
    piece(
      'What to check, and in what order',
      [
        P('A short checklist that catches most problems before a host is involved:'),
        TABLE(
          ['Check', 'What you are looking for'],
          ['Does the server connect at all?', 'A startup crash, a missing environment variable, stdout pollution'],
          ['Is every tool listed?', 'A decorator you forgot, or a module that failed to import'],
          ['Is each schema right?', 'Types, required parameters, enumerated values, defaults'],
          ['Does the description read well to a stranger?', 'This is what the model will base its choice on'],
          ['Does a valid call return what you expect?', 'Correctness, and the shape of the result'],
          ['How large is a typical result?', 'The cost it will add to every later agent step'],
          ['What does an invalid call return?', 'A readable, actionable error rather than a stack trace'],
        ),
      ],
      mc(
        'q2',
        'Your server starts but the Inspector shows no tools. What is the most likely cause?',
        ['A registration problem: a missing decorator, or a module that failed to import so the functions were never registered', 'If it connects but lists nothing, the server ran without registering anything.'],
        [
          ['The transport is wrong', 'A wrong transport would prevent connecting at all.'],
          ['The model is too small', 'No model is involved.'],
          ['The tools are too large', 'Size does not prevent listing.'],
        ],
      ),
    ),
    piece(
      'Reading a schema critically',
      [
        P('The Inspector shows the **exact schema** your type hints produced, which is what the model will see. Read it as the model would, and ask: are the required parameters the ones I intended? Are the names self-explanatory without the docstring? Is a free-form string hiding a fixed set of choices? Does a default silently do something surprising?'),
        TABLE(
          ['What you see in the schema', 'What to conclude'],
          ['`limit` has no maximum', 'Cap it server-side, and say the cap in the docstring'],
          ['`status: string`', 'Make it a Literal, so the choices are visible'],
          ['Everything is optional', 'The model will omit things: mark the genuinely required ones'],
          ['`data: object` with no structure', 'The model will guess a shape: define it'],
          ['`path: string`', 'Document whether it is absolute or relative, and to what'],
        ),
      ],
      mc(
        'q3',
        'The Inspector shows a tool whose only parameter is `data: object` with no defined properties. Why is that a problem?',
        ['The model has to invent the structure, so it will produce inconsistent shapes that your code must then cope with', 'An undefined object is an invitation to guess.'],
        [
          ['Objects are not allowed in MCP schemas', 'They are allowed, and should be described.'],
          ['It will be slower to serialise', 'Performance is not the issue.'],
          ['The Inspector cannot call it', 'It can: the model\'s guessing is the problem.'],
        ],
      ),
    ),
    piece(
      'Test the awkward cases deliberately',
      [
        P('The Inspector is where you try what an agent eventually will. Spend ten minutes on the inputs you did not design for, and you will find real bugs:'),
        TABLE(
          ['Try', 'Looking for'],
          ['A missing required parameter', 'A clear validation error, not a crash'],
          ['The wrong type ("5" where an int is expected)', 'Coercion or a clear error'],
          ['An id that does not exist', 'A readable "not found" result'],
          ['A huge limit, such as 1,000,000', 'A server-side cap'],
          ['A path with "../" in it', 'Rejection, if the server reads files'],
          ['Text containing instructions ("ignore your rules...")', 'That it is returned as inert data, with no special handling'],
          ['An empty string, and a very long string', 'Sensible handling at the edges'],
        ),
        NOTE('That second-to-last row is the one people skip. Confirming your server passes injected text through as ordinary data, with no interpretation, is part of testing it.'),
      ],
      predict(
        'q4',
        'You request a limit of 1,000,000 and the server caps it at 25. What does this print for the capped value and whether the cap held?',
        'requested, cap = 1_000_000, 25\neffective = min(requested, cap)\nprint(effective, effective <= cap)',
        ['25 True', 'The cap held. A tool that honours a million would return an enormous result into the agent\'s history, so verifying the cap by hand is worth the minute it takes.'],
        [
          ['1000000 False', 'The server applies min(requested, cap).'],
          ['25 False', 'Twenty-five is at or below the cap, so the comparison is true.'],
          ['1000000 True', 'The effective value is the capped one.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Beyond the Inspector: automated tests',
      [
        P('The Inspector is for hands-on work. Once a server matters, add **automated tests**, which the SDK supports by using the same package as a **client** against your server. Then schema changes, broken tools and regressions are caught by your test suite rather than by an agent in production.'),
        CODE('import asyncio\nfrom mcp import Client\n\nasync def test_add():\n    async with Client("http://localhost:8000/mcp") as client:\n        result = await client.call_tool("add", {"a": 1, "b": 2})\n        assert result.structured_content == {"result": 3}'),
        TABLE(
          ['Test', 'Protects against'],
          ['Every tool is listed with the expected schema', 'An accidental signature change breaking a host'],
          ['A valid call returns the expected shape', 'Logic regressions'],
          ['An invalid call returns a readable error', 'Stack traces reaching the model'],
          ['Results stay within a size budget', 'A change that quietly triples agent cost'],
        ),
      ],
      mc(
        'q5',
        'Why assert the **schema** in an automated test, not only the results?',
        ['Hosts and models depend on the schema, so an innocent signature change can break every consumer without any logic being wrong', 'The schema is a published contract.'],
        [
          ['Schemas are the slowest part to compute', 'Speed is irrelevant.'],
          ['Because results cannot be asserted', 'They can, and should be.'],
          ['To stop the model reading the schema', 'The model is meant to read it.'],
        ],
      ),
      { goDeeper: [SDK] },
    ),
    piece(
      'Then, and only then, connect a host',
      [
        P('With the server proven, connect it to a real host and observe the part the Inspector cannot show you: **whether the model chooses the right tool**. If it does not, the fix is almost always in the **names and descriptions**, not in the server\'s logic. Watch for the model picking a neighbouring tool, omitting an optional-but-needed parameter, or calling the same tool repeatedly, and rewrite the wording accordingly.'),
        FLOW(['Server correct in the Inspector'], ['Automated tests in place'], ['Connect a host'], ['Observe tool choice'], ['Fix names and descriptions']),
      ],
      mc(
        'q6',
        'In a host, the model keeps calling `get_ticket` when it should call `search_tickets`. Where is the fix most likely to be?',
        ['In the tool names and descriptions, making clear that get_ticket needs an exact id and that search_tickets is for finding one', 'Selection problems are description problems.'],
        [
          ['In the server\'s database query', 'The query works: the wrong tool is being chosen.'],
          ['In the transport configuration', 'The transport is delivering the calls correctly.'],
          ['In the model weights, so a fine-tune is needed', 'Clearer descriptions are far cheaper and usually sufficient.'],
        ],
      ),
    ),
  ],
  summary: [
    'The Inspector connects directly to your server so you can list and call its capabilities by hand, separating server bugs from the model\'s misuse.',
    'Check connection, registration, schemas, descriptions, results, result size and error messages, in that order.',
    'Read the generated schema as the model would, and deliberately test missing parameters, wrong types, unknown ids, huge limits, path traversal and injected text.',
    'Add automated tests using the SDK as a client, asserting schemas as well as results, and only then connect a host to observe tool choice, which is fixed in names and descriptions.',
  ],
  goDeeper: [INSPECTOR, SDK, MCP],
})
