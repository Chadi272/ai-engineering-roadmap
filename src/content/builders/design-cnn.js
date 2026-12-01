// DL boss level (Builder): design an image classifier under a budget. Simplified teaching rules, not real benchmarks.
const fmt = (n) => Number(n.toFixed(1))
const CLAMP = (n) => Math.max(0, Math.min(100, n))

const OPTIONS = {
  depth: [
    { id: 'shallow', label: '2 convolution blocks', desc: 'Small and fast, but it only learns simple patterns.' },
    { id: 'medium', label: '4 convolution blocks', desc: 'Enough depth to build edges into shapes and parts.' },
    { id: 'deep', label: '8 convolution blocks', desc: 'Very expressive, but heavy and harder to train.' },
  ],
  skip: [
    { id: 'no', label: 'No skip connections', desc: 'A plain stack of layers.' },
    { id: 'yes', label: 'Residual skip connections', desc: 'Each block adds its input back to its output.' },
  ],
  width: [
    { id: 'narrow', label: '16 filters in the first block', desc: 'Few channels: light, but limited.' },
    { id: 'medium', label: '32 filters in the first block', desc: 'A balanced number of channels.' },
    { id: 'wide', label: '64 filters in the first block', desc: 'Many channels: accurate, but costly in memory and time.' },
  ],
  head: [
    { id: 'fc', label: 'Flatten, then a large fully connected layer', desc: 'Every pixel of every feature map connects to the classes.' },
    { id: 'gap', label: 'Global average pooling, then a small linear layer', desc: 'Averages each feature map into one number first.' },
  ],
  aug: [
    { id: 'none', label: 'No augmentation', desc: 'The model sees each training image exactly as it is.' },
    { id: 'basic', label: 'Random flips and crops', desc: 'Cheap, label-safe variations.' },
    { id: 'strong', label: 'Flips, crops, colour jitter and cutout', desc: 'Strong variety, which suits a model with enough capacity.' },
  ],
}

const find = (list, id) => list.find((o) => o.id === id)

function evaluate(c) {
  let acc = 40
  let compact = 100
  let speed = 100
  const lines = []
  const add = (slot, text, da, dc, ds) => {
    acc += da
    compact += dc
    speed += ds
    lines.push({ slot, text, d: { accuracy: fmt(da), compact: fmt(dc), speed: fmt(ds) } })
  }
  const deep = c.depth === 'deep'

  const d = {
    shallow: [12, -8, -8, 'Two blocks learn only simple patterns, so accuracy is limited, but the model is tiny and quick.'],
    medium: [25, -20, -22, 'Four blocks are enough to turn edges into shapes and parts, at a moderate cost.'],
    deep: [30, -45, -50, 'Eight blocks add a little more accuracy, at a very large cost in size and time.'],
  }[c.depth]
  add('Depth', d[3], d[0], d[1], d[2])

  if (c.skip === 'yes') {
    add('Skip connections', deep ? 'Skip connections make a deep stack trainable, so the extra depth can actually be used.' : 'Skip connections help gradients flow, giving a small gain for almost no cost.', deep ? 4 : 2, -3, -3)
  } else {
    add('Skip connections', deep ? 'Without skip connections, a stack this deep is hard to optimise, and accuracy suffers.' : 'At this depth, a plain stack trains fine.', deep ? -12 : 0, 0, 0)
  }

  const w = {
    narrow: [0, -4, -4, 'Few filters keep the model light, but limit what it can learn.'],
    medium: [6, -12, -12, 'A balanced number of filters adds useful capacity at a fair price.'],
    wide: [9, -35, -35, 'Many filters help accuracy a little, but weights and compute grow fast, so the budget is blown.'],
  }[c.width]
  add('Width', w[3], w[0], w[1], w[2])

  const h = {
    fc: [0, -25, -5, 'A huge fully connected layer after flatten holds most of the model\'s parameters.'],
    gap: [2, -2, 0, 'Global average pooling needs almost no extra weights, and often generalises slightly better.'],
  }[c.head]
  add('Head', h[3], h[0], h[1], h[2])

  const a = {
    none: [0, 'Without augmentation, the model sees each image unchanged, so it can start memorising.'],
    basic: [9, 'Flips and crops add realistic variety at no cost to size or speed.'],
    strong: [c.depth === 'shallow' ? 4 : 10, c.depth === 'shallow' ? 'Strong augmentation is too hard for a tiny model, which cannot fit it well, so the gain is smaller.' : 'Strong augmentation gives the best protection against overfitting, and a model with enough capacity can use it.'],
  }[c.aug]
  add('Augmentation', a[1], a[0], 0, 0)

  return {
    scores: { accuracy: Math.round(CLAMP(acc)), compact: Math.round(CLAMP(compact)), speed: Math.round(CLAMP(speed)) },
    lines,
  }
}

