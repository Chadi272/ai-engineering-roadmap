import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const PT_BUILD = { label: 'PyTorch tutorial: build the neural network', url: 'https://docs.pytorch.org/tutorials/beginner/basics/buildmodel_tutorial.html' }
const D2L = { label: 'Dive into Deep Learning, builders\' guide: layers and modules (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }

export default lesson({
  id: 'fw-pytorch-model',
  title: 'A model in PyTorch',
  module: 'dl',
  topic: 'tf-pytorch',
  minutes: 7,
  pieces: [
    piece(
      'Everything is an nn.Module',
      [
        P('In PyTorch, a model is a Python class that inherits from `nn.Module`. You do two things: create the layers in `__init__`, and describe how data flows through them in `forward`. PyTorch takes care of the backward pass and of tracking the parameters.'),
        CODE('import torch.nn as nn\n\nclass Net(nn.Module):\n    def __init__(self):\n        super().__init__()\n        self.fc1 = nn.Linear(784, 128)\n        self.fc2 = nn.Linear(128, 10)\n\n    def forward(self, x):\n        x = torch.relu(self.fc1(x))\n        return self.fc2(x)'),
        NOTE('You call the model like a function, `model(x)`, not `model.forward(x)`. Calling it directly runs some extra machinery that matters for hooks and modes.'),
      ],
      mc(
        'q1',
        'In a PyTorch `nn.Module`, where do you define how data flows through the layers?',
        ['In the `forward` method', 'The layers are created in `__init__`, and `forward` describes how an input becomes an output.'],
        [
          ['In `__init__`', 'That is where the layers are created, not where they are used.'],
          ['In a method called `backward`', 'You do not write backward. Autograd derives it from forward.'],
          ['In the optimizer', 'The optimizer updates parameters. It does not define the data flow.'],
        ],
      ),
      { goDeeper: [PT_BUILD, D2L] },
    ),
    piece(
      'nn.Linear and its parameters',
      [
        P('`nn.Linear(in_features, out_features)` is one layer of neurons: a weight matrix of shape `(out, in)` plus a bias of size `out`. Its number of parameters is `in × out + out`, exactly as you counted by hand earlier.'),
      ],
      snippet(
        'q2',
        'Write the layer that takes 10 input features and produces 5 outputs.',
        {
          placeholder: 'nn. ...',
          accept: ['nn.Linear(10, 5)', 'nn.Linear(in_features=10, out_features=5)'],
          hint: 'The first argument is the number of inputs, the second is the number of outputs.',
          near: [[/^nn\.Linear\(5,10\)$/, 'The arguments are reversed. The first is the number of inputs, the second is the number of outputs.']],
          correct: 'Yes. It holds 10 × 5 weights and 5 biases, so 55 parameters.',
          wrong: 'Not quite. Use nn.Linear(inputs, outputs).',
        },
      ),
    ),
    piece(
      'nn.Sequential: a shortcut',
      [
        P('When data simply flows through layers in order, `nn.Sequential` lets you skip writing a class.'),
        CODE('model = nn.Sequential(\n    nn.Linear(784, 128),\n    nn.ReLU(),\n    nn.Linear(128, 10),\n)'),
        P('Use a custom class when you need branches, skip connections, or several inputs. Use `Sequential` for simple stacks.'),
      ],
      predict(
        'q3',
        'How many parameters does this model have in total?',
        'model = nn.Sequential(\n    nn.Linear(4, 3),\n    nn.ReLU(),\n    nn.Linear(3, 2),\n)',
        ['23', 'The first layer has 4 × 3 + 3 = 15 parameters. ReLU has none. The second has 3 × 2 + 2 = 8. Together, 23.'],
        [
          ['18', 'That counts only the weights (12 + 6). Each layer also has a bias per output.'],
          ['9', 'That adds up the layer sizes. Parameters are counted per connection, plus biases.'],
          ['15', 'That is only the first layer.'],
        ],
        { mono: true },
      ),
    ),
    piece(
      'The loss and raw scores',
      [
        P('For classification, PyTorch\'s `nn.CrossEntropyLoss` expects **raw scores (logits)** and the **class numbers** as targets. It applies softmax internally, so the final layer of your model should have **no softmax**. Applying softmax yourself first is a very common mistake: it still trains, but gives worse, slower results.'),
        TABLE(
          ['Task', 'Final layer output', 'Loss'],
          ['Multi-class', 'Raw scores, one per class', 'nn.CrossEntropyLoss'],
          ['Yes/no', 'One raw score', 'nn.BCEWithLogitsLoss'],
          ['Regression', 'One number', 'nn.MSELoss'],
        ),
      ],
      fixbug(
        'q4',
        'This classifier trains badly. Find the line, then pick the fix.',
        [
          [0, 'def forward(self, x):'],
          [1, 'x = torch.relu(self.fc1(x))'],
          [1, 'return torch.softmax(self.fc2(x), dim=1)'],
          [0, 'loss_fn = nn.CrossEntropyLoss()'],
        ],
        3,
        'return self.fc2(x)',
        [
          ['return torch.relu(self.fc2(x))', 'ReLU would zero out negative scores, which are valid logits.'],
          ['return torch.sigmoid(self.fc2(x))', 'Sigmoid would squash each score into 0 to 1 independently, which is not what CrossEntropyLoss expects.'],
          ['loss_fn = nn.MSELoss()', 'MSE is for regression, not for choosing between classes.'],
        ],
        {
          lineWhy: { 1: 'This only declares the method.', 2: 'A ReLU between layers is fine.', 4: 'CrossEntropyLoss is the right loss for multi-class classification.' },
          correct: 'CrossEntropyLoss applies log-softmax itself. Passing it probabilities means softmax is applied twice, which squashes the signal and slows learning. Return the raw scores.',
        },
      ),
    ),
    piece(
      'Counting and inspecting',
      [
        P('To see what a model contains, use `print(model)` for its structure and `model.parameters()` for the tensors that will be trained. A handy way to count parameters:'),
        CODE('n = sum(p.numel() for p in model.parameters())'),
        P('`numel()` returns the number of elements in a tensor. This is how you confirm a model has the size you expect, before spending hours training it.'),
      ],
      mc(
        'q5',
        'What does `p.numel()` return for a weight tensor of shape (128, 784)?',
        ['100352, the total number of elements', '128 × 784 = 100,352.'],
        [
          ['2, the number of dimensions', 'That is `p.dim()`. `numel()` is the total element count.'],
          ['(128, 784), the shape', 'That is `p.shape`. `numel()` returns a single number.'],
          ['912, the sum of the two sizes', 'It multiplies the dimensions, it does not add them.'],
        ],
      ),
    ),
    piece(
      'Moving to the GPU',
      [
        P('GPUs do deep learning much faster. To use one, move both the **model** and the **data** to the same **device**.'),
        CODE('device = "cuda" if torch.cuda.is_available() else "cpu"\nmodel = model.to(device)\nx = x.to(device)'),
        P('If the model is on the GPU and the data is on the CPU (or the other way round), PyTorch raises an error saying the tensors are on different devices.'),
      ],
      mc(
        'q6',
        'PyTorch raises "Expected all tensors to be on the same device". What is the most likely cause?',
        ['The model was moved to the GPU but the input batch is still on the CPU, or the other way round', 'Everything that interacts must be on the same device.'],
        [
          ['The model has too many layers', 'Depth does not cause a device mismatch.'],
          ['The learning rate is too high', 'This error is about where tensors are stored.'],
          ['The loss function is wrong', 'A wrong loss gives a different kind of error.'],
        ],
      ),
    ),
  ],
  summary: [
    'A PyTorch model is an nn.Module. Create layers in __init__, describe the flow in forward, and call the model like a function.',
    'nn.Linear(in, out) holds in × out weights and out biases. nn.Sequential is a shortcut for simple stacks.',
    'CrossEntropyLoss wants raw scores, so do not apply softmax in the model.',
    'Count parameters with sum(p.numel()). Model and data must be on the same device.',
  ],
  goDeeper: [PT_BUILD, D2L],
})
