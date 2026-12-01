import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const PT_AUTOGRAD = { label: 'PyTorch tutorial: automatic differentiation with autograd', url: 'https://docs.pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html' }
const MICROGRAD = { label: 'micrograd: an autograd engine in about 100 lines (repo in your folder)', local: '03_Deep_Learning/repos/nn-zero-to-hero/lectures/micrograd' }

export default lesson({
  id: 'fw-autograd',
  title: 'Automatic differentiation',
  module: 'dl',
  topic: 'tf-pytorch',
  minutes: 6,
  pieces: [
    piece(
      'Gradients without doing the maths',
      [
        P('In the backpropagation lesson, you worked out gradients by hand. Frameworks do this for you. As you do calculations on tensors, PyTorch quietly records each operation in a **computation graph**. When you call `.backward()` on the final result, it walks that graph backwards, applying the chain rule, and stores each gradient in `.grad`. This is **autograd**, short for automatic differentiation.'),
        NOTE('You never write a backward pass yourself. You only have to write the forward pass, and the framework derives the rest.'),
      ],
      mc(
        'q1',
        'What does PyTorch\'s autograd do?',
        ['It records operations on tensors and uses the chain rule to compute gradients automatically', 'That is why you only need to write the forward pass.'],
        [
          ['It chooses the best learning rate', 'The learning rate is a setting you choose.'],
          ['It downloads datasets', 'That is a different part of the ecosystem.'],
          ['It makes the network deeper', 'Autograd does not change the model.'],
        ],
      ),
      { goDeeper: [PT_AUTOGRAD, MICROGRAD] },
    ),
    piece(
      'Your first gradient',
      [
        P('To ask for a gradient with respect to a tensor, create it with `requires_grad=True`. After `.backward()`, the gradient appears in `.grad`.'),
        CODE('x = torch.tensor(3.0, requires_grad=True)\ny = x**2 + 2*x\ny.backward()\nprint(x.grad)'),
        P('Here `y = x² + 2x`, so `dy/dx = 2x + 2`, which at x = 3 is 8.'),
      ],
      predict(
        'q2',
        'What does this print?',
        'import torch\nx = torch.tensor(3.0, requires_grad=True)\ny = x ** 2 + 2 * x\ny.backward()\nprint(x.grad)',
        ['tensor(8.)', 'The derivative of x² + 2x is 2x + 2, which is 8 at x = 3.'],
        [
          ['tensor(15.)', 'That is the value of y (9 + 6). The gradient is the derivative, 2x + 2.'],
          ['tensor(6.)', 'That is 2x on its own. The derivative of 2x also contributes 2.'],
          ['None', 'The gradient is stored because x was created with requires_grad=True and backward was called.'],
        ],
        { mono: true },
      ),
    ),
    piece(
      'Gradients accumulate',
      [
        P('Each call to `.backward()` **adds** to the existing `.grad`, rather than replacing it. That is useful for some tricks, but it means that in a training loop, you must **reset the gradients to zero** before computing new ones. Forgetting this is one of the most common training bugs.'),
      ],
      predict(
        'q3',
        'What does this print after two backward passes?',
        'import torch\nx = torch.tensor(3.0, requires_grad=True)\nfor _ in range(2):\n    y = x ** 2 + 2 * x\n    y.backward()\nprint(x.grad)',
        ['tensor(16.)', 'Each pass adds a gradient of 8 to the stored value, so after two passes it is 16.'],
        [
          ['tensor(8.)', 'That would be one pass, or a gradient that was reset in between. By default, gradients are added to the existing value.'],
          ['tensor(64.)', 'Gradients are added, not multiplied.'],
          ['tensor(0.)', 'A backward pass never makes the gradient zero by itself.'],
        ],
        { mono: true },
      ),
    ),
    piece(
      'Resetting gradients',
      [
        P('Reset a tensor\'s gradient with `.grad.zero_()`, or, much more commonly, reset all the parameters of a model at once through the optimizer or model: `optimizer.zero_grad()` or `model.zero_grad()`.'),
        TABLE(
          ['Call', 'What it does'],
          ['loss.backward()', 'Computes gradients and adds them to .grad'],
          ['optimizer.step()', 'Updates the weights using .grad'],
          ['optimizer.zero_grad()', 'Resets all .grad values to zero'],
        ),
      ],
      snippet(
        'q4',
        'Write the call that resets the gradients held by an optimizer called `optimizer`.',
        {
          placeholder: 'optimizer. ...',
          accept: ['optimizer.zero_grad()'],
          hint: 'The method name says what it does: zero the gradients.',
          near: [[/^optimizer\.step\(\)$/, '`step()` updates the weights. To reset gradients, call `zero_grad()`.']],
          correct: 'Yes. Call it once per training step, so each step starts from fresh gradients.',
          wrong: 'Not quite. The method is `zero_grad()`.',
        },
      ),
    ),
    piece(
      'Switching tracking off',
      [
        P('Recording the graph uses memory and time. When you only want predictions (evaluation or deployment), switch it off with `torch.no_grad()`. This makes inference faster and uses less memory.'),
        CODE('with torch.no_grad():\n    predictions = model(x_val)'),
        P('`.detach()` does a similar job for a single tensor: it gives you the same values, cut off from the graph, which you need before converting to NumPy.'),
      ],
      mc(
        'q5',
        'You are measuring accuracy on a validation set and do not need gradients. What should you do?',
        ['Run the forward pass inside `torch.no_grad()`, which skips graph recording and saves memory', 'No gradients are needed for evaluation, so there is no reason to track operations.'],
        [
          ['Call `.backward()` after every batch', 'Backward is for training. It would waste time here.'],
          ['Set the learning rate to zero', 'The learning rate affects updates, not memory use during a forward pass.'],
          ['Delete the model', 'You need the model to make predictions.'],
        ],
      ),
    ),
    piece(
      'Which tensors get gradients?',
      [
        P('Only tensors created with `requires_grad=True` (and anything calculated from them) get gradients. The **weights of a layer** are created with it switched on automatically. Your **input data** is not, because you are not trying to change your data. If you freeze part of a model (as in transfer learning), you set `requires_grad=False` on those weights.'),
      ],
      mc(
        'q6',
        'In transfer learning, you want to keep the pretrained layers fixed and only train a new final layer. How do you stop gradients from flowing to the pretrained weights?',
        ['Set `requires_grad = False` on the pretrained parameters', 'Frozen parameters get no gradients, so the optimizer leaves them unchanged.'],
        [
          ['Call `loss.backward()` twice', 'That would double the gradients, not freeze anything.'],
          ['Set the batch size to 1', 'Batch size does not freeze parameters.'],
          ['Use `torch.no_grad()` around the whole training loop', 'That would stop gradients for every parameter, including the new layer you want to train.'],
        ],
      ),
    ),
  ],
  summary: [
    'Autograd records operations on tensors and computes gradients by walking the graph backwards with the chain rule.',
    'Create tensors with requires_grad=True to get gradients, which appear in .grad after .backward().',
    'Gradients accumulate, so reset them with optimizer.zero_grad() every step.',
    'Use torch.no_grad() for evaluation and inference. Set requires_grad=False to freeze parameters.',
  ],
  goDeeper: [PT_AUTOGRAD, MICROGRAD],
})
