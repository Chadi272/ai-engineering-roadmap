import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const GORILLA = { label: 'Patil et al. 2023: Gorilla, LLMs connected with massive APIs (PDF in your folder)', local: '05_AI_Agents_and_MCP/pdfs/Patil_2023_Gorilla_Tool_Calling.pdf' }
const ANTHROPIC = { label: 'Anthropic documentation: tool use', url: 'https://docs.anthropic.com/en/docs/agents-and-tools/tool-use/overview' }
const MCP = { label: 'Model Context Protocol: documentation', url: 'https://modelcontextprotocol.io/' }

export default lesson({
  id: 'tc-what',
  title: 'What tool calling is',
  module: 'agents',
  topic: 'tool-calling',
  minutes: 6,
  pieces: [
    piece(
      'The model asks, your code acts',
      [
        P('**Tool calling** (also called function calling) is the mechanism underneath every agent. You describe some functions to the model. When it decides one would help, it does not run anything: it **returns a structured request** naming the function and its arguments. **Your code** validates and runs it, and sends the result back.'),
        FLOW(['You send tools + messages'], ['Model returns a tool call request'], ['Your code validates and runs it'], ['You send the result back'], ['Model uses it']),
        P('The division of labour is the whole idea: the model does the **choosing**, your code does the **doing**. A model that could execute things itself would be far harder to control.'),
      ],
      mc(
        'q1',
        'When a model makes a tool call, what has actually happened?',
        ['It has returned a structured request naming a function and its arguments, which your code may then execute', 'The model never executes anything itself.'],
        [
          ['The model ran the function and returned its result', 'It has no ability to execute code.'],
          ['The model edited your source code', 'It does not touch your code.'],
          ['The model connected to the internet directly', 'Any network access happens in your tool implementation.'],
        ],
      ),
      { goDeeper: [ANTHROPIC, GORILLA] },
    ),
    piece(
      'What it is for',
      [
        P('Tool calling fixes the things a language model is structurally bad at. Each row below is a weakness you met in earlier modules, and the tool that answers it.'),
        TABLE(
          ['Model weakness', 'Tool that fixes it'],
          ['No knowledge after its training cutoff', 'Search, or a data API'],
          ['No access to your private systems', 'A database or service tool'],
          ['Unreliable exact arithmetic', 'A calculator, or running code'],
          ['Cannot change the world', 'Create, update and send tools'],
          ['Cannot verify its own claims', 'A lookup that returns the real value'],
        ),
        NOTE('Tool calling is also how **structured output** often works: a "tool" whose only job is to receive a well-typed result forces the model to produce that shape.'),
      ],
      mc(
        'q2',
        'A model must report today\'s inventory count for a product. Which approach is right?',
        ['Give it a tool that queries the inventory system, and let it report the returned number', 'Live private data can only come from a tool.'],
        [
          ['Ask it to recall the count from training', 'It has never seen your inventory, and it changes constantly.'],
          ['Fine-tune it nightly on the inventory', 'Enormously expensive, and stale within hours.'],
          ['Ask it to estimate and say so', 'An exact available number should not be estimated.'],
        ],
      ),
    ),
    piece(
      'What a tool definition contains',
      [
        P('Every provider\'s format differs in detail and agrees in substance. A tool is a **name**, a **description** the model reads to decide, and a **schema** for the arguments (usually JSON Schema). Nothing else is sent: the model never sees your implementation.'),
        CODE('{\n  "name": "get_weather",\n  "description": "Current weather for a city. Use for today only, not forecasts.",\n  "input_schema": {\n    "type": "object",\n    "properties": {\n      "city": {"type": "string", "description": "City name, e.g. \'Lisbon\'"},\n      "unit": {"type": "string", "enum": ["celsius", "fahrenheit"]}\n    },\n    "required": ["city"]\n  }\n}'),
        P('So the model chooses entirely from the **name, description and schema**. If those are vague, it chooses badly, however good your implementation is. The next lesson is devoted to writing them well.'),
      ],
      mc(
        'q3',
        'What information does the model use to decide whether to call a tool?',
        ['Only its name, description and argument schema', 'The implementation is invisible to the model.'],
        [
          ['The source code of the function', 'It is never sent.'],
          ['The tool\'s past results in other conversations', 'It sees only this conversation.'],
          ['The function\'s file path and line number', 'Not part of the definition.'],
        ],
      ),
    ),
    piece(
      'A call, in messages',
      [
        P('Mechanically, a tool call is two extra messages in the conversation: the assistant\'s turn containing the **call**, and a **tool result** message carrying the outcome, matched by a call **id**. Keeping the id right matters as soon as more than one call is in flight.'),
        CODE('messages = [\n  {"role": "user", "content": "Weather in Lisbon?"},\n  {"role": "assistant", "tool_calls": [\n      {"id": "c_1", "name": "get_weather", "arguments": {"city": "Lisbon"}}]},\n  {"role": "tool", "tool_call_id": "c_1", "content": "19C, clear"},\n]'),
      ],
      predict(
        'q4',
        'A conversation starts with 1 user message. The model makes 3 tool calls in sequence (each in its own turn, each with one result), then gives a final answer. What does this print for the total number of messages?',
        'user, calls, results, final = 1, 3, 3, 1\nprint(user + calls + results + final)',
        ['8', 'One user message, three assistant turns with calls, three tool results and the final answer. The history grows by two messages per tool call.'],
        [
          ['4', 'Each call adds both an assistant turn and a result message.'],
          ['7', 'The final answer is an additional message.'],
          ['3', 'That counts only the calls.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'What the model can and cannot be trusted to do',
      [
        P('Be precise about this, because it determines where your defences go. The model is reasonably good at **choosing** a tool and **filling in arguments** from the conversation. It is **not** a validator, a permission check, or a source of truth about its own arguments.'),
        TABLE(
          ['The model can', 'Your code must'],
          ['Choose a plausible tool for the task', 'Verify the choice is permitted for this user'],
          ['Produce arguments shaped like the schema', 'Validate them, and reject anything out of range'],
          ['Invent a plausible-looking id or value', 'Never assume an argument refers to something real'],
          ['Retry when a tool errors', 'Cap the retries'],
          ['Call a tool many times', 'Rate-limit it'],
        ),
        NOTE('Assume every argument is user input from an untrusted source, because in effect it is.'),
      ],
      mc(
        'q5',
        'The model calls `get_order(order_id="A-00042")` but no such order exists. What does this tell you?',
        ['Arguments are generated text, so they can be plausible and wrong, and your code must validate them and return a readable error', 'A well-shaped argument is not a real one.'],
        [
          ['The model is broken and should be replaced', 'Plausible invention is an expected behaviour to design around.'],
          ['The order must exist, since the model produced the id', 'The model can produce ids it has no basis for.'],
          ['The schema was wrong', 'The schema was satisfied: the value was wrong.'],
        ],
      ),
    ),
    piece(
      'Where this leads',
      [
        P('Tool calling is the primitive under everything in this module. An **agent** is a loop around it. **MCP** is a standard way to supply tools from outside your codebase. **Workflow automation** is tool calling with your code holding the control flow. The remaining lessons in this topic go deeper on the parts that decide whether it works in production: schemas, the loop, errors, parallel calls and provider differences.'),
        TABLE(
          ['Concept', 'Relationship to tool calling'],
          ['Agent', 'A loop that repeats tool calling until done'],
          ['MCP', 'A protocol for discovering and invoking tools across process boundaries'],
          ['Structured output', 'Often implemented as a single tool with a strict schema'],
          ['Workflow', 'Your code calls tools, and the model fills in judgement'],
        ),
      ],
      mc(
        'q6',
        'What is the relationship between tool calling and agents?',
        ['An agent is a loop built around tool calling, continuing until the goal is met or a limit stops it', 'Tool calling is the primitive, and the agent is the loop.'],
        [
          ['They are unrelated techniques', 'Agents are built on it.'],
          ['Agents replace tool calling with a different mechanism', 'They use the same mechanism repeatedly.'],
          ['Tool calling only works inside MCP', 'MCP is one way to supply tools, not a requirement.'],
        ],
      ),
      { goDeeper: [MCP] },
    ),
  ],
  summary: [
    'In tool calling the model returns a structured request naming a function and arguments, and your code validates and runs it, then returns the result.',
    'It supplies what a model structurally lacks: live and private data, exact computation, the ability to act, and verification.',
    'A tool definition is a name, a description and an argument schema. The model chooses from those alone, never from your implementation.',
    'Arguments are generated text, so they can be plausible and wrong. Validate everything, and treat tool calling as the primitive beneath agents, MCP and workflows.',
  ],
  goDeeper: [ANTHROPIC, GORILLA, MCP],
})
