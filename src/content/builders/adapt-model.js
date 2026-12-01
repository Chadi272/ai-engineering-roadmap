// GenAI boss level (Builder): choose how to adapt a model. Simplified teaching rules, not real benchmarks.
const fmt = (n) => Number(n.toFixed(1))
const CLAMP = (n) => Math.max(0, Math.min(100, n))

const OPTIONS = {
  knowledge: [
    { id: 'none', label: 'Rely on the model\'s own knowledge', desc: 'The model answers from what it learned in training.' },
    { id: 'paste', label: 'Paste the whole handbook into every prompt', desc: 'All 400 pages in the context, every single call.' },
    { id: 'rag', label: 'Retrieve the relevant passages for each question', desc: 'Index the handbook, and fetch the few passages that matter.' },
    { id: 'finetune_facts', label: 'Fine-tune the model on the handbook text', desc: 'Train the facts into the weights.' },
  ],
  behaviour: [
    { id: 'plain', label: 'A one-line prompt: "answer the question"', desc: 'No role, rules or format.' },
    { id: 'engineered', label: 'A careful prompt with rules, format and few-shot examples', desc: 'About 900 tokens of instructions on every call.' },
    { id: 'finetune_style', label: 'Fine-tune a small model on 800 reviewed examples', desc: 'The required style and format go into the weights, so prompts get short.' },
  ],
  model: [
    { id: 'small', label: 'A small model', desc: 'Cheap and fast, weaker at reasoning.' },
    { id: 'large', label: 'A large frontier model', desc: 'Strongest reasoning, highest price per token.' },
  ],
  grounding: [
    { id: 'off', label: 'No grounding instructions', desc: 'The model answers however it sees fit.' },
    { id: 'strict', label: 'Answer only from the context, cite sources, say when not found', desc: 'Explicit grounding rules and a refusal path.' },
  ],
  eval: [
    { id: 'none', label: 'Ship it and watch for complaints', desc: 'No measurement before release.' },
    { id: 'set', label: 'A tagged evaluation set of 120 questions, run on every change', desc: 'Includes unanswerable and edge cases.' },
  ],
}

const find = (list, id) => list.find((o) => o.id === id)

function evaluate(c) {
  let accuracy = 25
  let freshness = 20
  let economy = 70
  const lines = []
  const add = (slot, text, da, df, de) => {
    accuracy += da
    freshness += df
    economy += de
    lines.push({ slot, text, d: { accuracy: fmt(da), freshness: fmt(df), economy: fmt(de) } })
  }

  const k = {
    none: [0, 0, 5, 'The handbook is internal, so the model has never seen it. It guesses, and the answers cannot be fresh.'],
    paste: [22, 40, -45, 'Every fact is available, and always current, but 400 pages in every prompt is enormously expensive and slow.'],
    rag: [30, 45, 0, 'The relevant passages are fetched per question, so answers are current and the context stays small. Re-indexing a changed page takes minutes.'],
    finetune_facts: [10, -15, -5, 'Facts in the weights cannot be cited and go stale the moment the handbook changes, and every update means retraining.'],
  }[c.knowledge]
  add('Knowledge', k[3], k[0], k[1], k[2])

  const b = {
    plain: [-10, 0, 3, 'With no rules, format or examples, the answers are inconsistent and often miss what was asked.'],
    engineered: [20, 0, -8, 'Rules, format and examples lift quality a lot, at the cost of about 900 instruction tokens on every call.'],
    finetune_style: [24, 0, 6, 'The behaviour sits in the weights, so quality is high and prompts are short, which saves tokens on every call. It cost a week of data work up front.'],
  }[c.behaviour]
  add('Behaviour', b[3], b[0], b[1], b[2])

  const m = {
    small: [c.behaviour === 'finetune_style' ? 8 : -6, 18, c.behaviour === 'finetune_style'
      ? 'A small model fine-tuned for this one narrow task performs well and costs very little to run.'
      : 'A small model prompted for a demanding task struggles with the harder questions.'],
    large: [12, -22, 'The frontier model reasons best on awkward questions, and costs many times more per call.'],
  }[c.model]
  add('Model', m[2], m[0], 0, m[1])

  add(
    'Grounding',
    c.grounding === 'strict'
      ? 'Telling it to answer only from the retrieved context, cite sources and admit when something is missing removes most invented answers.'
      : 'Without grounding rules, the model fills gaps with plausible inventions, and users cannot check anything.',
    c.grounding === 'strict' ? (c.knowledge === 'rag' || c.knowledge === 'paste' ? 18 : 4) : -18,
    0,
    c.grounding === 'strict' ? -1 : 0,
  )

  add(
    'Evaluation',
    c.eval === 'set'
      ? 'A tagged set of 120 questions, including unanswerable ones, catches regressions before users do and shows which question types are weak.'
      : 'With no evaluation set, nobody can tell whether a change helped, so quality drifts.',
    c.eval === 'set' ? 10 : -8,
    0,
    c.eval === 'set' ? -2 : 0,
  )

  return {
    scores: { accuracy: Math.round(CLAMP(accuracy)), freshness: Math.round(CLAMP(freshness)), economy: Math.round(CLAMP(economy)) },
    lines,
  }
}

