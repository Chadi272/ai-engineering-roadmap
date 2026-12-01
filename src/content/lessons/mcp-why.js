import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const MCP = { label: 'Model Context Protocol: official documentation', url: 'https://modelcontextprotocol.io/' }
const SDK = { label: 'MCP Python SDK (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/python-sdk' }
const SERVERS = { label: 'MCP reference servers (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/servers' }

export default lesson({
  id: 'mcp-why',
  title: 'Why MCP exists',
  module: 'agents',
  topic: 'mcp',
  minutes: 6,
  pieces: [
    piece(
      'The integration problem',
      [
        P('Tool calling works, but every integration is **bespoke**. Your agent needs the company wiki, a ticket system, a database and a file store, so you write four tool wrappers, in your framework, in your language, with your conventions. Your colleague\'s agent needs the same four, and writes them again. A different product needs them, and writes them a third time.'),
        P('With **M** AI applications and **N** systems to connect, the industry was writing **M × N** integrations. The **Model Context Protocol (MCP)**, published by Anthropic as an open standard, turns that into **M + N**: each application speaks MCP once, each system exposes MCP once, and any application can use any server.'),
        FLOW(['Before: every app writes its own connector to every system'], ['After: apps speak MCP, systems expose MCP'], ['Any app works with any server']),
      ],
      predict(
        'q1',
        'With 8 AI applications and 12 systems to connect, what does this print for the number of bespoke integrations versus the number of MCP implementations?',
        'apps, systems = 8, 12\nprint(apps * systems, apps + systems)',
        ['96 20', 'Ninety-six bespoke connectors become twenty MCP implementations: eight clients and twelve servers, each written once and reusable by everyone.'],
        [
          ['20 96', 'The values are swapped: the product is the bespoke count.'],
          ['96 96', 'The protocol is what collapses the product into a sum.'],
          ['8 12', 'Those are the counts of applications and systems.'],
        ],
        { py: true },
      ),
      { goDeeper: [MCP] },
    ),
    piece(
      'What MCP is, concretely',
      [
        P('MCP is a **protocol**, not a library or a product: a specification for how an AI application and an external capability talk to each other. It uses **JSON-RPC 2.0** messages over a transport, and defines the messages for discovering what a server offers, calling it, and receiving results. It is open, and there are SDKs in several languages.'),
        TABLE(
          ['MCP is', 'MCP is not'],
          ['A specification for messages between clients and servers', 'A model, or an agent framework'],
          ['A way to discover and call capabilities', 'A replacement for your API layer'],
          ['Transport-agnostic (local process, or HTTP)', 'Tied to one vendor or language'],
          ['Open, with SDKs', 'A hosted service you must pay for'],
        ),
        NOTE('A useful comparison: MCP is to AI applications roughly what the Language Server Protocol is to editors. Before LSP, every editor implemented every language; afterwards each side implemented the protocol once.'),
      ],
      mc(
        'q2',
        'What kind of thing is MCP?',
        ['An open protocol specifying how an AI application and an external capability exchange messages, with SDKs to implement it', 'It standardises the conversation, not the implementation.'],
        [
          ['A language model specialised for tool use', 'It is not a model.'],
          ['A hosted marketplace of paid plugins', 'It is an open specification.'],
          ['A replacement for REST in general', 'It addresses AI applications connecting to capabilities, not all web APIs.'],
        ],
      ),
    ),
    piece(
      'What you get for adopting it',
      [
        P('The practical benefits, in the order teams tend to notice them:'),
        TABLE(
          ['Benefit', 'What it means in practice'],
          ['Reuse', 'Existing servers for filesystems, Git, databases and many SaaS products work immediately'],
          ['Portability', 'The same server works in different AI applications and frameworks'],
          ['Separation of concerns', 'The server owns authentication and access to its system, not your agent'],
          ['Discovery', 'A client asks a server what it offers, so tools can change without redeploying the client'],
          ['A shared security model', 'Approval and permission conventions, rather than one per integration'],
        ),
      ],
      mc(
        'q3',
        'Your team wrote an MCP server for the internal ticket system. A different team builds an agent in another language and framework. What do they have to do to use it?',
        ['Point their MCP client at your server, since the protocol is language and framework independent', 'That reuse is the main point of the standard.'],
        [
          ['Rewrite your server in their language', 'The protocol is over the wire, so the languages need not match.'],
          ['Copy your tool wrapper code into their framework', 'No code sharing is needed.'],
          ['Wait for you to add support for their framework', 'Any MCP client works with any MCP server.'],
        ],
      ),
      { goDeeper: [SERVERS] },
    ),
    piece(
      'When MCP is worth it, and when it is not',
      [
        P('Be proportionate. MCP shines when a capability will be used by **more than one** application, or when it already exists as a server you can reuse. For a single tool used by a single agent in your own codebase, a plain function is simpler and perfectly respectable.'),
        TABLE(
          ['Situation', 'Choose'],
          ['One tool, one agent, your own code', 'A plain function with a schema'],
          ['A capability several teams or products need', 'An MCP server'],
          ['Something a reference server already does (files, Git, databases)', 'Reuse the existing server'],
          ['A capability you want usable from desktop AI applications', 'An MCP server'],
          ['A hot path where every millisecond counts', 'A direct call, since a protocol hop adds latency'],
        ),
      ],
      mc(
        'q4',
        'You need one small tool that converts your internal date format, used only by one agent in your own repository. What is the sensible choice?',
        ['A plain function exposed as a tool, since there is nothing to share and no second consumer', 'A protocol would add moving parts for no benefit.'],
        [
          ['An MCP server, for correctness', 'Correctness does not require a protocol.'],
          ['An MCP server, so it can be sold later', 'Speculative reuse is a poor reason to add infrastructure now.'],
          ['A separate microservice with its own database', 'Far more than a date conversion needs.'],
        ],
      ),
    ),
    piece(
      'What a session looks like',
      [
        P('At the highest level, every MCP interaction follows the same shape. The details come in the next lessons, but the sequence is worth seeing now, because it explains why **discovery** matters: the client does not need to know in advance what the server can do.'),
        FLOW(['Client connects and both sides declare capabilities'], ['Client asks: what tools, resources and prompts do you have?'], ['Server replies with names, descriptions and schemas'], ['Client gives those to the model'], ['Model chooses; client calls the server'], ['Server returns the result']),
        CODE('# client, conceptually\nasync with Client("http://localhost:8000/mcp") as client:\n    tools = await client.list_tools()          # discovery\n    result = await client.call_tool("add", {"a": 1, "b": 2})'),
      ],
      mc(
        'q5',
        'Why does MCP include a discovery step?',
        ['So a client can learn a server\'s tools, resources and prompts at run time, which lets a server change what it offers without the client being rebuilt', 'Discovery is what makes the pairing dynamic.'],
        [
          ['To authenticate the user', 'Authentication is a separate concern.'],
          ['To make the model larger', 'Discovery does not touch the model.'],
          ['Because JSON-RPC requires it', 'JSON-RPC does not mandate a discovery step: MCP defines one.'],
        ],
      ),
      { goDeeper: [SDK] },
    ),
    piece(
      'Set expectations honestly',
      [
        P('MCP solves the **plumbing**, and it does not solve the hard parts of agents. A server cannot make a model choose the right tool, cannot stop prompt injection arriving in a tool result, and cannot decide what the agent is allowed to do on your behalf. Those remain your design problems, and the lessons on tool schemas and security address them.'),
        TABLE(
          ['MCP gives you', 'You still own'],
          ['A standard way to connect and discover', 'Whether the tool descriptions are good enough to choose from'],
          ['A transport and message format', 'Permissions: what this agent may do, for this user'],
          ['Reusable servers', 'Treating tool results as untrusted data'],
          ['A place for approval conventions', 'Deciding which actions need a human'],
        ),
      ],
      mc(
        'q6',
        'Does adopting MCP protect you from prompt injection in tool results?',
        ['No: the protocol standardises how results are delivered, and the content is still untrusted data that your design must handle', 'The transport does not sanitise the meaning of what it carries.'],
        [
          ['Yes: MCP servers validate their content for safety', 'A server returns what its system contains, which may include injected text.'],
          ['Yes, as long as the transport is HTTPS', 'Encryption protects the channel, not the content\'s intent.'],
          ['Only for local servers', 'The risk is in the content, wherever the server runs.'],
        ],
      ),
    ),
  ],
  summary: [
    'Bespoke integrations grow as applications × systems. MCP makes it applications + systems: each side implements the protocol once.',
    'MCP is an open protocol (JSON-RPC messages over a transport) with SDKs, not a model, framework or product.',
    'It gives reuse, portability, separation of concerns, run-time discovery and shared security conventions.',
    'Use it when a capability has more than one consumer or already exists as a server. It solves the plumbing, not tool choice, permissions or injection.',
  ],
  goDeeper: [MCP, SDK, SERVERS],
})
