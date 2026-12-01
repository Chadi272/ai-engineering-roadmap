import { CODE, FLOW, NOTE, P, TABLE, arrange, fixbug, lesson, mc, piece, predict } from '../kit.js'

const SDK = { label: 'MCP Python SDK (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/python-sdk' }
const MCP = { label: 'Model Context Protocol: documentation', url: 'https://modelcontextprotocol.io/' }
const SERVERS = { label: 'MCP reference servers (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/servers' }

export default lesson({
  id: 'mcp-build-server',
  title: 'Building a server with the Python SDK',
  module: 'agents',
  topic: 'mcp',
  minutes: 8,
  pieces: [
    piece(
      'A complete server, in a dozen lines',
      [
        P('The SDK does the protocol work, so a working server is mostly ordinary Python. Create the server object, decorate your functions, and run it.'),
        CODE('from mcp.server import MCPServer\n\nmcp = MCPServer("Tickets")\n\n@mcp.tool()\ndef add(a: int, b: int) -> int:\n    """Add two numbers."""\n    return a + b\n\n@mcp.resource("greeting://{name}")\ndef greeting(name: str) -> str:\n    """Greet someone by name."""\n    return f"Hello, {name}!"'),
        P('There is no JSON Schema here, no request parsing and no validation code: the **type hints are the schema** and the **docstring is the description**. That is why the quality of your signatures and docstrings is the quality of your server.'),
        NOTE('SDK names and commands change between versions. The shape (a server object, decorated functions, a run command) is stable, but check the version in your folder or the current documentation for exact spellings.'),
      ],
      arrange(
        'q1',
        'Put the steps of building a first MCP server in order.',
        [
          [0, 'Install the SDK and create a server file'],
          [0, 'Create the server object with a name'],
          [0, 'Write type-hinted functions with docstrings, decorated as tools'],
          [0, 'Run it with the development command and open the Inspector'],
          [0, 'Call each tool and check the result and the schema'],
        ],
        {
          solution: 'Install and create the file, create the server, write decorated functions, run with the dev command, test each tool',
          correct: 'Yes. Testing each tool in the Inspector before connecting a host is the habit that saves the most time.',
          wrong: 'The server object must exist before functions can be registered on it, and it must run before you can call anything.',
        },
      ),
      { goDeeper: [SDK] },
    ),
    piece(
      'Write the signature for the model, not for yourself',
      [
        P('The model chooses tools by reading their names, descriptions and parameter names. So write them as documentation for a capable stranger. Be specific about **units, formats and allowed values**, and say what the tool is **for** and when **not** to use it.'),
        TABLE(
          ['Weak', 'Strong'],
          ['def get(id: str)', 'def get_ticket(ticket_id: str) with a docstring saying the format is "T-12345"'],
          ['"Does stuff with tickets."', '"Return one ticket\'s status, owner and last update. Use search_tickets if you do not have the id."'],
          ['def set_status(s: str)', 'def set_ticket_status(ticket_id: str, status: Literal["open", "pending", "closed"])'],
          ['def wait(t: int)', 'def wait(seconds: int) with the unit in the name'],
        ),
        CODE('from typing import Literal\n\n@mcp.tool()\ndef set_ticket_status(ticket_id: str, status: Literal["open", "pending", "closed"]) -> Ticket:\n    """Set a ticket\'s status. ticket_id looks like "T-12345".\n    Only these three statuses exist. Use add_comment to leave a note instead.\n    """'),
      ],
      mc(
        'q2',
        'Why use `Literal["open", "pending", "closed"]` rather than `str` for a status parameter?',
        ['The allowed values appear in the schema the model reads, and anything else is rejected before your code runs', 'It both guides the model and validates the input.'],
        [
          ['It makes the tool run faster', 'Speed is unaffected.'],
          ['It hides the valid values from the model', 'It does the opposite: it publishes them.'],
          ['It is required by the protocol', 'A plain string is allowed, just worse.'],
        ],
      ),
    ),
    piece(
      'Return small, structured results',
      [
        P('A tool result goes into the agent\'s message history and is resent on every later step, so **size is a recurring cost**. Return the fields that matter, as structured data, and summarise or paginate anything large. This single habit does more for agent cost and reliability than any prompt tuning.'),
        CODE('@mcp.tool()\ndef search_tickets(query: str, limit: int = 10) -> list[TicketSummary]:\n    """Search tickets. Returns at most 25 summaries, newest first."""\n    rows = db.search(query, limit=min(limit, 25))\n    return [TicketSummary(id=r.id, title=r.title, status=r.status) for r in rows]'),
        NOTE('Note the `min(limit, 25)`: never trust an argument from the model to bound your own output. Cap it server-side.'),
      ],
      predict(
        'q3',
        'A tool returns 40 full ticket records of 600 tokens each, instead of 10 summaries of 60 tokens. Over 6 remaining agent steps, what does this print for the extra tokens billed?',
        'full = 40 * 600\nsummaries = 10 * 60\nprint(full, summaries, (full - summaries) * 6)',
        ['24000 600 140400', 'The oversized result costs 24,000 tokens once, and because the history is resent, about 140,000 extra tokens across the remaining steps. One careless return value can dominate a run.'],
        [
          ['24000 600 23400', 'The difference is resent on each of the 6 remaining steps.'],
          ['600 24000 140400', 'The first two values are swapped.'],
          ['24000 600 24000', 'The cost recurs on every later step.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Errors the model can act on',
      [
        P('When something goes wrong, the model is your audience. An error message should say **what failed and what to try instead**, in plain language. A stack trace is noise; "no ticket T-999 exists, use search_tickets to find the id" is actionable.'),
      ],
      fixbug(
        'q4',
        'An agent repeatedly retries the same failing call. Find the faulty line, then pick the fix.',
        [
          [0, '@mcp.tool()'],
          [0, 'def get_ticket(ticket_id: str) -> Ticket:'],
          [1, '"""Return one ticket by id."""'],
          [1, 'return db.get(ticket_id)        # raises KeyError, surfaced as a stack trace'],
        ],
        4,
        'row = db.get_or_none(ticket_id); return row or error(f"No ticket {ticket_id}. Use search_tickets to find the id.")',
        [
          ['return db.get(ticket_id) or {}', 'An empty object tells the model nothing about what went wrong.'],
          ['try: return db.get(ticket_id)\\nexcept: pass', 'Silently returning nothing is worse than an error.'],
          ['return str(db.get(ticket_id))', 'Stringifying does not handle the missing case at all.'],
        ],
        {
          lineWhy: { 1: 'The decorator is correct.', 2: 'The signature is fine, with a typed id and return.', 3: 'The docstring could be richer, but it is not what causes the retries.' },
          correct: 'A raw exception reaches the model as noise it cannot act on, so it tries again. A readable error that names the problem and suggests the alternative tool lets the agent recover on its next step.',
        },
      ),
    ),
    piece(
      'Server-side limits and safety',
      [
        P('Your server is the **last line of defence**, because it cannot know whether the host is well behaved or whether the model was manipulated. Enforce everything that matters in the server itself:'),
        TABLE(
          ['Guard', 'Why'],
          ['Cap page sizes and result lengths', 'A model can always ask for a million rows'],
          ['Validate and canonicalise paths', 'So "../../etc/passwd" cannot escape the allowed root'],
          ['Scope by the authenticated identity', 'Not by an id the model supplies'],
          ['Make destructive operations explicit and narrow', 'No "run arbitrary SQL" tool unless you truly mean it'],
          ['Rate-limit per session', 'A loop will find any unbounded tool'],
          ['Timeout your own outbound calls', 'So a slow dependency does not hang the agent'],
        ),
        CODE('ROOT = Path("/workspace").resolve()\n\n@mcp.tool()\ndef read_file(relative_path: str) -> str:\n    """Read a text file inside the workspace."""\n    target = (ROOT / relative_path).resolve()\n    if not target.is_relative_to(ROOT):\n        return error("Path is outside the workspace.")\n    return target.read_text()[:20_000]'),
      ],
      mc(
        'q5',
        'Why resolve and check the path inside the server rather than instructing the model not to use "../"?',
        ['The server is the only place that can enforce it, since the model\'s behaviour can be confused or manipulated and the host cannot know your file layout', 'Enforcement belongs where the capability lives.'],
        [
          ['Because models cannot produce "../" strings', 'They can, and injected content can ask them to.'],
          ['Because the host always validates paths', 'The host does not know your server\'s root.'],
          ['To make reads faster', 'It is a safety check, not an optimisation.'],
        ],
      ),
    ),
    piece(
      'Making it real: lifecycle and configuration',
      [
        P('A production server needs a few more things. Hold **connections** (a database pool, an HTTP client) in a lifespan or startup hook rather than opening one per call. Take **credentials from the environment**, never from a tool argument. Log to **stderr** for stdio servers. Expose a **version** so hosts can tell which build they are talking to.'),
        CODE('# credentials come from the environment, not from arguments\nDB_URL = os.environ["TICKETS_DB_URL"]\n\n# never do this:\n# @mcp.tool()\n# def query(sql: str, db_password: str) -> list[dict]: ...'),
      ],
      mc(
        'q6',
        'Why must a tool never take a credential as a parameter?',
        ['The model would have to hold the secret in its context, where it can be logged, leaked in a reply or extracted by injected content', 'Credentials belong in the server\'s environment, out of the model\'s reach.'],
        [
          ['Because strings cannot hold passwords', 'They can: that is the danger.'],
          ['Because it would slow the call down', 'Speed is irrelevant here.'],
          ['Because the protocol forbids extra parameters', 'The protocol allows them, and the practice is still unsafe.'],
        ],
      ),
      { goDeeper: [SERVERS, MCP] },
    ),
  ],
  summary: [
    'With the Python SDK, a server is a server object plus decorated, type-hinted functions: the hints are the schema and the docstring is the description.',
    'Write names, parameters and docstrings for the model: specific units, formats, Literal choices, and when not to use the tool.',
    'Return small structured results and cap sizes server-side, because results are resent on every later agent step.',
    'Return readable, actionable errors, enforce paths, scopes, rate limits and timeouts in the server, and take credentials from the environment, never as tool arguments.',
  ],
  goDeeper: [SDK, MCP, SERVERS],
})
