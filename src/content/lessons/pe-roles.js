import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const TUTORIAL = { label: 'Anthropic prompt engineering tutorial: chapter 3 (notebook in your folder)', local: '04_Generative_AI/repos/prompt-eng-interactive-tutorial/Anthropic 1P/03_Assigning_Roles_Role_Prompting.ipynb' }
const REPORT = { label: 'Schulhoff et al. 2024: The Prompt Report (PDF in your folder)', local: '04_Generative_AI/pdfs/Schulhoff_2024_The_Prompt_Report.pdf' }
const ANTHROPIC_DOCS = { label: 'Anthropic documentation: giving the model a role with a system prompt', url: 'https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/system-prompts' }

export default lesson({
  id: 'pe-roles',
  title: 'Assigning roles',
  module: 'genai',
  topic: 'prompt-engineering',
  minutes: 5,
  pieces: [
    piece(
      'What a role does',
      [
        P('**Role prompting** means telling the model who it is in this task: "You are a senior tax accountant", "You are a patient maths tutor for 12-year-olds", "You are a strict code reviewer". A role steers the model\'s **tone, vocabulary, focus and level of detail**, because the model has seen how such people write.'),
        P('Roles go most naturally in the **system prompt**, where they stay in force for the whole conversation.'),
        CODE('system = "You are a careful code reviewer. You focus on bugs and security issues, and ignore style."'),
      ],
      mc(
        'q1',
        'What is the main effect of assigning the model a role?',
        ['It shapes the style, focus and level of detail of the answer', 'The role selects which kind of writer the model imitates.'],
        [
          ['It gives the model new factual knowledge', 'A role does not add facts. The knowledge is whatever the model already has.'],
          ['It increases the context window', 'The role takes up some of the window, and does not enlarge it.'],
          ['It lets the model access the internet', 'Tools provide that. A role is only text.'],
        ],
      ),
      { goDeeper: [TUTORIAL, ANTHROPIC_DOCS] },
    ),
    piece(
      'Same question, different roles',
      [
        P('The same question can deserve very different answers. "Is this contract risky?" from a founder, a lawyer or a student calls for a different depth. A role plus an audience gives the model enough to choose well.'),
        TABLE(
          ['Role in the prompt', 'Likely effect'],
          ['"You are a friendly onboarding guide for new users."', 'Warm, simple, step by step'],
          ['"You are a security auditor."', 'Looks for risks, formal, lists issues'],
          ['"You are a terse command-line assistant."', 'Very short answers, little explanation'],
        ),
      ],
      mc(
        'q2',
        'You want an assistant that points out every possible security problem in a code change, even minor ones. Which system prompt fits best?',
        ['"You are a meticulous security auditor. List every possible vulnerability, with its severity."', 'The role, the focus and the output expectations all point the same way.'],
        [
          ['"You are a helpful assistant."', 'It is too generic to emphasise security.'],
          ['"You are a poet."', 'A poet would focus on style, not on vulnerabilities.'],
          ['"Be nice."', 'Tone alone does not set the task.'],
        ],
      ),
    ),
    piece(
      'Roles are not magic',
      [
        P('A role steers style and focus, but it **cannot create skills or facts** the model lacks. "You are a world-class physicist" does not make wrong physics right. Telling a model it is an expert is not a substitute for **giving it the data**, **the rules** and **the format**. Use a role together with a clear task, not instead of one.'),
        NOTE('Research on role prompting shows mixed results for accuracy on reasoning tasks. It reliably helps with tone and style, so evaluate it for your own task rather than assuming it works.'),
      ],
      mc(
        'q3',
        'A model answers a niche medical question wrongly. A teammate suggests adding "You are a leading specialist." What is the realistic expectation?',
        ['It may change the tone and confidence, but it does not add missing knowledge, so provide reliable source material and check the facts', 'A role does not fix a knowledge gap.'],
        [
          ['It will now have specialist-level knowledge', 'The weights are unchanged.'],
          ['It will refuse all questions', 'The role does not make it refuse.'],
          ['It will give the same answer, but with a bigger font', 'A role changes wording, not fonts. And it will not fix the facts.'],
        ],
      ),
    ),
    piece(
      'Boundaries and persona rules',
      [
        P('For a product, the system prompt also sets **boundaries**: what the assistant is for, what it must decline, how it handles questions out of scope, and how it speaks about the company. Be explicit: "You answer only questions about Acme billing. For anything else, say you can only help with billing and suggest contacting support."'),
        CODE('You are Acme\'s billing assistant.\n- Answer only questions about invoices, payments and refunds.\n- If asked about anything else, say you can only help with billing.\n- Never promise a refund. Explain the policy and offer to open a ticket.'),
      ],
      mc(
        'q4',
        'Why should a product\'s system prompt state what the assistant must decline?',
        ['Without boundaries, the model will try to help with anything, including topics and promises the company does not want it to make', 'Explicit scope keeps the behaviour predictable.'],
        [
          ['Because models cannot answer more than one topic', 'Models handle many topics. The boundary is a product decision.'],
          ['Because declining makes the answer faster', 'Speed is not the reason.'],
          ['Because the system prompt is invisible to everyone', 'Users can sometimes extract it, so do not hide secrets in it.'],
        ],
      ),
    ),
    piece(
      'Keep secrets out of the system prompt',
      [
        P('Never treat the system prompt as a safe place for **secrets** such as API keys, passwords, or private data. Users can often coax a model into repeating its instructions. Put secrets in your back-end code, and give the model only what it needs to know. The same goes for rules that must be **enforced**: if a rule matters (for example "never reveal another customer\'s data"), enforce it in code and permissions, and not only in a prompt.'),
      ],
      predict(
        'q5',
        'Your back end builds a system prompt from the logged-in user only. What does this print as the number of customers whose data the prompt contains?',
        'customers = {1: "Ana", 2: "Ben", 3: "Cara"}\nlogged_in = 2\nprompt_data = {logged_in: customers[logged_in]}\nprint(len(prompt_data))',
        ['1', 'Only the logged-in customer\'s record goes into the prompt. What is not in the prompt cannot be leaked by the model.'],
        [
          ['3', 'Putting all customers in the prompt would let a clever question expose them.'],
          ['0', 'The logged-in customer\'s data is included.'],
          ['2', 'The key 2 is the customer id, not the number of customers.'],
        ],
        { py: true },
      ),
    ),
  ],
  summary: [
    'A role in the system prompt steers tone, vocabulary, focus and detail.',
    'Pair a role with a clear task, data and format. It does not add knowledge or facts.',
    'Use the system prompt to set scope and boundaries, including what to decline.',
    'Never put secrets in it, and enforce important rules in code, with the model seeing only the data it needs.',
  ],
  goDeeper: [TUTORIAL, REPORT, ANTHROPIC_DOCS],
})