export default {
  id: 'adapt-model',
  title: 'Build: prompt, RAG or fine-tune?',
  module: 'genai',
  minutes: 10,
  brief:
    'A company wants an assistant that answers staff questions from a 400-page internal handbook, which is edited most weeks. Answers must be accurate and checkable, must reflect the current handbook, and the thing runs 60,000 times a day, so cost matters. Decide how to supply the knowledge, how to get the behaviour you need, which model to use, and how you will know it works.',
  note: 'Scores come from simplified rules written for learning, not from real benchmarks. They follow the lessons on prompting, RAG and fine-tuning.',
  baseNote: 'Every score starts from a base (accuracy 25, freshness 20, economy 70), and each choice adds or removes points.',
  metrics: [
    { id: 'accuracy', label: 'Answer accuracy', goal: 80, short: 'Accuracy' },
    { id: 'freshness', label: 'Keeping up with handbook edits', goal: 55, short: 'Freshness' },
    { id: 'economy', label: 'Cost efficiency at 60k/day', goal: 60, short: 'Economy' },
  ],
  defaults: { knowledge: 'none', behaviour: 'plain', model: 'large', grounding: 'off', eval: 'none' },
  slots: [
    { id: 'knowledge', label: 'How the handbook reaches the model', options: OPTIONS.knowledge },
    { id: 'behaviour', label: 'How you get the behaviour you need', options: OPTIONS.behaviour },
    { id: 'model', label: 'Model size', options: OPTIONS.model },
    { id: 'grounding', label: 'Grounding rules', options: OPTIONS.grounding },
    { id: 'eval', label: 'Evaluation', options: OPTIONS.eval },
  ],
  evaluate,
  slotText(id, c) {
    return find(OPTIONS[id], c[id]).label
  },
  hints: {
    accuracy: 'Accuracy is below the goal. Does the model actually have the handbook in front of it, is it told how to use it, and is anything measuring the result?',
    freshness: 'Freshness is below the goal. Where do the facts live? Which option can reflect an edit made this morning without retraining?',
    economy: 'Economy is below the goal. At 60,000 calls a day, what is being paid for on every single call?',
  },
  reflections: [
    {
      when: (c) => c.knowledge === 'rag',
      prompt: 'Why is retrieval the right home for the handbook\'s facts, rather than the model\'s weights?',
      options: [
        { id: 'a', text: 'The facts change weekly, and retrieval lets an edit take effect after re-indexing, with sources the user can check.' },
        { id: 'b', text: 'Retrieval makes the model reason better.' },
        { id: 'c', text: 'Weights cannot store text at all.' },
        { id: 'd', text: 'Retrieval removes the need for a prompt.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Knowledge that changes, and that must be cited, belongs in retrieved context. Fine-tuning would freeze this week\'s handbook into the weights, uncitable and stale by the next edit.',
        wrong: {
          b: 'Retrieval supplies facts. It does not improve the model\'s reasoning ability.',
          c: 'Weights do absorb information. The problems are that it cannot be cited or updated.',
          d: 'You still need a prompt telling the model how to use the retrieved context.',
        },
      },
    },
    {
      when: (c) => c.behaviour === 'finetune_style' && c.model === 'small',
      prompt: 'You fine-tuned a small model for style and format. Why does that improve cost efficiency as well as accuracy here?',
      options: [
        { id: 'a', text: 'The behaviour lives in the weights, so the long instruction block is no longer sent on every call, and a small model is far cheaper per token.' },
        { id: 'b', text: 'Fine-tuning makes tokens cheaper to buy.' },
        { id: 'c', text: 'Fine-tuned models need no context at all.' },
        { id: 'd', text: 'Small models are always more accurate than large ones.' },
      ],
      answer: 'a',
      explain: {
        correct: 'This is the classic win: a narrow task, fine-tuned into a small model, matches a prompted large model while cutting both the per-token price and the prompt length. It only works because the task is narrow and you did the data work.',
        wrong: {
          b: 'Prices are set by the provider or your hardware. What changes is how many tokens you send and which model runs.',
          c: 'It still needs the retrieved handbook passages in context.',
          d: 'They are not. A small model wins here because the task is narrow and it was tuned for it.',
        },
      },
    },
    {
      when: () => true,
      prompt: 'Why does a grounding instruction raise accuracy so much more when the handbook is actually in the context?',
      options: [
        { id: 'a', text: '"Answer only from the context and say when it is not there" can only work if there is relevant context to answer from.' },
        { id: 'b', text: 'Grounding instructions add facts to the prompt.' },
        { id: 'c', text: 'Grounding only affects the output format.' },
        { id: 'd', text: 'Grounding instructions make the model larger.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Grounding rules convert available context into checkable answers, and an honest refusal when the context is silent. Told to ground itself with nothing to ground in, a model can only refuse everything.',
        wrong: {
          b: 'The instruction adds no facts. Retrieval does that.',
          c: 'It changes what the model is willing to claim, not merely how it is formatted.',
          d: 'The model is unchanged.',
        },
      },
    },
  ],
  points: { pass: 50, reflection: 20 },
  goDeeper: [
    { label: 'Gao et al. 2023: RAG survey (PDF in your folder)', local: '04_Generative_AI/pdfs/Gao_2023_RAG_Survey.pdf' },
    { label: 'Hugging Face PEFT documentation', url: 'https://huggingface.co/docs/peft/index' },
  ],
}
