import { FLOW, NOTE, P, TABLE, arrange, lesson, mc, piece } from '../kit.js'

const DPO = { label: 'Rafailov et al. 2023: Direct Preference Optimization (PDF in your folder)', local: '04_Generative_AI/pdfs/Rafailov_2023_DPO.pdf' }
const TRL = { label: 'Hugging Face TRL documentation', url: 'https://huggingface.co/docs/trl/index' }
const CS336 = { label: 'Stanford CS336: Language Modeling from Scratch', url: 'https://cs336.stanford.edu/' }

export default lesson({
  id: 'llm-training-stages',
  title: 'Pretraining, instruction tuning and RLHF',
  module: 'genai',
  topic: 'llm-fundamentals',
  minutes: 6,
  pieces: [
    piece(
      'Three stages of building a chat model',
      [
        P('A model that chats helpfully is not trained in one step. The usual recipe has three stages, and each fixes a different weakness of the one before.'),
        FLOW(['Pretraining', 'learn language and knowledge'], ['Instruction tuning', 'learn to follow requests'], ['Preference tuning', 'learn what people prefer']),
        TABLE(
          ['Stage', 'Data', 'Result'],
          ['1. Pretraining', 'Trillions of tokens of text and code from many sources', 'A **base model**: great at continuing text, but not at following instructions'],
          ['2. Instruction tuning (supervised fine-tuning, SFT)', 'Thousands to millions of (instruction, ideal response) examples', 'A model that answers requests instead of just continuing them'],
          ['3. Preference tuning (RLHF, DPO and relatives)', 'Comparisons: which of two answers is better', 'A model that is more helpful, honest and safe'],
        ),
      ],
      arrange(
        'q1',
        'Put the stages of building a chat model in order.',
        [
          [0, 'Pretrain on a huge text corpus (next-token prediction)'],
          [0, 'Instruction-tune on (instruction, response) examples'],
          [0, 'Tune on human preferences between answers'],
        ],
        {
          solution: 'Pretraining, instruction tuning, preference tuning',
          correct: 'Yes. Broad knowledge comes first, then the behaviour of an assistant, then refinement towards what people prefer.',
          wrong: 'The model needs a broad knowledge of language before it can learn to follow instructions, and preference tuning polishes that behaviour.',
        },
      ),
      { goDeeper: [CS336, TRL] },
    ),
    piece(
      'Pretraining: the base model',
      [
        P('Pretraining is the most expensive stage by far: next-token prediction over a very large and diverse corpus, running on thousands of GPUs for weeks or months. The resulting **base model** knows a lot about language and the world, but it simply continues text. Ask it "What is the capital of France?" and it may continue with more quiz questions instead of answering, because that is a likely continuation.'),
        NOTE('Pretraining also fixes the knowledge cutoff: the model knows nothing about events after its training data was collected.'),
      ],
      mc(
        'q2',
        'You give a base model (pretrained only) the text "Write a poem about the sea." What is it likely to do?',
        ['Continue the text in a plausible way, which may be more instructions rather than a poem', 'A base model predicts likely continuations. It is not trained to follow requests.'],
        [
          ['Always write exactly one clean poem', 'That behaviour comes from later tuning.'],
          ['Refuse because it has no training', 'It has plenty of training, just not on following instructions.'],
          ['Search the web for a poem', 'A plain model has no web access.'],
        ],
      ),
    ),
    piece(
      'Instruction tuning (SFT)',
      [
        P('To turn the base model into an assistant, you continue training it on **examples of the behaviour you want**: an instruction paired with a high-quality response, formatted in the chat template. The loss is still next-token prediction, but only on the response. A relatively small set of good examples is enough to change the model\'s behaviour dramatically, because the knowledge is already there. SFT mostly teaches **style and format**.'),
        TABLE(
          ['Instruction', 'Good response'],
          ['Summarise this email in one sentence.', 'The customer asks for a refund because the item arrived broken.'],
          ['Translate "good morning" to Spanish.', 'Buenos días.'],
        ),
      ],
      mc(
        'q3',
        'What does instruction tuning mainly change about a base model?',
        ['How it behaves: it learns to follow requests and respond in the expected format, using knowledge it already has', 'SFT teaches the form of an assistant, not a large amount of new facts.'],
        [
          ['It teaches it most of its world knowledge', 'World knowledge comes mostly from pretraining.'],
          ['It makes the model smaller', 'The model\'s size is unchanged.'],
          ['It adds internet access', 'Internet access is a tool you add around the model.'],
        ],
      ),
    ),
    piece(
      'Preference tuning: RLHF',
      [
        P('Some qualities, like "helpful", "honest" and "harmless", are hard to write down as one correct answer, but easy for a person to **compare**: "answer A is better than answer B". **Reinforcement learning from human feedback (RLHF)** uses this. First, collect comparisons from people. Then train a **reward model** that scores answers the way people did. Finally, adjust the language model with reinforcement learning so that it produces answers that the reward model rates highly, while staying close to its starting point.'),
        FLOW(['Collect comparisons: A vs B'], ['Train a reward model'], ['Optimise the LLM to earn high reward'], ['A more helpful assistant']),
      ],
      mc(
        'q4',
        'Why is RLHF used for qualities like helpfulness, instead of just supervised examples?',
        ['It is easier for people to say which of two answers is better than to write the perfect answer, and a reward model turns those comparisons into a training signal', 'Comparisons capture subtle preferences that are hard to specify directly.'],
        [
          ['Because humans never write examples', 'They do write examples for SFT. Comparisons are a complementary signal.'],
          ['Because reinforcement learning is cheaper than any other method', 'It is not necessarily cheaper. It captures a different kind of signal.'],
          ['Because the reward model replaces the language model', 'The reward model only scores answers. The language model is the one being improved.'],
        ],
      ),
    ),
    piece(
      'DPO and other shortcuts',
      [
        P('RLHF has several moving parts and can be unstable. **Direct preference optimization (DPO)** gets a similar result with a simpler recipe: it trains the model **directly on the preference pairs** (chosen versus rejected answer) with a single supervised-style loss, with no separate reward model and no reinforcement learning loop. It has become a popular default for open models. Related methods use AI feedback in place of human labels (RLAIF) or rules-based rewards for tasks with checkable answers.'),
        TABLE(
          ['', 'RLHF', 'DPO'],
          ['Needs a reward model', 'Yes', 'No'],
          ['Needs an RL loop', 'Yes', 'No'],
          ['Data', 'Preference comparisons', 'Preference comparisons'],
          ['Complexity', 'Higher', 'Lower'],
        ),
      ],
      mc(
        'q5',
        'What is the main advantage of DPO over classic RLHF?',
        ['It learns directly from preference pairs with a simple loss, without a separate reward model or an RL training loop', 'Fewer moving parts make it easier and more stable to run.'],
        [
          ['It needs no preference data at all', 'DPO still needs chosen and rejected answers.'],
          ['It replaces pretraining', 'It comes after pretraining and instruction tuning.'],
          ['It makes the model larger', 'It does not change the model\'s size.'],
        ],
      ),
    ),
    piece(
      'Why this matters when you build',
      [
        P('Knowing the stages helps you choose and debug. A **base** model is the right starting point if you plan to do heavy fine-tuning yourself, and an **instruct or chat** model is the right choice when you want to prompt directly. Preference tuning also shapes behaviour you will notice: refusals, tone, a tendency to agree with the user (sycophancy) and the habit of sounding confident. When a behaviour is hard to remove with prompts, it may be baked in by these stages.'),
      ],
      mc(
        'q6',
        'You want to build a customer-support assistant quickly, just by writing good prompts. Which kind of model should you start from?',
        ['An instruction-tuned (chat) model, because it already follows requests', 'It is ready to be prompted, and you can add fine-tuning later if needed.'],
        [
          ['A base model, because it follows instructions better', 'A base model continues text. It does not reliably follow instructions.'],
          ['A model that has not been trained yet', 'An untrained model produces random output.'],
          ['A reward model', 'A reward model scores answers. It does not generate them.'],
        ],
      ),
    ),
  ],
  summary: [
    'Pretraining (next-token prediction on huge text) builds a base model with broad knowledge, and fixes its knowledge cutoff.',
    'Instruction tuning (SFT) teaches the model to follow requests and respond in a useful format.',
    'Preference tuning (RLHF, DPO and relatives) refines behaviour using comparisons of answers. DPO skips the reward model and RL loop.',
    'Start from an instruct or chat model to prompt directly, and from a base model when you plan heavy custom training.',
  ],
  goDeeper: [DPO, TRL, CS336],
})
