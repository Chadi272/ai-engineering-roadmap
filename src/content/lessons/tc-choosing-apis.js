import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const ANTHROPIC = { label: 'Anthropic documentation: tool use', url: 'https://docs.anthropic.com/en/docs/agents-and-tools/tool-use/overview' }
const MCP = { label: 'Model Context Protocol: documentation', url: 'https://modelcontextprotocol.io/' }
const GORILLA = { label: 'Patil et al. 2023: Gorilla (PDF in your folder)', local: '05_AI_Agents_and_MCP/pdfs/Patil_2023_Gorilla_Tool_Calling.pdf' }

export default lesson({
  id: 'tc-choosing-apis',
  title: 'Choosing the right API',
  module: 'agents',
  topic: 'tool-calling',
  minutes: 7,
  pieces: [
    piece(
      'The same idea, four spellings',
      [
        P('Every major provider supports tool calling, and the **concept is identical**: send tool definitions, receive structured calls, return results with matching ids. What differs is naming and packaging, which matters only because you have to write the adapter.'),
        TABLE(
          ['Concept', 'Varies by provider'],
          ['The field holding tool definitions', '`tools`, with slightly different schema wrapping'],
          ['The returned call', 'Named "tool use", "function call" or "tool call"'],
          ['The result message', 'A tool role, or a specific content block type'],
          ['Forcing a specific tool', 'A tool-choice setting, with different values'],
          ['Parallel calls', 'Supported differently, and not by every model'],
        ),
        NOTE('Write **one internal representation** of a tool and generate each provider\'s format from it. Then switching provider is one adapter, not a rewrite of every tool.'),
      ],
      mc(
        'q1',
        'What varies most between providers\' tool-calling APIs?',
        ['The naming and message shapes, while the underlying concept is the same', 'The differences are mostly surface, which is why an adapter suffices.'],
        [
          ['Whether the model executes the tool', 'No provider executes your tools: your code does.'],
          ['Whether schemas are needed at all', 'All of them use a schema.'],
          ['Whether results are returned to the model', 'They all return results to the model.'],
        ],
      ),
      { goDeeper: [ANTHROPIC] },
    ),
    piece(
      'Controlling whether a tool is used',
      [
        P('Most APIs let you **constrain the choice**, which is more useful than it first appears. The three modes you will reach for:'),
        TABLE(
          ['Mode', 'Behaviour', 'Use for'],
          ['auto', 'The model decides whether to call anything', 'Normal agent operation'],
          ['required / any', 'It must call some tool', 'When answering without data is never acceptable'],
          ['a named tool', 'It must call that one', 'Structured extraction: one tool as the output shape'],
          ['none', 'No tools this turn', 'The final summarising turn, to stop further calls'],
        ),
        CODE('# force a specific tool as the output schema\nreply = model(messages, tools=[EXTRACT_INVOICE], tool_choice={"name": "extract_invoice"})'),
      ],
      mc(
        'q2',
        'You want a model to extract fields into a fixed structure, and never to answer in prose. Which setting fits?',
        ['Force the specific extraction tool, so the output is always its schema', 'Naming the tool turns it into a guaranteed output shape.'],
        [
          ['auto, and hope it chooses the tool', 'It will sometimes answer in prose.'],
          ['none, so it cannot call tools', 'Then it cannot produce the structure at all.'],
          ['required, with twelve tools available', 'It must call something, but perhaps the wrong one.'],
        ],
      ),
    ),
    piece(
      'Your own function, or MCP?',
      [
        P('Once a capability exists, there is a second decision: expose it as a **plain function in your codebase**, or as an **MCP server**. The deciding question is how many consumers there are, and whether it already exists.'),
        FLOW(['One consumer, your own code', 'a plain function'], ['Several applications or teams', 'an MCP server'], ['A reference server already does it', 'reuse it']),
        TABLE(
          ['', 'Plain function', 'MCP server'],
          ['Setup cost', 'Minutes', 'Hours, plus deployment if remote'],
          ['Latency', 'In-process', 'A protocol hop'],
          ['Reuse across applications', 'Copy the code', 'Any MCP client connects'],
          ['Credential boundary', 'Your application holds them', 'The server holds its own'],
          ['Best for', 'Project-specific logic', 'Shared capabilities, and existing servers'],
        ),
      ],
      mc(
        'q3',
        'A capability is needed by three different internal AI applications, written by different teams. What should you build?',
        ['An MCP server, so each application connects with a client rather than duplicating the integration', 'More than one consumer is the clearest signal for a server.'],
        [
          ['A plain function copied into each codebase', 'Three copies to maintain and keep in step.'],
          ['A plain function in a shared library, and nothing else', 'Better than copying, but it still ties every consumer to one language and release cycle.'],
          ['Nothing: let each team prompt the model to do it', 'A capability cannot be prompted into existence.'],
        ],
      ),
      { goDeeper: [MCP] },
    ),
    piece(
      'Costing a tool call',
      [
        P('Tool definitions sit in the prompt on **every** call of the loop, so they are a recurring cost before any tool runs. That is the quantitative argument for a small tool surface, and for not attaching every tool to every request.'),
      ],
      predict(
        'q4',
        'Twelve tool definitions average 80 tokens each, in a 7-step run, at $3 per million input tokens. What does this print for the tokens and the cost of the definitions alone?',
        'tools, per_tool, steps, price = 12, 80, 7, 3\ntokens = tools * per_tool * steps\nprint(tokens, round(tokens * price / 1_000_000, 5))',
        ['6720 0.02016', 'The definitions alone cost 6,720 tokens and about two cents per run, before any work is done. Across a million runs, that is $20,000 of pure tool definitions.'],
        [
          ['960 0.00288', 'That is one step: they are resent on every step.'],
          ['6720 0.2016', 'Check the decimal places: 6,720 tokens at $3 per million is about $0.02.'],
          ['80 0.00024', 'That is a single tool definition for a single step.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Give each request only the tools it needs',
      [
        P('Following from that: **do not attach all your tools to every request**. Select the relevant subset, based on the route, the user\'s permissions, or a cheap classification. This cuts the prompt cost and, more importantly, **improves the model\'s choice** by shrinking the menu.'),
        CODE('TOOLSETS = {\n  "billing":   [get_invoices, start_refund, get_customer_limits],\n  "technical": [get_device_logs, create_ticket, search_docs],\n}\n\ntools = TOOLSETS[route] + ALWAYS_AVAILABLE   # not every tool, every time'),
        NOTE('Filtering by **permission** as well as by topic is a security control too: a tool the model was never offered cannot be called, however it is prompted.'),
      ],
      mc(
        'q5',
        'What are the two benefits of attaching a per-request subset of tools?',
        ['Lower prompt cost on every step, and better tool choice because the model picks from a shorter, more relevant list', 'It helps the bill and the accuracy together.'],
        [
          ['It makes the tools execute faster', 'Execution speed is unchanged.'],
          ['It removes the need for schemas', 'The attached tools still need schemas.'],
          ['It lets the model invent new tools', 'It cannot, and should not.'],
        ],
      ),
    ),
    piece(
      'Keep your tools provider-independent',
      [
        P('Finally, structure the code so a provider change is cheap. Define each tool **once** with a typed signature and a description, keep a **registry** mapping names to implementations, and put all provider-specific translation in **one adapter**. Your tools, dispatch, limits and logging then stay untouched when you switch or add a model.'),
        FLOW(['One typed tool definition'], ['One registry'], ['One adapter per provider'], ['Switch provider: change the adapter only']),
        TABLE(
          ['Layer', 'Provider-specific?'],
          ['Tool implementations', 'No'],
          ['Schemas from types', 'No'],
          ['Dispatch, validation, limits, logging', 'No'],
          ['Request and response translation', 'Yes: the adapter'],
        ),
      ],
      mc(
        'q6',
        'Why keep provider-specific translation in a single adapter?',
        ['Switching or adding a provider then changes one file, while the tools, dispatch, limits and logging stay as they are', 'Isolating the variation is what keeps the change small.'],
        [
          ['Adapters make the model more accurate', 'Accuracy is unaffected.'],
          ['Providers require a specific file layout', 'They do not.'],
          ['It removes the need for schemas', 'Schemas are still generated from your types.'],
        ],
      ),
      { goDeeper: [GORILLA] },
    ),
  ],
  summary: [
    'Tool calling is the same concept everywhere; only naming and message shapes differ, so keep one internal tool representation and one adapter per provider.',
    'Use tool choice deliberately: auto for agents, a named tool for guaranteed structured output, required when answering without data is unacceptable, none for a final turn.',
    'Expose a capability as a plain function for a single consumer, and as an MCP server when several applications need it or a server already exists.',
    'Tool definitions are resent on every step, so attach only the subset each request needs, which cuts cost, improves choice and acts as a permission control.',
  ],
  goDeeper: [ANTHROPIC, MCP, GORILLA],
})
