import { CODE, NOTE, P, TABLE, blank, fixbug, lesson, mc, piece, predict } from '../kit.js'

const TUTORIAL = { label: 'Anthropic prompt engineering tutorial: chapter 1 (notebook in your folder)', local: '04_Generative_AI/repos/prompt-eng-interactive-tutorial/Anthropic 1P/01_Basic_Prompt_Structure.ipynb' }
const REPORT = { label: 'Schulhoff et al. 2024: The Prompt Report (PDF in your folder)', local: '04_Generative_AI/pdfs/Schulhoff_2024_The_Prompt_Report.pdf' }
const ANTHROPIC_DOCS = { label: 'Anthropic documentation: prompt engineering overview', url: 'https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview' }

export default lesson({
  id: 'pe-structure',
  title: 'Basic prompt structure',
  module: 'genai',
  topic: 'prompt-engineering',
  minutes: 6,
  pieces: [
    piece(
      'Prompts are messages with roles',
      [
        P('For a back-end developer, a "prompt" is not one big string. Chat models take a **list of messages**, and each message has a **role**:'),
        TABLE(
          ['Role', 'Who writes it', 'What it is for'],
          ['system', 'You, the developer', 'Standing instructions: who the assistant is, rules, format'],
          ['user', 'The end user (or your code)', 'The actual request and the data to work on'],
          ['assistant', 'The model (or you, to show examples)', 'Previous answers in the conversation'],
        ),
        P('The details differ between providers. Some take the system prompt as a **separate parameter**, others as the **first message** with role `system`. Always check the documentation of the API you use.'),
      ],
      mc(
        'q1',
        'Which part of a request is the right place for rules that must apply to every conversation, such as "always answer in French"?',
        ['The system prompt', 'The system prompt holds standing instructions set by the developer.'],
        [
          ['Only the first user message, typed by the user', 'The user can change or omit it. Developer rules belong in the system prompt.'],
          ['The model\'s weights, edited per request', 'You do not change weights per request.'],
          ['The temperature setting', 'Temperature controls randomness, not instructions.'],
        ],
      ),
      { goDeeper: [TUTORIAL, ANTHROPIC_DOCS] },
    ),
    piece(
      'A request in code',
      [
        P('A typical request carries the model name, an output limit, the system prompt, and the messages. Most APIs follow this shape:'),
        CODE('response = client.messages.create(\n    model="model-name",\n    max_tokens=300,\n    system="You are a concise assistant for a bank.",\n    messages=[\n        {"role": "user", "content": "What is an overdraft?"},\n    ],\n)\nprint(response.content[0].text)'),
        NOTE('The exact method names and fields depend on the SDK. The idea (a model, limits, a system prompt and a list of role-tagged messages) is the same everywhere.'),
      ],
      blank(
        'q2',
        'Fill in the blank: the key in each message that says who wrote it.',
        'messages = [{"___": "user", "content": "Hello"}]',
        ['role'],
        'Yes. Each message has a role (system, user or assistant) and its content.',
        'The key describes who is speaking: user, assistant or system.',
      ),
    ),
    piece(
      'Conversation history is your job',
      [
        P('The model has **no memory between requests**. To continue a conversation, your code sends the **whole history** each time: earlier user messages and the assistant\'s earlier replies, in order, plus the new message. History counts towards the context window and the bill, so long chats need trimming or summarising.'),
      ],
      predict(
        'q3',
        'A chat has these messages, and the user then sends a new one. How many messages does your code send in the next request? What does this print?',
        'history = [\n    {"role": "user", "content": "Hi"},\n    {"role": "assistant", "content": "Hello! How can I help?"},\n    {"role": "user", "content": "What is APR?"},\n    {"role": "assistant", "content": "APR is the yearly cost of borrowing."},\n]\nhistory.append({"role": "user", "content": "And APY?"})\nprint(len(history))',
        ['5', 'The four earlier messages are sent again, plus the new user message, which makes five. The model only knows what is in this list.'],
        [
          ['1', 'Sending only the new message would make the model forget the earlier conversation.'],
          ['4', 'The new user message is part of the next request, so it counts too.'],
          ['2', 'Only the last exchange would lose most of the context.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'The parts of a good prompt',
      [
        P('A strong prompt usually has some or all of these parts. You do not need every part every time, but you should know them:'),
        TABLE(
          ['Part', 'Question it answers', 'Example'],
          ['Role or context', 'Who is the model, and in what situation?', 'You are a support assistant for an online shop.'],
          ['Task', 'What exactly should it do?', 'Classify the message as refund, delivery or other.'],
          ['Data', 'What material should it work on?', 'The customer message.'],
          ['Rules', 'What must it follow or avoid?', 'Use only the three listed labels.'],
          ['Output format', 'What should the answer look like?', 'Reply with the label only.'],
        ),
      ],
      mc(
        'q4',
        'A prompt says: "Here is a customer email: ... Reply with one of: refund, delivery, other." Which part is missing that would help the most?',
        ['A line telling the model what the task is and its role (for example that it classifies support emails)', 'The data and the format are present. The task framing is missing.'],
        [
          ['A longer email', 'More data does not fix a missing task description.'],
          ['A higher temperature', 'Randomness is not what is missing.'],
          ['Nothing: it is already perfect', 'A short statement of the task makes the prompt clearer and more robust.'],
        ],
      ),
    ),
    piece(
      'Templates: prompts are built by code',
      [
        P('In production, prompts are **templates** filled in with data. Be careful with string building: a forgotten `f` prefix means the placeholder is sent literally, and the model sees "{text}" instead of your text. This kind of bug makes the model answer questions about nothing.'),
      ],
      fixbug(
        'q5',
        'The model keeps replying "Please provide the text". Find the faulty line, then pick the fix.',
        [
          [0, 'text = "Invoice 42 is overdue by 10 days."'],
          [0, 'prompt = "Summarise this in one sentence: {text}"'],
          [0, 'response = client.generate(prompt)'],
        ],
        2,
        'prompt = f"Summarise this in one sentence: {text}"',
        [
          ['prompt = "Summarise this in one sentence: text"', 'That sends the word "text" instead of the invoice sentence.'],
          ['prompt = "Summarise this in one sentence: " + {text}', 'That is invalid. Curly braces by themselves create a set, and a string cannot be added to a set.'],
          ['response = client.generate(text)', 'That drops the instruction. The model would get only the data.'],
        ],
        {
          lineWhy: { 1: 'The data is fine.', 3: 'The call is fine. The problem is in how the prompt was built.' },
          correct: 'Without the `f` prefix, Python keeps `{text}` as literal characters, so the model receives the placeholder and not the invoice.',
          verify: [{ py: 'text = "Invoice 42 is overdue by 10 days."\nprompt = f"Summarise this in one sentence: {text}"\nprint(prompt)', expect: 'Summarise this in one sentence: Invoice 42 is overdue by 10 days.' }],
        },
      ),
    ),
    piece(
      'Log, version and test your prompts',
      [
        P('A prompt is **code**. Store it in version control, give it a version, and log the exact prompt and the response for each call, so you can reproduce a failure. Change one thing at a time, and compare versions on the same test inputs. The evaluation lessons later show how to do this systematically.'),
      ],
      mc(
        'q6',
        'A prompt change "seems better", but a customer later reports a regression. What would have prevented this?',
        ['Testing both versions on the same saved set of realistic inputs before releasing, and versioning prompts like code', 'Systematic comparison catches regressions that a few casual tries miss.'],
        [
          ['Writing longer prompts', 'Length does not guarantee quality.'],
          ['Using a different font in the editor', 'Presentation has no effect on model behaviour.'],
          ['Never changing prompts', 'Prompts must evolve. The point is to change them safely.'],
        ],
      ),
    ),
  ],
  summary: [
    'Chat prompts are lists of role-tagged messages: system (your standing rules), user (the request and data) and assistant (earlier replies).',
    'The model has no memory, so your code resends the history, which counts towards context and cost.',
    'A good prompt covers role or context, task, data, rules and output format.',
    'Prompts are built by code and are code: watch template bugs, log them, version them and test them.',
  ],
  goDeeper: [TUTORIAL, REPORT, ANTHROPIC_DOCS],
})
