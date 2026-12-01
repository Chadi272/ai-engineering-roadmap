// DL boss level (Builder): choose a training recipe. Simplified teaching rules, not real benchmarks.
const fmt = (n) => Number(n.toFixed(1))
const CLAMP = (n) => Math.max(0, Math.min(100, n))

const OPTIONS = {
  lr: [
    { id: 'tiny', label: 'Learning rate 0.00001', desc: 'Very small steps: safe, but progress is very slow.' },
    { id: 'good', label: 'Learning rate 0.001', desc: 'A common, sensible starting point for Adam-style optimizers.' },
    { id: 'huge', label: 'Learning rate 0.1', desc: 'Very large steps: they can overshoot and make the loss explode.' },
  ],
  batch: [
    { id: '8', label: 'Batch size 8', desc: 'Noisy gradients, and the GPU is barely used.' },
    { id: '64', label: 'Batch size 64', desc: 'A solid middle ground.' },
    { id: '1024', label: 'Batch size 1024', desc: 'Fast epochs and smooth gradients, but it can generalise a little worse.' },
  ],
  optimizer: [
    { id: 'sgd', label: 'Plain SGD', desc: 'No memory of past gradients and no per-weight step sizes.' },
    { id: 'adam', label: 'Adam', desc: 'Momentum plus per-weight step sizes.' },
    { id: 'adamw', label: 'AdamW', desc: 'Adam with weight decay applied correctly.' },
  ],
  schedule: [
    { id: 'const', label: 'Constant learning rate', desc: 'The same step size for the whole run.' },
    { id: 'cosine', label: 'Warm-up, then cosine decay', desc: 'Start gently, take full steps, then shrink towards zero.' },
  ],
  epochs: [
    { id: '3', label: '3 epochs', desc: 'A very short run.' },
    { id: '30', label: '30 epochs', desc: 'Long enough for the loss to settle.' },
    { id: '300', label: '300 epochs', desc: 'A very long run, which burns compute.' },
  ],
}

const find = (list, id) => list.find((o) => o.id === id)

function evaluate(c) {
  let quality = 50
  let stability = 50
  let efficiency = 100
  const lines = []
  const add = (slot, text, dq, ds, de) => {
    quality += dq
    stability += ds
    efficiency += de
    lines.push({ slot, text, d: { quality: fmt(dq), stability: fmt(ds), efficiency: fmt(de) } })
  }

  const lr = {
    tiny: [-20, 25, -10, 'With very small steps, the weights barely move, so the model stays undertrained and compute is wasted.'],
    good: [25, 10, 0, 'A well-sized step lets the loss fall quickly and steadily.'],
    huge: [-30, -40, -10, 'Steps this large overshoot the valley. The loss bounces around or explodes.'],
  }[c.lr]
  add('Learning rate', lr[3], lr[0], lr[1], lr[2])

  const b = {
    8: [2, -10, -25, 'Tiny batches give noisy gradients and leave the GPU mostly idle, so every epoch is slow.'],
    64: [4, 5, 0, 'A batch of 64 balances gradient quality, memory and speed.'],
    1024: [-4, 8, 5, 'Huge batches make each epoch quick and the gradients smooth, but they can generalise a little worse.'],
  }[c.batch]
  add('Batch size', b[3], b[0], b[1], b[2])

  const o = {
    sgd: [0, -5, 'Plain SGD with one global step size is sensitive and slow to settle.'],
    adam: [8, 5, 'Adam adapts the step size per weight and uses momentum, so it tolerates imperfect settings.'],
    adamw: [10, 5, 'AdamW does what Adam does, with weight decay done correctly, which helps generalisation.'],
  }[c.optimizer]
  add('Optimizer', o[2], o[0], o[1], 0)

  add(
    'Schedule',
    c.schedule === 'cosine' ? 'Warm-up avoids unstable early steps, and decay lets the model settle into a good minimum.' : 'A constant step size keeps bouncing around the minimum instead of settling.',
    c.schedule === 'cosine' ? 6 : 0,
    c.schedule === 'cosine' ? 10 : 0,
    0,
  )

  const catchUp = c.lr === 'tiny' && c.epochs === '300'
  const e = {
    3: [-25, 20, 'Three epochs are too few for the model to learn, though it is cheap.'],
    30: [10, 0, 'Thirty epochs let the loss settle at a reasonable cost.'],
    300: [catchUp ? 37 : 12, -50, catchUp ? 'With tiny steps, a very long run does eventually catch up, but at an enormous cost in compute.' : 'Ten times more epochs add almost nothing to quality, but cost ten times more compute.'],
  }[c.epochs]
  add('Epochs', e[2], e[0], 0, e[1])

  return {
    scores: { quality: Math.round(CLAMP(quality)), stability: Math.round(CLAMP(stability)), efficiency: Math.round(CLAMP(efficiency)) },
    lines,
  }
}

