// DL boss level (Detective): the loss that will not move.
export default {
  id: 'flat-loss',
  title: 'Case: the loss that won\'t move',
  module: 'dl',
  minutes: 8,
  brief:
    'A teammate trained a small network to classify 10 kinds of clothing. After ten epochs, the training loss has hardly changed, and accuracy is stuck at about 10%, which is no better than guessing. Nothing crashes and no errors appear. Find out what is wrong, and how to fix it.',
  evidence: [
    {
      id: 'log',
      title: 'Training log',
      sub: 'Ten epochs',
      kind: 'table',
      columns: ['Epoch', 'Train loss', 'Accuracy'],
      rows: [
        { id: 'log-1', cells: ['1', '2.3031', '9.8%'] },
        { id: 'log-5', cells: ['5', '2.3028', '10.1%'], key: true },
        { id: 'log-10', cells: ['10', '2.3026', '10.0%'], key: true },
      ],
    },
    {
      id: 'config',
      title: 'Training setup',
      sub: 'Configuration',
      kind: 'rows',
      rows: [
        { id: 'c-opt', k: 'Optimizer', v: 'Adam' },
        { id: 'c-lr', k: 'Learning rate', v: '0.00000001 (1e-8)', key: true },
        { id: 'c-batch', k: 'Batch size', v: '64' },
        { id: 'c-loss', k: 'Loss', v: 'Cross-entropy (raw scores from the model)' },
        { id: 'c-norm', k: 'Input scaling', v: 'Pixels scaled to 0-1 and normalised' },
      ],
    },
    {
      id: 'grads',
      title: 'Gradient and weight check',
      sub: 'After epoch 10',
      kind: 'rows',
      rows: [
        { id: 'g-norm', k: 'Gradient norm of the last layer', v: '0.74 (healthy, not zero, not huge)' },
        { id: 'g-nan', k: 'Any nan or infinite values', v: 'None' },
        { id: 'g-change', k: 'Relative change of the weights per epoch', v: 'about 0.0000001', key: true },
        { id: 'g-dead', k: 'Share of ReLU units that always output 0', v: '4%' },
      ],
    },
    {
      id: 'data',
      title: 'Data sanity checks',
      sub: 'Labels and batches',
      kind: 'rows',
      rows: [
        { id: 'd-labels', k: 'Class balance in the training set', v: '10 classes, 10% each' },
        { id: 'd-match', k: 'Labels checked against images (20 samples)', v: 'All correct' },
        { id: 'd-overfit', k: 'Overfitting test: 32 images, 200 steps', v: 'Loss only fell from 2.3031 to 2.3029', key: true },
      ],
    },
    {
      id: 'ln10',
      title: 'A number worth knowing',
      sub: 'Loss of a model that guesses',
      kind: 'bars',
      rows: [
        { id: 'b-uniform', k: 'Cross-entropy for 10 equally likely classes (ln 10 = 2.3026), shown relative to 2.5', v: 0.92, key: true },
        { id: 'b-good', k: 'Typical loss of a decent model on this task, relative to 2.5', v: 0.2 },
      ],
    },
  ],
  keyClues: [
    { id: 'log-10', why: 'The loss of 2.3026 is exactly ln(10): the loss of a model that gives each of the 10 classes the same probability. It has learned nothing.' },
    { id: 'c-lr', why: 'A learning rate of 1e-8 is about a hundred thousand times smaller than the usual 1e-3 for Adam. Steps this small barely move the weights.' },
    { id: 'g-change', why: 'The weights change by only about one ten-millionth per epoch. Gradients exist (norm 0.74), but the update is far too tiny.' },
    { id: 'd-overfit', why: 'A healthy model should be able to memorise 32 images in 200 steps. It cannot, which points at the training setup and not at the data.' },
  ],
  hints: [
    'The loss equals ln(10) = 2.3026. What does a model that has learned nothing predict for 10 classes?',
    'Gradients are healthy, and the labels check out. So the gradient is computed but is not changing the weights enough. What controls the size of each step?',
    'Compare the learning rate with the usual starting value for Adam, and look at how much the weights move per epoch.',
  ],
  verdict: {
    cause: {
      prompt: 'Why is the loss stuck at 2.30?',
      options: [
        { id: 'a', text: 'The learning rate is about 100,000 times too small, so the weights hardly change and the model stays at its random, guessing start.' },
        { id: 'b', text: 'The gradients explode, so training diverges.' },
        { id: 'c', text: 'The labels are wrong or shuffled, so there is no pattern to learn.' },
        { id: 'd', text: 'The network is overfitting the training data.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Adam normally uses about 1e-3. With 1e-8, each update is minuscule: the weights move by about one part in ten million per epoch, so the model remains the near-random guesser it started as.',
        wrong: {
          b: 'The gradient norm is a healthy 0.74 and there are no nan or infinite values. Exploding gradients would show up in those numbers.',
          c: 'The labels were checked against the images, and the classes are balanced. A wrong-label problem would still show some movement in the loss.',
          d: 'Overfitting means a low training loss and a poor validation loss. Here, the training loss itself is at the level of guessing.',
        },
      },
    },
    fix: {
      prompt: 'What is the right fix?',
      options: [
        { id: 'a', text: 'Raise the learning rate to about 0.001, then confirm the change by overfitting a small batch of 32 images.' },
        { id: 'b', text: 'Train for 100 times more epochs with the same learning rate.' },
        { id: 'c', text: 'Clip the gradients to a small maximum.' },
        { id: 'd', text: 'Add dropout and weight decay.' },
      ],
      answer: 'a',
      explain: {
        correct: 'With a sensible learning rate, the loss should fall quickly. The 32-image test is a quick check: a healthy setup memorises a tiny set in a few hundred steps.',
        wrong: {
          b: 'With steps this small, even 100 times more epochs would move the weights very little, and would waste compute.',
          c: 'Clipping limits large gradients. The gradients here are normal, and the problem is that the steps are too small.',
          d: 'Dropout and weight decay fight overfitting. The model is not even fitting the training data yet.',
        },
      },
    },
  },
  lesson:
    'A loss stuck at ln(number of classes) means the model is guessing. Check the learning rate first, then the update (is `optimizer.step()` called?), then the data. A tiny-batch overfitting test is the fastest way to tell a broken setup from a hard problem.',
  points: { cause: 30, fix: 30 },
  goDeeper: [
    { label: 'PyTorch tutorial: optimizing model parameters', url: 'https://docs.pytorch.org/tutorials/beginner/basics/optimization_tutorial.html' },
    { label: 'Your lessons: gradient descent and learning rates, the training loop', local: '03_Deep_Learning' },
  ],
}