export default {
  id: 'design-cnn',
  title: 'Build: design an image classifier',
  module: 'dl',
  minutes: 9,
  brief:
    'A mobile app must recognise 20 kinds of plants from a photo. The model has to fit on a mid-range phone, answer quickly, and still be accurate on new photos. Design the network: its depth, width, head and training augmentation.',
  note: 'Scores come from simplified rules written for learning, not from real benchmarks. They follow the lessons on convolutions, architectures, regularization and augmentation.',
  baseNote: 'Every score starts from a base (accuracy 40, compactness 100, speed 100), and each choice adds or removes points.',
  metrics: [
    { id: 'accuracy', label: 'Accuracy on new photos', goal: 83, short: 'Accuracy' },
    { id: 'compact', label: 'Compactness (fits the phone)', goal: 60, short: 'Size' },
    { id: 'speed', label: 'Speed (answers quickly)', goal: 60, short: 'Speed' },
  ],
  defaults: { depth: 'deep', skip: 'no', width: 'wide', head: 'fc', aug: 'none' },
  slots: [
    { id: 'depth', label: 'Depth', options: OPTIONS.depth },
    { id: 'skip', label: 'Skip connections', options: OPTIONS.skip },
    { id: 'width', label: 'Width', options: OPTIONS.width },
    { id: 'head', label: 'Classifier head', options: OPTIONS.head },
    { id: 'aug', label: 'Augmentation', options: OPTIONS.aug },
  ],
  evaluate,
  slotText(id, c) {
    return find(OPTIONS[id], c[id]).label
  },
  hints: {
    accuracy: 'Accuracy is below the goal. Is there enough depth to learn shapes? Are you protecting against overfitting, and is a deep stack trainable?',
    compact: 'The model is too big for the phone. Which choices hold the most parameters, and which cost a lot for a small gain?',
    speed: 'The model is too slow. Which choices multiply the work done for every photo?',
  },
  reflections: [
    {
      when: (c) => c.skip === 'yes',
      prompt: 'What does a residual skip connection do for the layers it spans?',
      options: [
        { id: 'a', text: 'It adds the block\'s input back to its output, so the block only learns a change, and gradients have a direct path backwards.' },
        { id: 'b', text: 'It makes the images larger.' },
        { id: 'c', text: 'It removes the need for training data.' },
        { id: 'd', text: 'It reduces the number of classes.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Output = F(x) + x. If a block has nothing to add, it can learn F(x) = 0. And during backpropagation, the gradient flows straight through the addition, which makes deep stacks trainable.',
        wrong: {
          b: 'Skip connections do not change image size. They add a block\'s input to its output.',
          c: 'The network is still trained on data.',
          d: 'The number of classes is set by your task and the last layer.',
        },
      },
    },
    {
      when: (c) => c.aug !== 'none',
      prompt: 'Why does augmentation help accuracy on new photos without changing the model\'s size?',
      options: [
        { id: 'a', text: 'It shows the model realistic variations of each photo, so it learns what stays the same instead of memorising exact images.' },
        { id: 'b', text: 'It adds more filters during training.' },
        { id: 'c', text: 'It makes the validation photos easier.' },
        { id: 'd', text: 'It removes the need for a loss function.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Augmentation regularises. The same plant photographed at a different angle, size or light is still the same plant, and the model learns to ignore those changes.',
        wrong: {
          b: 'Augmentation changes the data, not the model.',
          c: 'Validation photos should not be augmented.',
          d: 'The loss function is still needed to train.',
        },
      },
    },
    {
      when: () => true,
      prompt: 'Why does global average pooling shrink the model compared with flattening into a large fully connected layer?',
      options: [
        { id: 'a', text: 'It turns each feature map into a single number, so the final layer needs far fewer weights.' },
        { id: 'b', text: 'It deletes the convolution layers.' },
        { id: 'c', text: 'It compresses the training data.' },
        { id: 'd', text: 'It uses a smaller batch size.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Flattening a 512-channel 7 × 7 map gives 25,088 inputs to the next layer. Averaging gives just 512, so the weights shrink by about fifty times, and the parameter count of the whole model falls.',
        wrong: {
          b: 'The convolution layers stay. Only the step before the classifier changes.',
          c: 'Pooling happens inside the model and does not touch the data on disk.',
          d: 'Batch size is a training setting and is unrelated to the head.',
        },
      },
    },
  ],
  points: { pass: 40, reflection: 20 },
  goDeeper: [
    { label: 'torchvision: models and their accuracy, size and speed', url: 'https://docs.pytorch.org/vision/stable/models.html' },
    { label: 'Dive into Deep Learning: modern convolutional networks (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' },
  ],
}
