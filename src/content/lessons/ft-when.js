import { FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const PEFT = { label: 'Hugging Face PEFT documentation', url: 'https://huggingface.co/docs/peft/index' }
const UNSLOTH = { label: 'Unsloth: fast fine-tuning (repo in your folder)', local: '04_Generative_AI/repos/unsloth' }
const SURVEY = { label: 'Gao et al. 2023: RAG survey, comparing RAG and fine-tuning (PDF in your folder)', local: '04_Generative_AI/pdfs/Gao_2023_RAG_Survey.pdf' }

export default lesson({
  id: 'ft-when',
  title: 'Prompting, RAG or fine-tuning?',
  module: 'genai',
  topic: 'fine-tuning',
  minutes: 7,
  pieces: [
    piece(
      'Three different levers',
      [
        P('When a model does not do what you need, there are three tools, and they fix **different** things. Choosing wrongly wastes weeks. The question to ask is: **is the model missing knowledge, or missing behaviour?**'),
        TABLE(
          ['Tool', 'Changes', 'Fixes'],
          ['Prompting', 'The instructions', 'Unclear tasks, wrong format, wrong tone (cheap, instant)'],
          ['RAG', 'The context', 'Missing or changing **knowledge**: your documents, recent facts, private data'],
          ['Fine-tuning', 'The weights', 'Missing **behaviour**: a consistent style, a narrow task done reliably, a format followed every time'],
        ),
        NOTE('The common mistake is fine-tuning to teach facts. Facts change, and a fine-tune freezes them into the weights with no way to cite or update them. Facts belong in retrieval.'),
      ],
      mc(
        'q1',
        'Your assistant must answer from a policy library that is updated weekly. Which tool fits?',
        ['RAG, because the knowledge changes and must be cited, so it belongs in retrieved context rather than in the weights', 'Updating an index is cheap, and answers can point at sources.'],
        [
          ['Fine-tuning, so the model memorises the policies', 'The weights would be stale after the next update, and nothing could be cited.'],
          ['Nothing: models already know all company policies', 'They have never seen your private documents.'],
          ['A higher temperature', 'Randomness does not supply knowledge.'],
        ],
      ),
      { goDeeper: [SURVEY, PEFT] },
    ),
    piece(
      'What fine-tuning is actually good at',
      [
        P('Fine-tuning continues training on your own examples, so the model **absorbs a pattern of behaviour**. It shines when:'),
        TABLE(
          ['Goal', 'Why fine-tuning fits'],
          ['A very specific style or voice', 'Hard to describe in words, easy to show in 500 examples'],
          ['A rigid output format, every time', 'The pattern becomes part of the model, not a hopeful instruction'],
          ['One narrow task done cheaply at scale', 'A small fine-tuned model can match a big prompted one, at a fraction of the cost'],
          ['A domain\'s language and conventions', 'Legal, medical or internal shorthand the base model handles awkwardly'],
          ['Shorter prompts', 'Behaviour in the weights means you stop paying for a 2,000-token instruction block on every call'],
        ),
      ],
      mc(
        'q2',
        'Which of these is the strongest case for fine-tuning?',
        ['Classifying 2 million support messages a day in a fixed format, where a small cheap model would save a lot of money', 'A narrow, high-volume task is where a fine-tuned small model pays for itself.'],
        [
          ['Answering questions about documents that change every day', 'That is retrieval.'],
          ['Making the model know today\'s share prices', 'That needs a live tool.'],
          ['Fixing a prompt that was never tested', 'Try clear prompting first, since it is free.'],
        ],
      ),
    ),
    piece(
      'The order of attack',
      [
        P('Work from cheap to expensive, and **measure at every step**. Most teams that jump to fine-tuning first discover afterwards that a better prompt would have done it.'),
        FLOW(['Clear prompt + examples', 'hours'], ['Retrieval for knowledge', 'days'], ['Fine-tune for behaviour', 'weeks'], ['Measure after each step']),
        P('Note that these **combine**. The strongest systems often fine-tune a model to follow a format and use retrieved context well, **and** feed it retrieved documents at run time.'),
      ],
      mc(
        'q3',
        'Why is fine-tuning the last step rather than the first?',
        ['It is the slowest and most expensive to build and maintain, and the cheaper steps often solve the problem, so you should prove they do not first', 'Prompting and retrieval are faster to try and easier to change.'],
        [
          ['Because fine-tuning never works', 'It works well for behaviour. It is simply the costliest tool.'],
          ['Because it requires no data', 'It requires carefully built data, which is the main cost.'],
          ['Because prompts can fix missing knowledge', 'They cannot: that is what retrieval is for.'],
        ],
      ),
    ),
    piece(
      'The real cost is the data',
      [
        P('People imagine the GPU bill is the cost. With modern methods, training a small model can cost less than a dinner. The expensive part is **building and curating the examples**: writing or collecting them, checking they are correct and consistent, and holding back a clean test set. Budget most of your time there, which the next lesson covers.'),
      ],
      predict(
        'q4',
        'You need 800 examples. Writing and reviewing one takes 6 minutes of a person\'s time at $40 an hour, and the GPU run costs $25. What does this print for the labour cost and the total?',
        'examples, minutes, rate, gpu = 800, 6, 40, 25\nlabour = examples * minutes / 60 * rate\nprint(labour, labour + gpu)',
        ['3200.0 3225.0', 'The data costs $3,200 of human time, and the GPU run $25. The compute is about 0.8% of the total, which is why data quality is the real project.'],
        [
          ['25.0 3225.0', 'The first number is the labour cost, which is 80 hours at $40.'],
          ['3200.0 3200.0', 'The total includes the $25 GPU run.'],
          ['320.0 345.0', '800 examples at 6 minutes is 80 hours, not 8.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'What fine-tuning will not do',
      [
        P('Set expectations honestly before you promise anything:'),
        TABLE(
          ['Hope', 'Reality'],
          ['"It will stop hallucinating."', 'It may hallucinate in your format. Grounding comes from retrieval and checks.'],
          ['"It will learn our 10,000 documents."', 'Weights are a poor, uncitable, unupdatable store of facts.'],
          ['"A small fine-tune will beat the best model at everything."', 'It can match it on **one narrow task**, not in general.'],
          ['"We can fine-tune once and forget."', 'When the base model, the task or the data changes, you retrain and re-evaluate.'],
          ['"500 examples will fix a vague goal."', 'Inconsistent examples teach inconsistency. Define the task first.'],
        ),
      ],
      mc(
        'q5',
        'A manager says "fine-tune the model so it stops making things up". What is the honest response?',
        ['Fine-tuning shapes behaviour, so it can teach the model to answer only from provided sources and to decline otherwise, but grounding itself comes from retrieval plus verification', 'Fine-tuning can reinforce good habits, not supply missing facts.'],
        [
          ['Agree: fine-tuning removes hallucinations', 'It does not, and promising that will disappoint.'],
          ['Refuse: nothing can reduce hallucinations', 'Retrieval, citations, checks and good fine-tuning all help.'],
          ['Suggest raising the temperature', 'That increases invention.'],
        ],
      ),
    ),
    piece(
      'A decision checklist',
      [
        P('Before starting a fine-tune, you should be able to answer yes to all of these. If not, go back a step.'),
        TABLE(
          ['Check', 'Why'],
          ['Is the gap behaviour, not knowledge?', 'Knowledge gaps belong to retrieval'],
          ['Have you tried a careful prompt with examples, and measured it?', 'It may already be enough'],
          ['Do you have (or can you build) a few hundred consistent examples?', 'Below that, examples in the prompt usually win'],
          ['Do you have an evaluation set the fine-tune has never seen?', 'Otherwise you cannot tell whether it helped'],
          ['Can you afford to retrain when things change?', 'A fine-tune is a maintained asset, not a one-off'],
        ),
        NOTE('One more cheap option before fine-tuning: try a different or larger base model. A model switch takes an afternoon.'),
      ],
      mc(
        'q6',
        'You want a fine-tune but have no held-back evaluation set. Why is that a problem?',
        ['Without data the fine-tune never saw, you cannot tell whether it improved anything or simply memorised the training examples', 'Evaluation is what turns a fine-tune from a hope into a result.'],
        [
          ['Evaluation sets are only needed for classification', 'Every fine-tune needs one.'],
          ['The training loss tells you everything', 'A falling training loss is consistent with pure memorisation.'],
          ['You can ask the model whether it improved', 'The model cannot measure itself.'],
        ],
      ),
    ),
  ],
  summary: [
    'Prompting fixes instructions, RAG fixes missing or changing knowledge, and fine-tuning fixes behaviour: style, format and narrow tasks.',
    'Never fine-tune to store facts. They go stale, cannot be cited and cannot be updated.',
    'Work cheap to expensive (prompt, retrieve, fine-tune), measure at each step, and combine them where it helps.',
    'The dominant cost is building consistent examples, and a fine-tune needs a held-back evaluation set and ongoing maintenance.',
  ],
  goDeeper: [PEFT, UNSLOTH, SURVEY],
})
