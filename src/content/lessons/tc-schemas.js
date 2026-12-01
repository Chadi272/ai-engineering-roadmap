import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const ANTHROPIC = { label: 'Anthropic documentation: tool use', url: 'https://docs.anthropic.com/en/docs/agents-and-tools/tool-use/overview' }
const GORILLA = { label: 'Patil et al. 2023: Gorilla (PDF in your folder)', local: '05_AI_Agents_and_MCP/pdfs/Patil_2023_Gorilla_Tool_Calling.pdf' }
const PYDANTIC = { label: 'Pydantic documentation', url: 'https://docs.pydantic.dev/latest/' }

export default lesson({
  id: 'tc-schemas',
  title: 'Writing tool schemas',
  module: 'agents',
  topic: 'tool-calling',
  minutes: 7,
  pieces: [
    piece(
      'The schema is the user interface',
      [
        P('The model chooses tools using only the name, the description and the schema. So those three things **are** the interface, and writing them is a documentation task, not a plumbing task. The useful frame: you are writing for a **competent new colleague who cannot ask questions**.'),
        TABLE(
          ['Write', 'Because'],
          ['A verb-object name: `create_ticket`, not `ticket`', 'The model is choosing an action'],
          ['What it is for, in one sentence', 'That is the primary selection signal'],
          ['When **not** to use it, and what instead', 'It is how you prevent the most common wrong choice'],
          ['Units and formats in parameter descriptions', '"seconds", "ISO 8601 date", "T-12345"'],
          ['Enumerated values where the set is fixed', 'The model cannot invent a value that is not listed'],
        ),
      ],
      mc(
        'q1',
        'Why does "when not to use this tool, and what to use instead" belong in a description?',
        ['The most common failure is choosing a neighbouring tool, and saying where the boundary lies prevents it directly', 'Negative guidance is as useful as positive.'],
        [
          ['It makes the schema longer, which helps', 'Length alone does not help.'],
          ['It is required by the providers', 'It is not required, only effective.'],
          ['It stops the model using the tool at all', 'It clarifies when to use it.'],
        ],
      ),
      { goDeeper: [ANTHROPIC] },
    ),
    piece(
      'Generate the schema from types',
      [
        P('Write the schema by hand once, to understand it, and then never again. Derive it from **typed function signatures** so the code and the schema cannot drift apart. With Pydantic or type hints, the signature produces the JSON Schema, including enumerated values, ranges, defaults and descriptions.'),
        CODE('from typing import Literal\nfrom pydantic import BaseModel, Field\n\nclass CreateTicket(BaseModel):\n    """Open a new support ticket. Use search_tickets first if one may exist."""\n    title: str = Field(description="One line, under 80 characters")\n    priority: Literal["low", "normal", "high"] = "normal"\n    customer_email: str = Field(description="Email of the requester")\n    minutes_estimate: int = Field(ge=1, le=480, description="Estimated work in minutes")'),
        NOTE('Every constraint you can express in the type (`Literal`, `ge`, `le`, a default) is a constraint the model can see **and** your code enforces. Expressing it in prose alone gets you neither.'),
      ],
      snippet(
        'q2',
        'Write the type annotation that limits a `status` field to exactly "open", "pending" or "closed" (using `Literal`).',
        {
          placeholder: 'Literal[...]',
          accept: ['Literal["open", "pending", "closed"]', "Literal['open', 'pending', 'closed']"],
          hint: 'List the three allowed string values inside Literal.',
          near: [[/^str$/, '`str` allows any text, so the model can invent a fourth status. Use Literal with the three values.']],
          correct: 'Yes. The three values appear in the schema the model reads, and anything else fails validation.',
          wrong: 'Not quite. Use Literal["open", "pending", "closed"].',
        },
      ),
    ),
    piece(
      'Few parameters, and no ambiguity',
      [
        P('Every parameter is a chance to get something wrong. Prefer **few, clearly named, strongly typed** parameters. Two specific rules that prevent a lot of pain: never use a **bare untyped object** (the model will invent a shape), and never use a parameter whose meaning depends on another one.'),
        TABLE(
          ['Problem', 'Example', 'Fix'],
          ['Untyped object', '`data: dict`', 'Define the fields'],
          ['Meaning depends on another field', '`value: str` meaning different things by `kind`', 'Separate tools, or a tagged union'],
          ['Ambiguous unit', '`timeout: int`', '`timeout_seconds: int`'],
          ['Boolean soup', '`force, dry_run, deep, quiet`', 'A single `mode: Literal[...]`'],
          ['Free-text where a set exists', '`region: str`', '`region: Literal["eu", "us", "apac"]`'],
        ),
      ],
      mc(
        'q3',
        'Why avoid a parameter such as `data: dict` with no defined fields?',
        ['The model must invent a structure, so it produces inconsistent shapes that your code then has to defend against', 'An undefined object is an invitation to guess.'],
        [
          ['Dictionaries are slow to serialise', 'Performance is not the concern.'],
          ['Providers reject object parameters', 'They accept them: defining the fields is what helps.'],
          ['The model cannot produce JSON objects', 'It can, which is why it will invent one.'],
        ],
      ),
    ),
    piece(
      'Design the tool around the task',
      [
        P('A subtle and high-value point: tools should match the **task**, not your internal API. Exposing three low-level endpoints forces the model to orchestrate them correctly every time, and each step can fail. One tool that does the whole task is more reliable and cheaper.'),
        TABLE(
          ['Three low-level tools', 'One task-level tool'],
          ['`find_customer`, `get_plan`, `get_limits`', '`get_customer_limits(email)` returning all three'],
          ['`open_file`, `read_lines`, `close_file`', '`read_file(path)`'],
          ['`begin_txn`, `insert`, `commit`', '`create_order(items)`'],
        ),
        P('The test: if a sequence of tool calls is **always** performed in the same order, it should probably be one tool. You will also save the token cost of the intermediate results.'),
      ],
      predict(
        'q4',
        'A task needs 3 chained low-level calls, each step succeeding with probability 0.95. What does this print for the task success rate, compared with one tool at 0.95?',
        'print(round(0.95 ** 3, 4), 0.95)',
        ['0.8574 0.95', 'Three dependent steps succeed 86% of the time against 95% for one call, and they also cost three round trips and three sets of intermediate tokens.'],
        [
          ['0.95 0.95', 'Chained probabilities multiply.'],
          ['0.85 0.85', 'The single tool keeps its 0.95.'],
          ['2.857 0.95', 'The rate is a product, not a sum.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'The pitfalls that cause wrong calls',
      [
        P('When a model picks the wrong tool or the wrong arguments, the cause is nearly always one of these, and all of them are fixed in the definition rather than in the prompt:'),
        TABLE(
          ['Symptom', 'Cause', 'Fix'],
          ['Two tools confused for each other', 'Overlapping descriptions', 'Say explicitly when to use each, and name the other'],
          ['A required argument omitted', 'It was marked optional, or its purpose is unclear', 'Mark it required, and describe it'],
          ['An invented id', 'No way to look one up', 'Add a search tool, and say in the description to use it first'],
          ['A wrong unit', 'The unit is not in the name or description', 'Put the unit in the parameter name'],
          ['Too much data requested', 'An unbounded `limit`', 'Cap it in code, and state the cap'],
        ),
      ],
      fixbug(
        'q5',
        'The model keeps calling `notify` with an invented email address. Find the faulty line, then pick the fix.',
        [
          [0, '{"name": "notify",'],
          [1, '"description": "Notify someone.",'],
          [1, '"input_schema": {"properties": {"email": {"type": "string"},'],
          [2, '"message": {"type": "string"}}}}'],
        ],
        3,
        '"input_schema": {"properties": {"ticket_id": {"type": "string", "description": "Notify this ticket\'s requester. Use search_tickets to find the id."}, "message": {"type": "string"}}, "required": ["ticket_id", "message"]}',
        [
          ['"input_schema": {"properties": {"email": {"type": "string", "description": "Any email address"}}}', 'Describing the free-text email does not stop one being invented.'],
          ['"description": "Notify someone. Do not invent email addresses."', 'An instruction not to invent leaves the model with no way to obtain a real one.'],
          ['"name": "notify_person"', 'Renaming does not remove the invented parameter.'],
        ],
        {
          lineWhy: { 1: 'The name is weak but is not the cause of invented addresses.', 2: 'The description is too thin, and the decisive problem is the parameter itself.', 4: 'The message parameter is fine.' },
          correct: 'A free-text email parameter asks the model to produce an address it cannot know, so it invents one. Taking a ticket id instead, and deriving the recipient server-side, removes both the invention and the risk of notifying the wrong person.',
        },
      ),
    ),
    piece(
      'Then measure the choices',
      [
        P('Schemas are testable. Build a small set of **realistic requests with the tool call you expected**, run them, and measure how often the model chose correctly and filled the arguments correctly. Then every change to a name or description is an experiment with a number attached, rather than a matter of taste.'),
        CODE('CASES = [\n  ("Where is my parcel?",            "get_shipping_status"),\n  ("I want my money back",           "start_refund"),\n  ("Do you have a shop in Lisbon?",  None),            # no tool needed\n]'),
        NOTE('Include cases where **no tool should be called**. Over-eager tool use is as damaging as under-use, and only a case like the third row will catch it.'),
      ],
      mc(
        'q6',
        'Why include cases where the expected answer is "no tool call"?',
        ['To catch over-eager tool use, where the model calls something unnecessary, adding cost, latency and a chance of error', 'Both directions of mistake need measuring.'],
        [
          ['To make the test set larger', 'Size is not the point.'],
          ['Because models cannot answer without tools', 'They answer plenty of things directly.'],
          ['To test the transport layer', 'This measures tool choice.'],
        ],
      ),
      { goDeeper: [PYDANTIC, GORILLA] },
    ),
  ],
  summary: [
    'The name, description and schema are the model\'s entire interface, so write them as documentation for a competent stranger, including when not to use the tool.',
    'Generate schemas from typed signatures, and express every constraint in the type so the model sees it and your code enforces it.',
    'Prefer few unambiguous parameters, never an untyped object, and design tools around the task rather than your internal API.',
    'Fix wrong calls in the definition, not the prompt, and measure tool choice on realistic cases, including cases where no tool should be called.',
  ],
  goDeeper: [ANTHROPIC, PYDANTIC, GORILLA],
})
