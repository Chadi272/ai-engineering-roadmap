import { CODE, NOTE, P, TABLE, arrange, fixbug, lesson, mc, piece, predict } from '../kit.js'

const PT_LOOP = { label: 'PyTorch tutorial: optimizing model parameters', url: 'https://docs.pytorch.org/tutorials/beginner/basics/optimization_tutorial.html' }
const PT_SAVE = { label: 'PyTorch tutorial: save and load the model', url: 'https://docs.pytorch.org/tutorials/beginner/basics/saveloadrun_tutorial.html' }
const MAKEMORE = { label: 'makemore: training loops from scratch (repo in your folder)', local: '03_Deep_Learning/repos/nn-zero-to-hero/lectures/makemore' }

export default lesson({
  id: 'fw-training-loop',
  title: 'The training loop',
  module: 'dl',
  topic: 'tf-pytorch',
  minutes: 7,
  pieces: [
    piece(
      'The five lines at the heart of training',
      [
        P('Almost every PyTorch model is trained by repeating the same five steps for each batch. Learn them by heart, because you will see them in every project.'),
        CODE('for x, y in loader:\n    optimizer.zero_grad()      # 1. reset gradients\n    pred = model(x)            # 2. forward pass\n    loss = loss_fn(pred, y)    # 3. compute the loss\n    loss.backward()            # 4. backpropagate\n    optimizer.step()           # 5. update the weights'),
        NOTE('Steps 2 to 4 are what you learned in the neural networks topic. Step 1 clears old gradients, and step 5 applies the new ones.'),
      ],
      arrange(
        'q1',
        'Put the lines of a training step in the correct order.',
        [
          [0, 'optimizer.zero_grad()'],
          [0, 'pred = model(x)'],
          [0, 'loss = loss_fn(pred, y)'],
          [0, 'loss.backward()'],
          [0, 'optimizer.step()'],
        ],
        {
          alt: [[2, 1, 3, 4, 5], [2, 3, 1, 4, 5]],
          solution: 'zero_grad, forward, loss, backward, step',
          correct: 'Yes. Gradients are reset (this can also come just before the backward call), then forward, loss, backward, and finally the update.',
          wrong: 'The loss needs predictions, backward needs the loss, and step needs the gradients that backward produced.',
        },
      ),
      { goDeeper: [PT_LOOP, MAKEMORE] },
    ),
    piece(
      'Datasets and DataLoaders',
      [
        P('You rarely feed data by hand. A **Dataset** says how to get one example, and a **DataLoader** wraps it to give you **shuffled mini-batches**. Shuffling matters in training, so each epoch sees the batches in a different order.'),
        CODE('from torch.utils.data import DataLoader\nloader = DataLoader(dataset, batch_size=64, shuffle=True)'),
      ],
      predict(
        'q2',
        'A dataset has 1,000 examples. How many batches does a DataLoader with `batch_size=64` produce per epoch (the last batch may be smaller)?',
        'import math\nprint(math.ceil(1000 / 64))',
        ['16', '1,000 ÷ 64 is 15.6, so there are 15 full batches and one smaller last batch: 16 in total.'],
        [
          ['15', 'That rounds down and drops the final partial batch. A DataLoader keeps it unless told not to.'],
          ['64', 'That is the batch size, not the number of batches.'],
          ['1000', 'That is the number of examples.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Epochs and tracking progress',
      [
        P('An outer loop over **epochs** repeats the inner loop. After each epoch, you normally measure the loss and accuracy on a **validation set** to see whether the model is generalising, and to decide when to stop.'),
        CODE('for epoch in range(10):\n    model.train()\n    for x, y in train_loader:\n        ...  # the five steps\n    model.eval()\n    with torch.no_grad():\n        val_loss = evaluate(model, val_loader)'),
        P('Notice `model.train()` and `model.eval()`, which switch dropout and batch norm between their training and evaluation behaviour.'),
      ],
      mc(
        'q3',
        'Why is the validation pass wrapped in `torch.no_grad()` with the model in `eval()` mode?',
        ['No gradients are needed, so skipping them saves memory and time, and eval mode switches off dropout and uses saved batch-norm statistics', 'Both help to get fast, consistent, deterministic predictions.'],
        [
          ['So that the weights are updated during validation', 'You never update weights on validation data. It is for measuring only.'],
          ['So that the validation set is shuffled', 'Shuffling is a DataLoader setting, unrelated to these calls.'],
          ['Because validation data has no labels', 'Validation data has labels. That is how you measure accuracy.'],
        ],
      ),
    ),
    piece(
      'The forgotten zero_grad',
      [
        P('Because gradients accumulate, a loop that never resets them mixes the gradients of every earlier batch into the current one. The training becomes erratic, often with a loss that behaves strangely.'),
      ],
      fixbug(
        'q4',
        'Training behaves erratically, as if old batches still influence each step. Find the faulty line, then pick the fix.',
        [
          [0, 'optimizer.zero_grad()'],
          [0, 'for x, y in loader:'],
          [1, 'pred = model(x)'],
          [1, 'loss = loss_fn(pred, y)'],
          [1, 'loss.backward()'],
          [1, 'optimizer.step()'],
        ],
        1,
        'Move `optimizer.zero_grad()` to be the first line inside the loop',
        [
          ['Move `optimizer.zero_grad()` to after the loop', 'It would then run once, after all training is finished, which does nothing for the batches in between.'],
          ['Call `optimizer.zero_grad()` twice before the loop', 'Calling it more times before the loop does not help. It must run for every batch.'],
          ['Delete `optimizer.zero_grad()`', 'Without any reset, gradients pile up even more.'],
        ],
        {
          lineDefault: 'That line is fine on its own. Think about when gradients get reset.',
          lineWhy: {},
          correct: 'Placed before the loop, `zero_grad()` runs once, so `.grad` keeps growing across batches. It has to run once per step, before `loss.backward()`.',
        },
      ),
    ),
    piece(
      'Saving and loading',
      [
        P('Training takes a long time, so save the result. The recommended way is to save the **state dict**, which holds the learned weights, and not the whole Python object. To use the model later, build the same architecture and load the weights into it.'),
        CODE('torch.save(model.state_dict(), "model.pt")\n\nmodel = Net()\nmodel.load_state_dict(torch.load("model.pt"))\nmodel.eval()'),
        NOTE('Always call `model.eval()` after loading, before making predictions.'),
      ],
      mc(
        'q5',
        'What is the recommended thing to save in PyTorch to be able to reuse a trained model?',
        ['The model\'s state dict (its learned parameters), which you load into a freshly built model of the same architecture', 'It is small, portable and does not depend on your exact code layout.'],
        [
          ['The loss value of the last batch', 'A loss number does not contain the learned weights.'],
          ['The training DataLoader', 'The data is not the model.'],
          ['Only the number of layers', 'That would not recover the learned parameters.'],
        ],
      ),
    ),
    piece(
      'A checklist when training does not work',
      [
        P('When a model will not learn, check in this order. Most problems are one of the first few.'),
        TABLE(
          ['Symptom', 'Check first'],
          ['Loss does not move at all', 'Is `optimizer.step()` called? Are the right parameters passed to the optimizer? Is the learning rate far too small?'],
          ['Loss explodes or is nan', 'Learning rate too high, or bad input values'],
          ['Training loss falls, validation does not', 'Overfitting: add regularisation or more data'],
          ['Erratic behaviour', 'Missing zero_grad, or wrong train/eval mode'],
          ['Cannot even fit 10 examples', 'A bug in the data, labels or model'],
        ),
      ],
      mc(
        'q6',
        'A new model cannot even drive its loss near zero when trained on only 10 examples. What does this tell you?',
        ['There is probably a bug in the data, the labels or the model code, because a working model can memorise 10 examples easily', 'Overfitting a tiny set is a standard sanity check. Failing it means something basic is broken.'],
        [
          ['The model needs far more data', 'More data cannot be the issue when the goal is to memorise 10 examples.'],
          ['The model is perfectly healthy', 'A healthy model should be able to memorise a tiny dataset.'],
          ['The learning rate is too perfect', 'There is no such thing.'],
        ],
      ),
    ),
  ],
  summary: [
    'A training step: zero_grad, forward, loss, backward, step. Repeat per batch, for several epochs.',
    'A DataLoader gives shuffled mini-batches. Evaluate on a validation set after each epoch, in eval mode and with no_grad.',
    'Save the state dict, and load it into a model of the same architecture, then call eval().',
    'A good sanity check: a new model should be able to memorise 10 examples. If not, look for a bug.',
  ],
  goDeeper: [PT_LOOP, PT_SAVE, MAKEMORE],
})
