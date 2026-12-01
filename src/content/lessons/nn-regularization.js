import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const D2L = { label: 'Dive into Deep Learning, weight decay and dropout (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }
const DROPOUT = { label: 'Dropout (original paper)', url: 'https://jmlr.org/papers/v15/srivastava14a.html' }

export default lesson({
  id: 'nn-regularization',
  title: 'Regularization: dropout and weight decay',
  module: 'dl',
  topic: 'neural-networks',
  minutes: 6,
  pieces: [
    piece(
      'Overfitting in neural networks',
      [
        P('Neural networks have so many parameters that they can **memorise** the training data. The telltale sign is on the loss curves: the **training loss keeps falling**, but the **validation loss** (on data not used for training) stops falling and starts **rising**. The model is learning the training set\'s quirks rather than the real pattern.'),
        P('**Regularization** is the family of techniques that fight this. You saw the idea in the machine learning module with ridge and lasso. Deep learning has its own versions.'),
      ],
      mc(
        'q1',
        'Training loss keeps falling, but validation loss has been rising for several epochs. What does this indicate?',
        ['Overfitting: the model is memorising the training data and generalising worse', 'A growing gap between training and validation loss is the signature of overfitting.'],
        [
          ['Underfitting: the model needs to be larger', 'Underfitting shows high loss on both training and validation.'],
          ['The validation set is too clean', 'A rising validation loss points to the model, not the data being clean.'],
          ['The learning rate is exactly right', 'The curves show a generalisation problem, not an ideal learning rate.'],
        ],
      ),
      { goDeeper: [D2L] },
    ),
    piece(
      'Weight decay (L2)',
      [
        P('**Weight decay** discourages large weights by adding a penalty for them to the loss: the sum of the squared weights, times a small number `lambda`. Large weights make a network very sensitive and capable of fitting noise, so keeping them small leads to smoother, simpler functions.'),
        CODE('loss = data_loss + lam * sum(w**2 for w in weights)'),
      ],
      predict(
        'q2',
        'The weights are [1, 2, -2] and lambda is 0.1. What does this print for the penalty term?',
        'weights = [1, 2, -2]\nlam = 0.1\nprint(round(lam * sum(w * w for w in weights), 2))',
        ['0.9', 'The squares are 1, 4 and 4, which add up to 9. Multiplying by 0.1 gives 0.9.'],
        [
          ['0.1', 'That is lambda alone. The penalty also sums the squared weights.'],
          ['0.3', 'That is 0.1 × 3, which only counts the weights. The penalty squares each weight and adds the squares.'],
          ['9', 'That is the sum of the squares. It is then scaled by lambda.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Dropout',
      [
        P('**Dropout** randomly switches off a fraction of neurons (for example half of them) at every training step. The network cannot rely on any one neuron, because it might disappear, so it has to spread knowledge across many neurons. It is like training many smaller networks and averaging them.'),
        P('To keep the overall signal the same size, the surviving values are scaled up by `1 / (1 - p)`, where `p` is the dropout rate. This is called **inverted dropout**, and it means nothing needs to change at prediction time.'),
      ],
      predict(
        'q3',
        'With a dropout rate of p = 0.5, a neuron survives with the value 4. What does this print for the value passed on?',
        'p = 0.5\nvalue = 4\nprint(value / (1 - p))',
        ['8.0', 'Survivors are scaled by 1 ÷ (1 − 0.5) = 2, which makes up for the neurons that were switched off.'],
        [
          ['4.0', 'Without scaling, the layer\'s total output would shrink because half of the values were zeroed.'],
          ['2.0', 'The survivors are scaled up, not down.'],
          ['0.0', 'This neuron survived. Only the dropped ones become 0.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Dropout only during training',
      [
        P('Dropout is a **training-time** trick. At evaluation and prediction time, you want the full, deterministic network, so dropout is switched off. In PyTorch, this is the same train or eval mode switch you met with batch normalization.'),
        TABLE(
          ['Mode', 'Dropout', 'Batch norm'],
          ['Training', 'Randomly zeroes values', 'Uses batch statistics'],
          ['Evaluation', 'Does nothing', 'Uses running averages'],
        ),
      ],
      mc(
        'q4',
        'Your model gives slightly different predictions every time you run the same input after training. What is a likely cause?',
        ['The model is still in training mode, so dropout is still randomly switching neurons off', 'Dropout is random, so in training mode the same input can give different outputs.'],
        [
          ['The weights are changing in the background', 'Weights only change during an update step.'],
          ['The input data is being shuffled', 'Shuffling affects the order of examples, not a single prediction.'],
          ['The loss function is random', 'Prediction does not involve the loss function.'],
        ],
      ),
    ),
    piece(
      'Early stopping',
      [
        P('A very simple and effective regulariser: **stop training when the validation loss stops improving**. Keep a copy of the weights from the best epoch, and use those. You do not change the model at all. You simply stop before it memorises.'),
      ],
      predict(
        'q5',
        'The validation loss after each epoch is below. Which epoch (counting from 0) had the best validation loss, and so is the one to keep?',
        'val = [0.9, 0.7, 0.6, 0.62, 0.65]\nprint(val.index(min(val)))',
        ['2', 'The lowest validation loss (0.6) occurred at epoch 2. Afterwards the loss rises, which is overfitting.'],
        [
          ['4', 'The last epoch has a worse validation loss than epoch 2.'],
          ['0', 'The first epoch has the highest validation loss, not the lowest.'],
          ['0.6', 'That is the loss value. The question asks for the epoch number.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'More ways, and a bug to avoid',
      [
        P('Other effective ways to fight overfitting: **more data**, **data augmentation** (cheap variations of existing examples, covered in the vision lessons), a **smaller model**, and **weight decay** in a good optimizer. With Adam, use **AdamW**: it applies weight decay directly to the weights, instead of mixing it into the gradient, which is how plain Adam with an L2 penalty behaves less cleanly.'),
        NOTE('Regularization is a dial, not a switch. Too much and the model underfits. Watch the validation loss, and adjust.'),
      ],
      fixbug(
        'q6',
        'This PyTorch-style evaluation code produces noisy results because dropout is still active. Find the line, then pick the fix.',
        [
          [0, 'model = load_trained_model()'],
          [0, 'model.train()'],
          [0, 'preds = model(x_val)'],
          [0, 'print(accuracy(preds, y_val))'],
        ],
        2,
        'model.eval()',
        [
          ['model.zero_grad()', 'That resets gradients, which has nothing to do with dropout being active.'],
          ['model.dropout = 0', 'Replacing a layer with a number would break the model rather than switch dropout off.'],
          ['model.train()', 'That is what the code already does. It keeps dropout switched on.'],
        ],
        {
          lineWhy: { 1: 'Loading the trained model is fine. Dropout is controlled by the mode set afterwards.', 3: 'Calling the model is right, once it is in the correct mode.', 4: 'Measuring accuracy is right.' },
          correct: '`model.train()` keeps dropout (and batch norm\'s batch statistics) active. `model.eval()` switches to the deterministic behaviour you want when measuring or predicting.',
        },
      ),
    ),
  ],
  summary: [
    'Overfitting shows as falling training loss with rising validation loss. Regularization fights it.',
    'Weight decay adds a penalty on large weights. AdamW is the optimizer to use it with.',
    'Dropout randomly zeroes neurons during training and scales the survivors, so the network cannot depend on any single neuron.',
    'Switch to evaluation mode for prediction. Early stopping, more data, augmentation and smaller models also help.',
  ],
  goDeeper: [D2L, DROPOUT],
})
