import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const MCP = { label: 'Model Context Protocol: architecture', url: 'https://modelcontextprotocol.io/' }
const SDK = { label: 'MCP Python SDK (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/python-sdk' }

export default lesson({
  id: 'mcp-architecture',
  title: 'Hosts, clients and servers',
  module: 'agents',
  topic: 'mcp',
  minutes: 6,
  pieces: [
    piece(
      'Three roles, precisely defined',
      [
        P('MCP has three roles, and getting them straight prevents most confusion when reading the documentation.'),
        TABLE(
          ['Role', 'What it is', 'Examples'],
          ['Host', 'The AI application the user interacts with. It holds the model and decides what is allowed.', 'A desktop AI app, your agent service, an IDE assistant'],
          ['Client', 'The connector inside the host that speaks MCP to **one** server', 'One client per connected server'],
          ['Server', 'A program that exposes capabilities over MCP', 'A filesystem server, a Git server, your ticket-system server'],
        ),
        P('The key relationship: **one host, many clients, one client per server**. The host coordinates them all, and the servers know nothing about each other.'),
        FLOW(['Host', 'model + policy'], ['Client A → Server A', 'files'], ['Client B → Server B', 'tickets'], ['Client C → Server C', 'database']),
      ],
      mc(
        'q1',
        'How many MCP clients does a host need to connect to three servers?',
        ['Three: one client per server connection', 'Each connection is its own client inside the host.'],
        [
          ['One client, which multiplexes all three', 'MCP pairs one client with one server.'],
          ['Three hosts, one per server', 'The host is the application, and there is one of it.'],
          ['None: servers connect to each other', 'Servers do not talk to each other.'],
        ],
      ),
      { goDeeper: [MCP] },
    ),
    piece(
      'The host holds the authority',
      [
        P('This is the most important architectural point, and it is a security point. The **server offers** capabilities; the **host decides** whether to use them. The host owns the model, the conversation, the user\'s identity, and the policy about what may happen without asking. A server cannot force an action, cannot see other servers, and cannot approve itself.'),
        TABLE(
          ['Decision', 'Who makes it'],
          ['Which servers are connected at all', 'The host (and its user)'],
          ['Which tools are offered to the model', 'The host'],
          ['Whether a requested call is executed', 'The host, applying its policy'],
          ['Whether the user is asked to approve', 'The host'],
          ['What the capability actually does', 'The server'],
        ),
        NOTE('So when you build a server, you are building a **capability provider** with its own authentication to its own system. When you build a host, you are building the **policy and trust boundary**.'),
      ],
      mc(
        'q2',
        'A server offers a `delete_all_files` tool. Who decides whether it is ever called?',
        ['The host, which decides what to expose to the model and whether to execute or require approval', 'Offering is not permission.'],
        [
          ['The server, since it owns the capability', 'The server implements it, but cannot invoke itself.'],
          ['The model, with no oversight', 'The model requests; the host decides.'],
          ['Any other connected server', 'Servers are isolated from one another.'],
        ],
      ),
    ),
    piece(
      'Connection and capability negotiation',
      [
        P('A session starts with a handshake. The client sends an **initialize** request stating the protocol version it speaks and the capabilities it supports; the server replies with its own version and capabilities. Both sides then know what features are available, which is how the protocol evolves without breaking older implementations.'),
        FLOW(['initialize', 'versions and capabilities'], ['server responds', 'its capabilities'], ['initialized notification'], ['normal requests begin']),
      ],
      mc(
        'q3',
        'Why does an MCP session begin by exchanging protocol versions and capabilities?',
        ['So each side knows which features the other supports, letting new and old implementations work together', 'Negotiation is what allows the protocol to evolve.'],
        [
          ['To authenticate the user', 'Authentication is handled separately, by the transport and the server.'],
          ['To agree a price for the calls', 'MCP has no billing concept.'],
          ['To transfer the model weights', 'No model is transferred.'],
        ],
      ),
    ),
    piece(
      'Who talks to whom',
      [
        P('Most traffic is **client to server**: discover, then call. But the protocol also allows the **server to ask the host for something**, which is an unusual and powerful feature. The two to know are **sampling** (the server asks the host to run a model completion for it) and **elicitation** (the server asks the host to get information from the user). Both are **mediated by the host**, which may refuse.'),
        TABLE(
          ['Direction', 'Feature', 'Use'],
          ['Client → server', 'list and call tools, read resources, get prompts', 'The normal flow'],
          ['Server → client', 'sampling: ask the host to run a completion', 'A server that needs a model but should not hold its own API key'],
          ['Server → client', 'elicitation: ask the user for input', 'A server that needs a missing parameter or a confirmation'],
          ['Server → client', 'notifications, such as "my tool list changed"', 'Keeping the client\'s view current'],
        ),
        NOTE('Sampling is elegant: the server gets model capability without credentials or cost of its own, and the host keeps control of which model is used and whether to allow it at all.'),
      ],
      mc(
        'q4',
        'An MCP server needs a language model to summarise something it fetched. What does the protocol offer?',
        ['Sampling: the server asks the host to run the completion, so the host keeps control of the model, the cost and the approval', 'The host remains the only party holding model credentials.'],
        [
          ['The server should embed its own API key and call a provider directly', 'That spreads credentials and cost outside the host\'s control.'],
          ['The server should ask another server to do it', 'Servers do not communicate with each other.'],
          ['Servers cannot use models in any way', 'Sampling exists precisely for this.'],
        ],
      ),
    ),
    piece(
      'Local and remote servers',
      [
        P('A server can run **locally**, launched by the host as a subprocess and talking over standard input and output, or **remotely**, reached over HTTP. The protocol messages are identical; only the transport differs. Local is the obvious choice for personal data on the machine, and remote for shared services, with the authentication and network concerns that implies.'),
        TABLE(
          ['', 'Local (stdio)', 'Remote (HTTP)'],
          ['Launched by', 'The host, as a subprocess', 'Deployed and running independently'],
          ['Suits', 'Files, local tools, personal data', 'Shared company services, multi-user'],
          ['Authentication', 'Inherits the local user', 'Needs a real auth story'],
          ['Isolation', 'One process per user session', 'Shared, so tenancy matters'],
        ),
      ],
      predict(
        'q5',
        'A host connects to 3 local servers, each launched as a subprocess per session, and 2 remote servers. For 50 concurrent user sessions, what does this print for the number of local server processes?',
        'local_servers, sessions = 3, 50\nprint(local_servers * sessions)',
        ['150', 'A hundred and fifty subprocesses for fifty users. Local servers do not scale to a multi-user service, which is one reason shared capabilities are deployed remotely.'],
        [
          ['3', 'Each session launches its own copy of each local server.'],
          ['50', 'Each session launches three, not one.'],
          ['250', 'Only the three local servers are launched as processes.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Where this sits in your system',
      [
        P('Putting it together for a real application: your **agent service is the host**. It holds the model, the user\'s session and the policy. It opens a client per server it trusts. Servers wrap your systems and own their own credentials to them. Your agent\'s permission rules, approval gates and limits all live in the host, because that is the only place that can see the whole picture.'),
        CODE('# host side, conceptually\nclients = {\n  "files":   await connect_stdio("mcp-server-filesystem", ["/workspace"]),\n  "tickets": await connect_http("https://mcp.internal/tickets"),\n}\ntools = policy.filter(await discover_all(clients), user=session.user)'),
      ],
      mc(
        'q6',
        'In your own agent service, where should permission rules and approval gates live?',
        ['In the host, because it is the only component that knows the user, the policy and all the connected servers', 'Policy belongs at the trust boundary.'],
        [
          ['In each server, independently', 'A server cannot see the user\'s session or the other servers.'],
          ['In the model\'s prompt only', 'A prompt is a request, not an enforced control.'],
          ['In the transport layer', 'The transport moves messages; it does not know your policy.'],
        ],
      ),
      { goDeeper: [SDK] },
    ),
  ],
  summary: [
    'MCP has three roles: the host (the AI application, holding the model and the policy), clients (one per server connection) and servers (capability providers).',
    'Servers offer, hosts decide. The host owns the model, the user identity, approval and what is exposed, and servers are isolated from each other.',
    'A session begins with an initialize handshake negotiating protocol version and capabilities, which lets implementations evolve independently.',
    'Servers can ask the host for sampling (a model completion) or elicitation (user input). Local servers run as subprocesses over stdio, remote ones over HTTP.',
  ],
  goDeeper: [MCP, SDK],
})
