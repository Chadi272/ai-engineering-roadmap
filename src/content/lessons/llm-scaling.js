import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const CHINCHILLA = { label: 'Hoffmann et al. 2022: Training Compute-Optimal Large Language Models, "Chinchilla" (PDF in your folder)', local: '04_Generative_AI/pdfs/Hoffmann_2022_Chinchilla_Scaling_Laws.pdf' }
const KAPLAN = { label: 'Kaplan et al. 2020: Scaling Laws for Neural Language Models', url: 'https://arxiv.org/abs/2001.08361' }
const CS336 = { label: 'Stanford CS336: Language Modeling from Scratch', url: 'https://cs336.stanford.edu/' }

export default lesson({
  id: 'llm-scaling',
  title: 'Scaling laws',
  module: 'genai',
  topic: 'llm-fundamentals',
  minutes: 6,
  pieces: [
    piece(
      'Loss follows a pattern',
      [
        P('One of the most important findings in modern AI is that the loss of a language model falls in a **smooth, predictable way** as you increase three things: the number of **parameters** `N`, the amount of **training data** `D` (in tokens), and the **compute** `C` spent on training. Plot the loss against any of them on logarithmic axes and you get nearly a straight line, over many orders of magnitude. These are the **scaling laws**.'),
        P('This turned model building from guesswork into planning: you can train small models, fit the curve, and **predict** how a much larger model will perform before spending the money on it.'),
      ],
      mc(
        'q1',
        'What is the practical value of scaling laws for a team planning a very expensive training run?',
        ['They let the team predict the performance of a large model from smaller experiments, before paying for the full run', 'Smooth, predictable trends make planning possible.'],
        [
          ['They guarantee the model will be perfect', 'They describe how loss falls, not whether the model is perfect.'],
          ['They remove the need for data', 'More data is part of what the laws describe.'],
          ['They show that bigger is never better', 'They show that, within limits, scale reliably helps.'],
        ],
      ),
      { goDeeper: [KAPLAN, CHINCHILLA] },
    ),
    piece(
      'The compute budget',
      [
        P('For a transformer, the training compute is roughly **C ≈ 6 × N × D** floating-point operations: about 6 per parameter per training token (forward and backward pass together). It is a rule of thumb, and a surprisingly good one.'),
      ],
      predict(
        'q2',
        'A model has 7 billion parameters and trains on 140 billion tokens. What does this print for the approximate compute in FLOPs?',
        'N = 7e9\nD = 140e9\nprint(f"{6 * N * D:.2e}")',
        ['5.88e+21', '6 × 7 billion × 140 billion ≈ 5.88 × 10²¹ operations. Doubling either the model size or the data doubles the compute.'],
        [
          ['5.88e+10', 'The exponent is far too small. Multiply the three numbers in full.'],
          ['9.80e+20', 'That leaves out the factor of 6.'],
          ['1.47e+11', 'That multiplies the wrong numbers.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Chinchilla: balance model size and data',
      [
        P('Early large models were trained on relatively little data for their size. The 2022 **Chinchilla** study showed that, for a **fixed compute budget**, the best results come from scaling the **model size and the number of training tokens together**, with roughly **20 tokens per parameter**. Their 70-billion-parameter Chinchilla, trained on about 1.4 trillion tokens, beat a much larger model that had seen far fewer tokens.'),
        TABLE(
          ['Model size', 'Compute-optimal tokens (about 20 per parameter)'],
          ['1 billion', 'About 20 billion'],
          ['7 billion', 'About 140 billion'],
          ['70 billion', 'About 1.4 trillion'],
        ),
      ],
      predict(
        'q3',
        'Chinchilla had 70 billion parameters and was trained on 1.4 trillion tokens. What does this print for its tokens per parameter?',
        'tokens = 1_400_000_000_000\nparams = 70_000_000_000\nprint(tokens / params)',
        ['20.0', '1.4 trillion ÷ 70 billion = 20 tokens per parameter, which is the rough compute-optimal ratio.'],
        [
          ['2.0', 'That is ten times too small. Check the number of zeros.'],
          ['200.0', 'That is ten times too large.'],
          ['0.05', 'That inverts the ratio (parameters per token).'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Beyond "compute-optimal"',
      [
        P('Chinchilla\'s answer minimises the loss for a fixed **training** budget. But a model is trained once and then **used millions of times**, and each use costs compute in proportion to the model\'s **size**. So a smaller model, trained on **far more tokens** than the compute-optimal amount, can be cheaper overall and still very good. Many recent open models are trained this way, on far more than 20 tokens per parameter.'),
        NOTE('"Optimal" depends on what you optimise. Chinchilla optimises training cost, and companies that serve a model to many users often care about the cost of use.'),
      ],
      mc(
        'q4',
        'Why might a company deliberately train a smaller model on far more tokens than the compute-optimal amount?',
        ['A smaller model is cheaper to run for every user request, and the extra training makes up for its size, which lowers the total cost over its lifetime', 'Training cost is paid once, and serving cost is paid on every request.'],
        [
          ['Because Chinchilla\'s result is wrong', 'It is correct for its goal. The goal differs.'],
          ['Because more tokens make a model smaller', 'The model\'s size is set by its design, not by the data.'],
          ['Because small models never need data', 'Every model needs training data.'],
        ],
      ),
    ),
    piece(
      'Data quality and the data wall',
      [
        P('Scaling laws treat tokens as interchangeable, but they are not. **Quality and diversity** matter: careful filtering, deduplication and a good mix of code, books, maths and web text can beat sheer volume. And high-quality text on the internet is finite, which raises the question of how much more data is available. Techniques used to stretch it include training for several passes over the data, **synthetic data** generated by models, and specialised data for reasoning tasks.'),
      ],
      mc(
        'q5',
        'Which statement best reflects how data matters for model quality?',
        ['Both the quantity and the quality of the data matter, and filtering and deduplication can improve a model without adding tokens', 'Cleaner, more varied data gives more useful learning per token.'],
        [
          ['Only the number of tokens matters', 'Quality and diversity change what the model learns per token.'],
          ['Duplicate text is the most valuable training data', 'Heavy duplication wastes compute and can encourage memorisation.'],
          ['Data does not matter once a model is large enough', 'Data remains central at every scale.'],
        ],
      ),
    ),
    piece(
      'Spending compute at answer time',
      [
        P('Scaling does not stop at training. A newer direction spends more compute **at inference time**: letting the model produce a long internal chain of reasoning before it answers, trying several solutions and picking the best, or checking its own work. Reasoning-focused models are built on this idea, and show better results on hard problems at a higher cost per answer and slower replies.'),
        TABLE(
          ['Where compute is spent', 'Effect'],
          ['More training (parameters, data)', 'A stronger base for every question'],
          ['More inference-time thinking', 'Better results on hard questions, at a higher cost and latency per question'],
        ),
      ],
      mc(
        'q6',
        'A question needs careful multi-step reasoning, and you can accept a slower and more expensive answer. What does scaling research suggest?',
        ['Spend more compute at inference time, for example by letting a reasoning model think longer', 'Extra thinking at answer time improves results on hard problems.'],
        [
          ['Use the smallest possible model with no reasoning', 'That would reduce quality on hard problems.'],
          ['Nothing can improve an answer after training', 'Inference-time compute is an active way to improve answers.'],
          ['Ask the same question once with temperature 0 and trust it', 'For hard multi-step problems, more reasoning typically helps.'],
        ],
      ),
    ),
  ],
  summary: [
    'Loss falls smoothly and predictably with more parameters, data and compute, which makes training runs plannable.',
    'Training compute is roughly 6 × parameters × tokens.',
    'Chinchilla: for a fixed training budget, scale model size and data together, at about 20 tokens per parameter.',
    'Serving cost often argues for smaller models trained on more data. Data quality matters, and compute can also be spent at inference time.',
  ],
  goDeeper: [CHINCHILLA, KAPLAN, CS336],
})
