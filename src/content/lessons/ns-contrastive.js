import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const CPC = { label: 'Oord et al. 2018: Representation Learning with Contrastive Predictive Coding (PDF in your folder)', local: '02_Machine_Learning/pdfs/Oord_2018_CPC_InfoNCE.pdf' }

export default lesson({
  id: 'ns-contrastive',
  title: 'Contrastive learning and InfoNCE',
  module: 'ml',
  topic: 'negative-sampling',
  minutes: 7,
  pieces: [
    piece(
      'Pull together, push apart',
      [
        P('**Contrastive learning** trains a model to produce embeddings in which **related items are close** and **unrelated items are far apart**. It needs no hand-written labels: related pairs can come from the data itself, such as two views of the same image, a query and its answer, or a sentence and the next sentence.'),
        FLOW(['Anchor'], ['Positive: pulled closer'], ['Negatives: pushed away']),
      ],
      mc(
        'q1',
        'What is the goal of contrastive learning?',
        ['To place related items close together and unrelated items far apart in embedding space', 'The learned space then reflects which items belong together, which is useful for search and classification.'],
        [
          ['To predict a number for each input', 'That is regression. Contrastive learning shapes a space of embeddings.'],
          ['To compress files', 'It is not a compression method.'],
          ['To sort items alphabetically', 'It organises items by meaning, not by spelling.'],
        ],
      ),
      { goDeeper: [CPC] },
    ),
    piece(
      'The InfoNCE loss',
      [
        P('The most widely used contrastive loss is **InfoNCE**, from the Contrastive Predictive Coding paper. For one anchor, take **one positive** and `N − 1` **negatives**. Score each candidate (for example with a dot product), turn the scores into probabilities with a **softmax**, and ask: how much probability did the **positive** get? The loss is the **negative log** of that probability.'),
        CODE('loss = −log( exp(score_pos) / ( exp(score_pos) + Σ exp(score_neg) ) )'),
        P('It is the same as a classification task with `N` options, where the right answer is the positive.'),
      ],
      predict(
        'q2',
        'The model gives the positive and each of the 3 negatives the same score, 0. It cannot tell them apart. What does this print for the loss?',
        'import math\n\nscores = [0, 0, 0, 0]          # the positive, then 3 negatives\nloss = -math.log(math.exp(scores[0]) / sum(math.exp(s) for s in scores))\nprint(round(loss, 3))',
        ['1.386', 'With four equal scores, the positive gets a probability of 1 in 4, and the loss is −ln(0.25), about 1.386. This is the loss of pure guessing among 4 options, which is ln(4).'],
        [
          ['0.0', 'A loss of 0 would mean the model gives the positive a probability of 1, which is not the case with equal scores.'],
          ['0.25', '0.25 is the probability, not the loss. The loss is the negative logarithm of it.'],
          ['4.0', '4 is the number of candidates. The loss of guessing among them is ln(4), about 1.386.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'A confident, correct model',
      [
        P('When the model scores the positive **much higher** than the negatives, the positive gets nearly all the probability, and the loss falls toward 0. Training pushes the scores in that direction.'),
      ],
      predict(
        'q3',
        'The positive now scores 5 and the three negatives score 0. What does this print for the loss?',
        'import math\n\nscores = [5, 0, 0, 0]\nloss = -math.log(math.exp(scores[0]) / sum(math.exp(s) for s in scores))\nprint(round(loss, 3))',
        ['0.02', 'The positive gets almost all the probability, about 0.98, so the loss is about 0.02. A model that separates positive from negatives well has a loss close to 0.'],
        [
          ['1.386', 'That was the loss with all scores equal. A clear gap in favour of the positive lowers it a lot.'],
          ['5.0', '5 is the positive\'s score. The loss depends on the share of probability the positive receives.'],
          ['0.98', 'That is roughly the probability of the positive. The loss is its negative logarithm.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'The temperature',
      [
        P('Contrastive losses usually divide the scores by a **temperature** `τ` before the softmax. A **small** temperature sharpens the differences, so the loss focuses on the hardest negatives, those with the highest scores. A **large** temperature treats all negatives more evenly. It is an important setting that is tuned per task.'),
        TABLE(
          ['Temperature', 'Effect on the softmax', 'Focus'],
          ['Low (e.g. 0.05)', 'Sharper', 'The hardest negatives dominate'],
          ['High (e.g. 1.0)', 'Smoother', 'All negatives count more evenly'],
        ),
      ],
      mc(
        'q4',
        'You lower the temperature of a contrastive loss. How does the training change?',
        ['It focuses more on the hardest negatives, those that score closest to the positive', 'A sharper softmax gives most of the weight to the highest-scoring negatives, which are the most confusing ones.'],
        [
          ['It ignores all the negatives', 'The negatives still count. Their weights just become more uneven.'],
          ['It turns the task into regression', 'It is still a classification of the positive among the candidates.'],
          ['It removes the need for a batch', 'The temperature does not change how many negatives there are.'],
        ],
      ),
    ),
    piece(
      'More negatives, tighter bound',
      [
        P('The paper shows that minimising the InfoNCE loss **maximises a lower bound on the mutual information** between the two things being related (a measure of how much knowing one tells you about the other). The bound gets **tighter as `N` grows**: more negatives give a better estimate. That is the theoretical reason why larger batches and more negatives tend to help.'),
        CODE('I(x; c) ≥ log(N) − loss'),
      ],
      predict(
        'q5',
        'Using the bound I ≥ log(N) − loss, what does this print for the lower bound when N = 4 and the loss is 0.2? (`math.log` is the natural logarithm.)',
        'import math\n\nN, loss = 4, 0.2\nprint(round(math.log(N) - loss, 3))',
        ['1.186', 'log(4) is about 1.386, and subtracting the loss of 0.2 gives 1.186. A larger N raises log(N), so the same loss would certify a higher lower bound.'],
        [
          ['4.2', 'The bound uses the natural logarithm of N, not N itself.'],
          ['0.2', '0.2 is just the loss. The bound subtracts the loss from log(N).'],
          ['1.586', 'This adds the loss instead of subtracting it.'],
        ],
        { py: true },
      ),
      { goDeeper: [CPC] },
    ),
    piece(
      'Where InfoNCE is used',
      [
        P('InfoNCE or its close relatives train many of the models you use: **text embedding models** for search and RAG, **image-text models** such as CLIP, and self-supervised vision models. They all follow the same recipe: a positive pair, many negatives, and a softmax.'),
        NOTE('The negatives in the batch are what make large-batch training so effective for these models.'),
      ],
      mc(
        'q6',
        'A text-embedding model is trained on (question, answer) pairs with InfoNCE. For each question, what plays the role of the negatives?',
        ['The answers belonging to the other questions in the same batch', 'Each question\'s own answer is the positive. All the other answers in the batch act as negatives, for free.'],
        [
          ['Answers that are labelled as wrong by hand', 'Hand-labelled negatives are rarely available. In-batch negatives are the common choice.'],
          ['The question itself', 'The question is the anchor, not a negative.'],
          ['Nothing: InfoNCE needs no negatives', 'The loss is built on contrasting a positive with negatives.'],
        ],
      ),
    ),
  ],
  summary: [
    'Contrastive learning pulls related items together and pushes unrelated ones apart in embedding space.',
    'InfoNCE: one positive and N − 1 negatives are scored, a softmax gives the positive\'s probability, and the loss is its negative log. Guessing among 4 gives ln(4) ≈ 1.386.',
    'A lower temperature focuses the loss on the hardest negatives.',
    'Minimising InfoNCE maximises a lower bound on mutual information, which tightens as N grows, explaining the value of many negatives.',
  ],
  goDeeper: [CPC],
})
