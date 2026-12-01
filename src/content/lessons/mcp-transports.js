import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const MCP = { label: 'Model Context Protocol: transports', url: 'https://modelcontextprotocol.io/' }
const SDK = { label: 'MCP Python SDK (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/python-sdk' }

export default lesson({
  id: 'mcp-transports',
  title: 'Transports and the message flow',
  module: 'agents',
  topic: 'mcp',
  minutes: 7,
  pieces: [
    piece(
      'JSON-RPC underneath',
      [
        P('MCP messages are **JSON-RPC 2.0**. There are only three message kinds, which is why the protocol is easy to reason about: a **request** (has an id, expects a response), a **response** (carries the same id, with a result or an error), and a **notification** (no id, no reply expected).'),
        CODE('// request\n{"jsonrpc": "2.0", "id": 7, "method": "tools/call",\n "params": {"name": "add", "arguments": {"a": 1, "b": 2}}}\n\n// response\n{"jsonrpc": "2.0", "id": 7, "result": {"content": [{"type": "text", "text": "3"}]}}\n\n// notification (no id)\n{"jsonrpc": "2.0", "method": "notifications/tools/list_changed"}'),
        NOTE('The id is what pairs a response with its request, which matters because several requests can be in flight at once.'),
      ],
      mc(
        'q1',
        'What distinguishes a JSON-RPC notification from a request?',
        ['A notification has no id and expects no response', 'It is a one-way message, used for events such as a changed tool list.'],
        [
          ['A notification is always sent over HTTP', 'The transport is independent of the message kind.'],
          ['A notification carries no parameters', 'It can carry parameters.'],
          ['A notification must be sent first in a session', 'It can be sent at any time.'],
        ],
      ),
      { goDeeper: [MCP] },
    ),
    piece(
      'stdio: the local transport',
      [
        P('For a server on the same machine, the host **launches it as a subprocess** and they exchange JSON-RPC messages over **standard input and output**. There is no network, no port and no authentication beyond the operating system: the server runs as the local user and inherits their access.'),
        TABLE(
          ['Property', 'stdio'],
          ['Lifetime', 'One process per host session'],
          ['Discovery of the server', 'A command and arguments in the host\'s configuration'],
          ['Authentication', 'The local user\'s own access'],
          ['Suits', 'Files, local Git, local databases, personal data'],
        ),
        P('One practical trap: because stdout carries the protocol, a server must **never print anything else to stdout**. A stray `print()` for debugging corrupts the message stream. Logging goes to **stderr**.'),
      ],
      mc(
        'q2',
        'A stdio MCP server breaks as soon as a developer adds a `print("debug")` call. Why?',
        ['Standard output carries the JSON-RPC messages, so any extra text corrupts the stream. Diagnostics must go to stderr', 'The channel is shared with the protocol.'],
        [
          ['Printing is too slow for the protocol', 'Speed is not the issue: the stream becomes invalid.'],
          ['The host blocks all output', 'The host parses stdout as protocol messages.'],
          ['print is not allowed in Python servers', 'It is allowed, just not to stdout in a stdio server.'],
        ],
      ),
    ),
    piece(
      'Streamable HTTP: the remote transport',
      [
        P('For a server that runs elsewhere, MCP uses **Streamable HTTP**: the client posts JSON-RPC messages to an HTTP endpoint, and the server can respond with a single JSON reply or with a **stream** of events when it needs to send progress updates or server-initiated messages. (An older HTTP+SSE transport exists in earlier implementations; new deployments use Streamable HTTP.)'),
        CODE('# serve over HTTP\nuv run mcp run server.py --transport streamable-http\n\n# connect: a URL means Streamable HTTP\nasync with Client("http://localhost:8000/mcp") as client:\n    result = await client.call_tool("add", {"a": 1, "b": 2})'),
        TABLE(
          ['Property', 'Streamable HTTP'],
          ['Lifetime', 'A deployed service, shared by many sessions'],
          ['Discovery of the server', 'A URL'],
          ['Authentication', 'Your own: tokens, OAuth, mutual TLS, network policy'],
          ['Suits', 'Company services, multi-user hosts, anything not on the user\'s machine'],
        ),
      ],
      mc(
        'q3',
        'Why can a Streamable HTTP response be a stream of events rather than a single reply?',
        ['So the server can send progress updates and its own requests, such as sampling or elicitation, during a long-running call', 'A single response could not carry intermediate messages.'],
        [
          ['Because JSON is too large for one response', 'Size is not the reason.'],
          ['To avoid using JSON-RPC', 'The streamed events are still JSON-RPC messages.'],
          ['Because HTTP cannot return JSON', 'It can.'],
        ],
      ),
      { goDeeper: [SDK] },
    ),
    piece(
      'Choosing a transport',
      [
        P('The decision is usually obvious once stated plainly:'),
        FLOW(['Does the capability live on the user\'s machine?', 'stdio'], ['Is it a shared service for many users?', 'Streamable HTTP'], ['Does it need its own identity and audit?', 'Streamable HTTP']),
        TABLE(
          ['Requirement', 'Transport'],
          ['Read the user\'s local project files', 'stdio'],
          ['Query the company data warehouse', 'Streamable HTTP'],
          ['Zero deployment, runs on the laptop', 'stdio'],
          ['Central logging and per-user authorisation', 'Streamable HTTP'],
          ['Works when the user is offline', 'stdio'],
        ),
      ],
      mc(
        'q4',
        'You are building an MCP server over the company CRM, to be used by several internal AI applications. Which transport?',
        ['Streamable HTTP, deployed as a service with its own authentication and audit logging', 'A shared multi-user capability must not be a per-user subprocess.'],
        [
          ['stdio, launched on each user\'s laptop', 'Every user would need CRM credentials locally, with no central control.'],
          ['Either: it makes no difference', 'It changes authentication, scaling and auditing entirely.'],
          ['Neither: MCP cannot wrap a CRM', 'Wrapping business systems is a main use of MCP.'],
        ],
      ),
    ),
    piece(
      'The full message flow',
      [
        P('With the transport chosen, a session runs the same way in either case. Worth reading once end to end, because every debugging session follows this sequence:'),
        TABLE(
          ['Step', 'Message', 'Direction'],
          ['1', 'initialize (version, capabilities)', 'Client → server'],
          ['2', 'initialize result (version, capabilities)', 'Server → client'],
          ['3', 'notifications/initialized', 'Client → server'],
          ['4', 'tools/list, resources/list, prompts/list', 'Client → server'],
          ['5', 'the lists', 'Server → client'],
          ['6', 'tools/call with name and arguments', 'Client → server'],
          ['7', 'the result, or an error', 'Server → client'],
          ['8', 'notifications/tools/list_changed (any time)', 'Server → client'],
        ),
      ],
      predict(
        'q5',
        'A session initialises, lists tools, then makes 5 tool calls. Counting request-and-response pairs (and ignoring notifications), what does this print for the number of round trips?',
        'init, list_tools, calls = 1, 1, 5\nprint(init + list_tools + calls)',
        ['7', 'One initialise, one tool listing and five calls: seven round trips. Discovery is paid once per session, not per call.'],
        [
          ['5', 'The initialise and the tool listing are round trips too.'],
          ['6', 'Both the initialise and the listing precede the five calls.'],
          ['11', 'Each call is one round trip, not two.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Errors, timeouts and cancellation',
      [
        P('Operational details that decide whether your integration is pleasant or miserable. A server returns a **JSON-RPC error** for protocol problems (unknown method, bad parameters) and should return a **tool result marked as an error** for business failures ("no such customer"), because the model needs to read and react to the latter. The host should apply a **timeout** to every call, and the protocol supports **cancellation** notifications for work the host no longer needs.'),
        TABLE(
          ['Situation', 'Right response'],
          ['Unknown tool name', 'A JSON-RPC error'],
          ['Valid call, no matching record', 'A tool result marked as an error, with a readable message'],
          ['The tool takes too long', 'The host times out, and may send a cancellation'],
          ['The server restarted', 'The client reconnects and re-initialises'],
        ),
        NOTE('"No such customer" should reach the model as readable text, not as a transport error, so the agent can try a different id or tell the user.'),
      ],
      mc(
        'q6',
        'A valid `get_customer` call finds no matching record. How should the server respond?',
        ['As a tool result flagged as an error, with a readable message, so the model can react to it', 'The call was well formed, and the agent needs to understand the outcome.'],
        [
          ['As a JSON-RPC protocol error', 'The protocol worked: it is a business outcome.'],
          ['By returning an empty success with no explanation', 'The model cannot tell the difference between empty and missing.'],
          ['By crashing the server', 'Never: a missing record is an ordinary case.'],
        ],
      ),
    ),
  ],
  summary: [
    'MCP messages are JSON-RPC 2.0: requests (with an id), responses (matching the id) and notifications (no id, no reply).',
    'stdio runs a local server as a subprocess over standard input and output, so logging must go to stderr or the stream is corrupted.',
    'Streamable HTTP serves remote, shared servers and can stream events so the server can send progress and its own requests. It needs your own authentication.',
    'Discovery happens once per session, then calls are single round trips. Return protocol errors for malformed calls and readable tool errors for business failures, with host timeouts and cancellation.',
  ],
  goDeeper: [MCP, SDK],
})
