import { CODE, NOTE, P, TABLE, blank, lesson, mc, piece, predict } from '../kit.js'

const D2L = { label: 'Dive into Deep Learning, optimization algorithms (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }
const ADAM = { label: 'Adam: A Method for Stochastic Optimization (original paper)', url: 'https://arxiv.org/abs/1412.6980' }
const PYTORCH_OPT = { label: 'PyTorch documentation: torch.optim', url: 'https://docs.pytorch.org/docs/stable/optim.html' }

export default lesson({
  id: 'nn-optimizers',
  title: 'Optimizers: SGD, momentum and Adam',
  module: 'dl',
  topic: 'neural-networks',
  minutes: 6,
  pieces: [
    piece(
      'What an optimizer is',
      [
        P('Backpropagation gives you the gradients. The **optimizer** decides how to **use** them to update the weights. Plain gradient descent is the simplest optimizer: `w -= lr * grad`. Better optimizers keep a little memory of past gradients to take smarter steps.'),
        TABLE(
          ['Optimizer', 'Extra idea'],
          ['SGD', 'None: step against the gradient'],
          ['SGD with momentum', 'Remember the direction you have been heading'],
          ['RMSprop', 'Scale each weight\'s step by how large its gradients have been'],
          ['Adam', 'Both of the above, combined'],
        ),
      ],
      mc(
        'q1',
        'What is the job of the optimizer in training?',
        ['To turn the gradients into weight updates', 'Backpropagation computes gradients. The optimizer applies them, using whatever rule it implements.'],
        [
          ['To compute the gradients', 'That is backpropagation. The optimizer takes the gradients as input.'],
          ['To choose the loss function', 'You choose the loss. The optimizer only updates the weights.'],
          ['To load the training data', 'Data loading is a separate step.'],
        ],
      ),
      { goDeeper: [D2L, PYTORCH_OPT] },
    ),
    piece(
      'Momentum: keep rolling',
      [
        P('Plain SGD can zig-zag in narrow valleys: it keeps stepping side to side while making slow progress along the valley. **Momentum** keeps a running **velocity** that adds up recent gradients, so steps in a consistent direction grow, and back-and-forth wobble cancels out. It is like a ball rolling downhill.'),
        CODE('v = beta * v + grad       # beta is about 0.9\nw = w - lr * v'),
      ],
      predict(
        'q2',
        'The gradient is 1 on three steps in a row. With beta = 0.9, starting from v = 0, what does this print for the velocity after three steps?',
        'beta, v = 0.9, 0\nfor grad in [1, 1, 1]:\n    v = beta * v + grad\nprint(round(v, 2))',
        ['2.71', 'The velocity goes 1, then 1.9, then 2.71. A steady gradient makes the effective step grow, which speeds up travel along a consistent slope.'],
        [
          ['3', 'That would be the plain sum. Momentum shrinks older gradients by beta each step.'],
          ['1', 'That is the gradient. The velocity accumulates over steps.'],
          ['0.9', 'That is beta. The velocity adds each new gradient to the decayed old velocity.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'A different step size per weight',
      [
        P('Some weights get large gradients all the time, and others get tiny ones. A single learning rate is a poor fit for both. **RMSprop** keeps a running average of the **squared** gradients for each weight, and **divides** the step by its square root. Weights with big gradients take smaller steps, and weights with tiny gradients take larger ones.'),
      ],
      mc(
        'q3',
        'Why is giving each weight its own effective step size useful?',
        ['Weights with consistently large gradients are slowed down, and those with tiny gradients are sped up, so all of them make useful progress', 'A single global learning rate cannot suit parameters whose gradients differ by orders of magnitude.'],
        [
          ['It lets you remove the learning rate completely', 'You still need a base learning rate.'],
          ['It makes the loss function convex', 'The loss function is determined by the model and the data, not the optimizer.'],
          ['It guarantees finding the global minimum', 'No optimizer can guarantee that for neural networks.'],
        ],
      ),
    ),
    piece(
      'Adam: momentum plus scaling',
      [
        P('**Adam** keeps two running averages per weight: the average gradient (`m`, like momentum) and the average squared gradient (`v`, like RMSprop). It also corrects both for being biased towards zero at the start of training. The update uses `m` divided by the square root of `v`.'),
        CODE('m = beta1 * m + (1 - beta1) * grad\nv = beta2 * v + (1 - beta2) * grad**2\nw = w - lr * m_hat / (sqrt(v_hat) + eps)'),
        NOTE('Typical defaults: beta1 = 0.9, beta2 = 0.999, lr = 0.001. Adam works well with little tuning, which made it the most popular optimizer.'),
      ],
      blank(
        'q4',
        'Fill in the blank: the running average of the gradient in Adam.',
        'm = beta1 * m + (1 - beta1) * ___',
        ['grad'],
        'Yes. `m` is a moving average of the gradient: mostly the old value, plus a small share of the new gradient.',
        'The new information added to the average is the current gradient, named grad.',
        { verify: [{ py: 'beta1, m, grad = 0.9, 0.0, 1.0\nm = beta1 * m + (1 - beta1) * grad\nprint(round(m, 2))', expect: '0.1' }] },
      ),
    ),
    piece(
      'Choosing in practice',
      [
        P('A practical rule of thumb: **Adam or AdamW** is the safe default for most models, and it is what transformers and language models are typically trained with. **AdamW** fixes how Adam applies weight decay (you will see this in the regularization lesson). **SGD with momentum** is still used in some image models, where, with careful tuning, it can generalise slightly better.'),
        TABLE(
          ['Situation', 'Reasonable first choice'],
          ['New problem, want it to just work', 'Adam, learning rate 0.001'],
          ['Training a transformer', 'AdamW, with a schedule and warm-up'],
          ['Image model, time to tune', 'SGD with momentum'],
        ),
      ],
      mc(
        'q5',
        'You are fine-tuning a transformer and want a reliable default optimizer. What do you pick?',
        ['AdamW', 'It adapts the step size per weight and handles weight decay correctly, so it is the standard for transformers.'],
        [
          ['Plain SGD with no momentum', 'It is usually slow and sensitive to tuning for transformers.'],
          ['No optimizer, just the loss', 'The weights are only updated by an optimizer.'],
          ['A random search over weights', 'It would be hopelessly slow compared with gradient-based updates.'],
        ],
      ),
    ),
    piece(
      'Learning rate schedules',
      [
        P('Even with Adam, the learning rate should usually **change during training**. A common pattern: start very small and **warm up** for the first few hundred steps (so early, noisy gradients do not wreck the weights), then **decay** gradually towards zero (**cosine** and linear decay are popular), so that training settles into a good spot.'),
        TABLE(
          ['Phase', 'Learning rate', 'Purpose'],
          ['Warm-up', 'Rises from near 0', 'Avoids unstable early steps'],
          ['Main', 'Highest value', 'Makes fast progress'],
          ['Decay', 'Falls towards 0', 'Fine-tunes into a good minimum'],
        ),
      ],
      mc(
        'q6',
        'Why do many training recipes start with a learning rate warm-up?',
        ['Early in training, gradients are noisy and the model is far from good, so large steps can destabilise it', 'A gentle start lets the optimizer\'s statistics settle before taking big steps.'],
        [
          ['To make the first epoch finish faster', 'Warm-up uses small steps, which does not speed up the first epoch.'],
          ['Because the loss cannot be computed at the start', 'The loss is computable from the first step.'],
          ['To increase the number of parameters', 'A schedule does not change the model size.'],
        ],
      ),
    ),
  ],
  summary: [
    'The optimizer turns gradients into weight updates. Backpropagation only computes the gradients.',
    'Momentum accumulates a running velocity, which speeds up steady directions and smooths out wobble.',
    'Adam keeps a running average of the gradient and of its square, giving each weight its own step size.',
    'AdamW is the standard for transformers. Learning rates normally warm up, then decay.',
  ],
  goDeeper: [D2L, ADAM, PYTORCH_OPT],
})
