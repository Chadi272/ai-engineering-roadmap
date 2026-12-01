import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const D2L = { label: 'Dive into Deep Learning, optimization and gradient descent (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }
const MICROGRAD = { label: 'micrograd: training loop (repo in your folder)', local: '03_Deep_Learning/repos/nn-zero-to-hero/lectures/micrograd' }

export default lesson({
  id: 'nn-gradient-descent',
  title: 'Gradient descent and learning rates',
  module: 'dl',
  topic: 'neural-networks',
  minutes: 6,
  pieces: [
    piece(
      'Walking downhill',
      [
        P('Imagine the loss as a landscape, where each position is a choice of weights and the height is the loss. The gradient points **uphill**, so to reduce the loss you take a step in the **opposite direction**. Repeat many times and you walk down into a valley. This is **gradient descent**.'),
        CODE('w = w - learning_rate * gradient'),
        P('The **learning rate** is the size of each step. It is the most important setting in training.'),
      ],
      predict(
        'q1',
        'A weight is 5, its gradient is 2, and the learning rate is 0.1. What does this print after one update?',
        'w = 5\ngrad = 2\nlr = 0.1\nw = w - lr * grad\nprint(w)',
        ['4.8', 'The step is 0.1 × 2 = 0.2, taken against the gradient, so the weight goes from 5 to 4.8.'],
        [
          ['5.2', 'That adds the step. Gradient descent subtracts it, moving against the gradient.'],
          ['3', 'That subtracts the gradient without scaling by the learning rate.'],
          ['5', 'The weight changes unless the gradient is zero.'],
        ],
        { py: true },
      ),
      { goDeeper: [D2L, MICROGRAD] },
    ),
    piece(
      'The update in code',
      [
        P('In code, the update is one line, applied to every parameter in the network.'),
      ],
      snippet(
        'q2',
        'Write the line that updates the weight `w` using the gradient `grad` and the learning rate `lr`.',
        {
          placeholder: 'w = ...',
          accept: ['w = w - lr * grad', 'w = w - grad * lr', 'w -= lr * grad', 'w -= grad * lr'],
          hint: 'Subtract the learning rate times the gradient from the weight.',
          near: [[/^w=w\+lr\*grad$/, 'That moves the weight uphill, which increases the loss. Subtract instead.'], [/^w=w-grad$/, 'That ignores the learning rate, so the step size would be uncontrolled.']],
          correct: 'Yes. Move against the gradient, scaled by the learning rate.',
          wrong: 'Not quite. The new weight is the old weight minus learning rate times gradient.',
          verify: [{ py: 'w, grad, lr = 5, 2, 0.1\nw -= lr * grad\nprint(w)', expect: '4.8' }],
        },
      ),
    ),
    piece(
      'Several steps',
      [
        P('Each step recomputes the gradient at the new position. Near the bottom of the valley the gradient gets smaller, so the steps shrink on their own. Here we minimise the simple loss `(w − 3)²`, whose gradient is `2(w − 3)`. The best answer is `w = 3`.'),
      ],
      predict(
        'q3',
        'Starting from w = 0 with a learning rate of 0.1, what does this print after three steps?',
        'w = 0\nfor _ in range(3):\n    grad = 2 * (w - 3)\n    w = w - 0.1 * grad\nprint(round(w, 3))',
        ['1.464', 'The steps move w to 0.6, then 1.08, then 1.464. It heads towards 3, and each step is smaller than the last because the gradient shrinks.'],
        [
          ['3.0', 'It does not reach the minimum in three steps. It moves a fraction of the way each time.'],
          ['0.6', 'That is the value after one step only.'],
          ['0', 'The weight changes because the gradient at w = 0 is −6.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Too big, too small',
      [
        P('The learning rate needs a balance.'),
        TABLE(
          ['Learning rate', 'What happens', 'What you see'],
          ['Too small', 'Tiny steps, very slow progress', 'The loss falls very slowly'],
          ['About right', 'Steady progress, then it settles', 'The loss falls smoothly'],
          ['Too large', 'Steps overshoot the valley', 'The loss bounces around or explodes to huge numbers'],
        ),
      ],
      predict(
        'q4',
        'For the loss w², whose gradient is 2w, a learning rate of 1.1 is too large. What does this print after three steps starting at w = 1?',
        'w = 1\nfor _ in range(3):\n    w = w - 1.1 * 2 * w\nprint(round(w, 3))',
        ['-1.728', 'Each step multiplies w by −1.2, so it jumps to the other side and gets larger: −1.2, 1.44, −1.728. The loss is growing, which is divergence.'],
        [
          ['0', 'With a good learning rate it would shrink towards 0. Here every step overshoots by more than it corrects.'],
          ['0.1', 'The weight grows in size rather than shrinking.'],
          ['1', 'The weight changes on every step because the gradient is not zero.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Reading the symptoms',
      [
        P('In practice, you tune the learning rate by watching the loss curve while training.'),
      ],
      mc(
        'q5',
        'During training, the loss swings up and down wildly and then becomes `nan` (not a number). What is the most likely cause, and the first fix to try?',
        ['The learning rate is too large, so lower it (for example, divide it by 10)', 'Overshooting makes the loss grow until it overflows. A smaller step keeps training stable.'],
        [
          ['The learning rate is too small, so raise it', 'A too-small rate makes progress slow, not unstable.'],
          ['There are too few layers, so add more', 'Depth does not explain exploding values.'],
          ['The dataset is too clean', 'Clean data does not cause a loss to blow up.'],
        ],
      ),
    ),
    piece(
      'Batches: full, mini and single',
      [
        P('Computing the gradient from the whole dataset on every step is accurate but slow. **Stochastic gradient descent (SGD)** estimates it from a **small random batch** instead, for example 32 or 128 examples. The estimate is noisy, but updates are far cheaper, and the noise even helps escape bad spots. One pass over the whole dataset is called an **epoch**.'),
        TABLE(
          ['Style', 'Examples per update', 'Trade-off'],
          ['Full batch', 'All of them', 'Accurate gradient, slow and memory-hungry'],
          ['Mini-batch', 'A small group (e.g. 32)', 'The standard choice: fast and reasonably accurate'],
          ['Single example', '1', 'Very noisy'],
        ),
      ],
      predict(
        'q6',
        'A dataset has 1,000 examples and you train with a batch size of 100 for 5 epochs. How many weight updates happen in total?',
        'n, batch, epochs = 1000, 100, 5\nprint((n // batch) * epochs)',
        ['50', 'There are 10 batches per epoch, and each batch causes one update. 10 × 5 epochs = 50 updates.'],
        [
          ['5', 'That is the number of epochs. Each epoch contains many updates.'],
          ['500', 'That would be one update per 10 examples. With 100 per batch, an epoch has 10 updates.'],
          ['5000', 'That would be one update per example for 5 epochs. Mini-batches update once per batch.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Spot the sign error',
      [
        P('One of the most common mistakes in hand-written training code is moving in the wrong direction.'),
      ],
      fixbug(
        'q7',
        'This loop is meant to minimise the loss, but the loss keeps going up. Find the line, then pick the fix.',
        [
          [0, 'w = 0.0'],
          [0, 'for step in range(100):'],
          [1, 'grad = 2 * (w - 3)'],
          [1, 'w = w + 0.1 * grad'],
        ],
        4,
        'w = w - 0.1 * grad',
        [
          ['grad = -2 * (w - 3)', 'That flips the gradient\'s sign, so it is no longer the true gradient of the loss, and the loss would not be minimised in a correct way.'],
          ['w = w * 0.1 * grad', 'That multiplies instead of stepping against the gradient.'],
          ['for step in range(1000):', 'More steps would not help. Each step moves uphill, so more steps only make it worse.'],
        ],
        {
          lineWhy: { 1: 'Starting at zero is fine.', 2: 'The loop itself is fine.', 3: 'The gradient of (w − 3)² is 2(w − 3). This line is correct.' },
          correct: 'Adding the gradient moves the weight uphill, which increases the loss. Subtracting it moves downhill. The sign in the update is what makes it gradient descent.',
          verify: [{ py: 'w = 0.0\nfor step in range(100):\n    grad = 2 * (w - 3)\n    w = w - 0.1 * grad\nprint(round(w, 3))', expect: '3.0' }],
        },
      ),
    ),
  ],
  summary: [
    'Gradient descent updates each weight with w = w − learning_rate × gradient, moving downhill on the loss.',
    'A learning rate that is too small is slow, and one that is too large overshoots or diverges (the loss explodes).',
    'Mini-batch SGD estimates the gradient from a small batch. An epoch is one pass over all the data.',
    'Check the sign: adding the gradient climbs the loss instead of reducing it.',
  ],
  goDeeper: [D2L, MICROGRAD],
})