export default {
  id: 'training-recipe',
  title: 'Build: choose a training recipe',
  module: 'dl',
  minutes: 8,
  brief:
    'You are about to train an image classifier, and every training run costs money on a rented GPU. Pick the learning rate, batch size, optimizer, schedule and number of epochs so the model ends up good, training stays stable, and no compute is wasted.',
  note: 'Scores come from simplified rules written for learning, not from real benchmarks. They follow the lessons on gradient descent, optimizers, regularization and the training loop.',
  baseNote: 'Every score starts from a base (quality 50, stability 50, efficiency 100), and each choice adds or removes points.',
  metrics: [
    { id: 'quality', label: 'Final model quality', goal: 85, short: 'Quality' },
    { id: 'stability', label: 'Training stability', goal: 70, short: 'Stability' },
    { id: 'efficiency', label: 'Compute efficiency', goal: 60, short: 'Efficiency' },
  ],
  defaults: { lr: 'huge', batch: '8', optimizer: 'sgd', schedule: 'const', epochs: '3' },
  slots: [
    { id: 'lr', label: 'Learning rate', options: OPTIONS.lr },
    { id: 'batch', label: 'Batch size', options: OPTIONS.batch },
    { id: 'optimizer', label: 'Optimizer', options: OPTIONS.optimizer },
    { id: 'schedule', label: 'Learning rate schedule', options: OPTIONS.schedule },
    { id: 'epochs', label: 'Epochs', options: OPTIONS.epochs },
  ],
  evaluate,
  slotText(id, c) {
    return find(OPTIONS[id], c[id]).label
  },
  hints: {
    quality: 'Quality is below the goal. Is the step size sensible, and has the model trained long enough to settle?',
    stability: 'Training is too jumpy. Which choices tame large or noisy steps, and what helps the loss settle smoothly?',
    efficiency: 'Compute is being wasted. Which settings make each epoch slow, and which add epochs that give almost nothing?',
  },
  reflections: [
    {
      when: (c) => c.lr === 'good',
      prompt: 'With a learning rate that is far too large, what do you typically see in the loss?',
      options: [
        { id: 'a', text: 'It bounces up and down or explodes, because each step overshoots the minimum.' },
        { id: 'b', text: 'It falls very smoothly but slowly.' },
        { id: 'c', text: 'It stays exactly at zero.' },
        { id: 'd', text: 'It falls to zero within one step.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Steps that are too large jump over the valley and land higher up on the other side. The loss swings, and may grow until it becomes `nan`.',
        wrong: {
          b: 'That describes a learning rate that is too small.',
          c: 'A loss of zero is not reached by overshooting. It would mean perfect predictions.',
          d: 'No learning rate makes the loss vanish in a single step on a real problem.',
        },
      },
    },
    {
      when: (c) => c.schedule === 'cosine',
      prompt: 'Why do many recipes warm up the learning rate and then decay it?',
      options: [
        { id: 'a', text: 'Early gradients are noisy, so gentle first steps avoid damage, and a shrinking step size at the end lets the weights settle into a good minimum.' },
        { id: 'b', text: 'It makes the dataset larger.' },
        { id: 'c', text: 'It switches the loss function during training.' },
        { id: 'd', text: 'It saves memory on the GPU.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Warm-up protects the early steps, and decay turns big exploratory steps into fine adjustments by the end.',
        wrong: {
          b: 'A schedule changes the step size, not the data.',
          c: 'The loss function stays the same.',
          d: 'It affects the step size, not memory use.',
        },
      },
    },
    {
      when: () => true,
      prompt: 'Why not simply train for 300 epochs to be safe?',
      options: [
        { id: 'a', text: 'Once the validation loss stops improving, more epochs cost compute and can lead to overfitting, so it is better to stop early.' },
        { id: 'b', text: 'Training for more epochs is impossible on a GPU.' },
        { id: 'c', text: 'More epochs always make the model worse from the very first one.' },
        { id: 'd', text: 'The number of epochs does not change the cost.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Cost grows linearly with the number of epochs. After the validation loss levels off, the extra epochs add compute and risk overfitting. Early stopping saves both.',
        wrong: {
          b: 'GPUs can train for as long as you pay for them.',
          c: 'Early epochs help a lot. The benefit shrinks later.',
          d: 'Each epoch costs compute, so more epochs cost more.',
        },
      },
    },
  ],
  points: { pass: 40, reflection: 20 },
  goDeeper: [
    { label: 'PyTorch: optimizers and learning rate schedulers', url: 'https://docs.pytorch.org/docs/stable/optim.html' },
    { label: 'Dive into Deep Learning: optimization algorithms (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' },
  ],
}
