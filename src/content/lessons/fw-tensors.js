import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const PT_TENSORS = { label: 'PyTorch tutorial: tensors', url: 'https://docs.pytorch.org/tutorials/beginner/basics/tensorqs_tutorial.html' }
const D2L = { label: 'Dive into Deep Learning, preliminaries: data manipulation (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }

export default lesson({
  id: 'fw-tensors',
  title: 'Tensors and shapes',
  module: 'dl',
  topic: 'tf-pytorch',
  minutes: 6,
  pieces: [
    piece(
      'What a tensor is',
      [
        P('A **tensor** is a grid of numbers with any number of dimensions. It is the basic data type of both PyTorch and TensorFlow. A single number is a 0-D tensor, a list is 1-D, a table is 2-D, and so on. What makes tensors special is that they can live on a GPU and remember how they were computed (which backpropagation needs).'),
        TABLE(
          ['Dimensions', 'Name', 'Example'],
          ['0', 'Scalar', 'A loss value'],
          ['1', 'Vector', 'One example\'s features'],
          ['2', 'Matrix', 'A batch of examples, or a weight matrix'],
          ['3 or more', 'Higher-order tensor', 'A batch of images'],
        ),
        NOTE('Shape is the most important property. Most bugs in deep learning code are shape bugs.'),
      ],
      predict(
        'q1',
        'What does this print?',
        'import torch\nx = torch.zeros(2, 3)\nprint(x.shape)',
        ['torch.Size([2, 3])', 'The tensor has 2 rows and 3 columns, so its shape is (2, 3).'],
        [
          ['torch.Size([3, 2])', 'The first number is the first dimension (2 rows).'],
          ['6', 'That is the total number of elements, not the shape.'],
          ['torch.Size([2])', 'This tensor has two dimensions, so its shape has two numbers.'],
        ],
        { mono: true },
      ),
      { goDeeper: [PT_TENSORS, D2L] },
    ),
    piece(
      'The shape of a batch of images',
      [
        P('Models process many examples at once, so the **first dimension** is almost always the **batch size**. A batch of colour images in PyTorch has the shape `(batch, channels, height, width)`. TensorFlow and Keras usually put the channels last: `(batch, height, width, channels)`.'),
      ],
      mc(
        'q2',
        'In PyTorch, what is the standard shape of a batch of 32 RGB images, each 224 × 224 pixels?',
        ['(32, 3, 224, 224)', 'Batch first, then 3 colour channels, then height and width.'],
        [
          ['(224, 224, 3, 32)', 'The batch comes first in PyTorch, not last.'],
          ['(32, 224, 224, 3)', 'That is the channels-last layout used by TensorFlow. PyTorch normally expects channels first.'],
          ['(3, 32, 224, 224)', 'The batch dimension is first, ahead of the channels.'],
        ],
        { mono: true },
      ),
    ),
    piece(
      'Broadcasting',
      [
        P('When you combine tensors of different shapes, the library **stretches** the smaller one to fit, if the shapes are compatible. This is **broadcasting**. Shapes are compared from the last dimension backwards, and two dimensions are compatible if they are equal or one of them is 1.'),
        CODE('(3, 1) + (1, 4)  ->  (3, 4)\n(3, 4) + (4,)    ->  (3, 4)\n(3, 4) + (3,)    ->  error'),
      ],
      predict(
        'q3',
        'What does this print?',
        'import torch\na = torch.ones(3, 1)\nb = torch.ones(1, 4)\nprint((a + b).shape)',
        ['torch.Size([3, 4])', 'The size-1 dimensions stretch to match: the 1 in `a` becomes 4, and the 1 in `b` becomes 3.'],
        [
          ['torch.Size([3, 1])', 'The tensor `b` also stretches the result along the second dimension.'],
          ['torch.Size([4, 3])', 'The dimension order stays as it was: 3 rows and 4 columns.'],
          ['An error', 'The shapes are compatible, because each differing dimension is 1.'],
        ],
        { mono: true },
      ),
    ),
    piece(
      'Matrix multiplication',
      [
        P('The `@` operator multiplies matrices. Shapes must line up: the number of **columns** in the first must equal the number of **rows** in the second. The result takes the rows of the first and the columns of the second: `(2, 3) @ (3, 4)` gives `(2, 4)`. This is exactly what a layer does to a batch of inputs.'),
        P('Do not confuse `a @ b` (matrix multiplication) with `a * b` (multiply matching elements).'),
      ],
      snippet(
        'q4',
        'Write the expression for the matrix product of `a` and `b`.',
        {
          placeholder: 'a ... b',
          accept: ['a @ b', 'torch.matmul(a, b)', 'a.matmul(b)'],
          hint: 'Use the @ operator, or torch.matmul.',
          near: [[/^a\*b$/, '`a * b` multiplies matching elements. Use `a @ b` for the matrix product.']],
          correct: 'Yes. `@` (or torch.matmul) is the matrix product.',
          wrong: 'Not quite. Use the @ operator, or torch.matmul(a, b).',
        },
      ),
    ),
    piece(
      'Reshaping',
      [
        P('`view` and `reshape` change the shape without changing the data, as long as the number of elements stays the same. Using `-1` for one dimension tells PyTorch to work it out. You will use this constantly, for example to flatten images before a linear layer.'),
        CODE('x = torch.arange(12)       # shape (12,)\nx.view(3, 4)                # shape (3, 4)\nx.view(3, -1)               # shape (3, 4)\nx.view(2, 2, 3)             # shape (2, 2, 3)'),
      ],
      predict(
        'q5',
        'What does this print?',
        'import torch\nx = torch.arange(12)\nprint(x.view(3, -1).shape)',
        ['torch.Size([3, 4])', '12 elements split into 3 rows leaves 12 ÷ 3 = 4 columns. The −1 means "work this one out".'],
        [
          ['torch.Size([3, 12])', 'The total number of elements stays at 12, so 3 rows leaves 4 columns.'],
          ['torch.Size([12, 3])', 'The first dimension was set to 3.'],
          ['An error', 'The −1 is allowed, and 12 divides evenly by 3.'],
        ],
        { mono: true },
      ),
    ),
    piece(
      'The classic shape bug',
      [
        P('Shape errors are everywhere in deep learning. The habit that saves the most time is to print `.shape` at every step, and to ask what you expect it to be before running.'),
      ],
      fixbug(
        'q6',
        'This code is meant to multiply a (2, 3) matrix by another (2, 3) matrix as a matrix product, but it raises a shape error. Find the line, then pick the fix.',
        [
          [0, 'a = torch.randn(2, 3)'],
          [0, 'b = torch.randn(2, 3)'],
          [0, 'c = a @ b'],
        ],
        3,
        'c = a @ b.T',
        [
          ['c = a * b', 'That runs, but multiplies matching elements and gives a (2, 3) result. It is not a matrix product.'],
          ['c = a @ b.view(3, 2)', 'This reshapes by scrambling the elements instead of transposing, so the numbers end up in the wrong places.'],
          ['c = a.T @ b.T', '(3, 2) @ (3, 2) is not compatible either.'],
        ],
        {
          lineWhy: { 1: 'A (2, 3) matrix is fine as the left operand.', 2: 'This tensor is fine. The problem is how it is combined with the first one.' },
          correct: 'A matrix product needs the inner dimensions to match: (2, 3) @ (3, 2). Transposing `b` with `.T` swaps its dimensions to (3, 2), so the result has shape (2, 2).',
        },
      ),
    ),
  ],
  summary: [
    'A tensor is an n-dimensional grid of numbers that can live on a GPU and track gradients.',
    'The first dimension is usually the batch. PyTorch images are (batch, channels, height, width). TensorFlow usually puts channels last.',
    'Broadcasting stretches size-1 dimensions to match. `@` is matrix multiplication and `*` is element-wise.',
    'view and reshape change the shape without changing the data. Print shapes often to catch bugs early.',
  ],
  goDeeper: [PT_TENSORS, D2L],
})
