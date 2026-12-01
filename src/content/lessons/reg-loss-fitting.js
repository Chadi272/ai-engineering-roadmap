import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const ESL = { label: 'The Elements of Statistical Learning, chapter 3: linear regression (PDF in your folder)', local: '02_Machine_Learning/pdfs/The_Elements_of_Statistical_Learning.pdf' }

export default lesson({
  id: 'reg-loss-fitting',
  title: 'Loss functions and fitting',
  module: 'ml',
  topic: 'regression-classification',
  minutes: 7,
  pieces: [
    piece(
      'Measuring how wrong the model is',
      [
        P('To train a model, you need a single number that says how wrong it currently is. That number is the **loss**. Training means searching for the weights that make the loss as small as possible.'),
        P('For regression, the standard loss is the **mean squared error (MSE)**: the average of the squared residuals.'),
        CODE('MSE = mean( (actual − predicted)² )'),
      ],
      predict(
        'q1',
        'What does this print?',
        'y_true = [3, 5, 8]\ny_pred = [3, 5, 7]\nmse = sum((a - b) ** 2 for a, b in zip(y_true, y_pred)) / len(y_true)\nprint(round(mse, 3))',
        ['0.333', 'The squared errors are 0, 0 and 1, which add up to 1. The average over 3 examples is 1 ÷ 3, about 0.333.'],
        [
          ['1.0', '1 is the total of the squared errors. The mean divides it by the number of examples.'],
          ['0.0', 'The last prediction is wrong by 1, so the loss cannot be zero.'],
          ['0.667', 'Two of the three predictions are exact. Only one error of 1 is squared and averaged.'],
        ],
        { py: true },
      ),
      { goDeeper: [ESL] },
    ),
    piece(
      'Why squared?',
      [
        P('Squaring errors does two things. It makes every error **positive**, so over- and under-predictions cannot cancel. And it punishes **big** errors far more than small ones: an error of 10 costs 100, while ten errors of 1 cost only 10 in total. The alternative, the **mean absolute error (MAE)**, treats all errors in proportion.'),
      ],
      predict(
        'q2',
        'One prediction is badly wrong. What does this print for the MAE and the MSE?',
        'y_true = [10, 10, 10, 10]\ny_pred = [10, 10, 10, 20]\nn = len(y_true)\nmae = sum(abs(a - b) for a, b in zip(y_true, y_pred)) / n\nmse = sum((a - b) ** 2 for a, b in zip(y_true, y_pred)) / n\nprint(mae, mse)',
        ['2.5 25.0', 'The single error is 10. MAE is 10 ÷ 4 = 2.5, but MSE squares the error first: 100 ÷ 4 = 25. MSE reacts far more strongly to one large mistake.'],
        [
          ['2.5 2.5', 'The two losses differ. Squaring makes the single large error count much more.'],
          ['25.0 2.5', 'The values are swapped: MAE is the smaller one here.'],
          ['10.0 100.0', 'These are the error and its square, before dividing by the 4 examples.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Which loss to choose',
      [
        P('The choice changes the behaviour. MSE chases outliers, because they dominate the loss, so a few extreme points can drag the fitted line toward them. MAE is **robust**: outliers count only in proportion.'),
        TABLE(
          ['Loss', 'Reacts to outliers', 'Use when'],
          ['MSE', 'Strongly', 'Big errors are especially costly'],
          ['MAE', 'Mildly', 'The data has outliers you should not chase'],
        ),
      ],
      mc(
        'q3',
        'Your delivery-time data contains a few extreme delays caused by one-off storms. You want a model that is not dragged around by them. Which loss fits better?',
        ['Mean absolute error, because it is less sensitive to a few extreme errors', 'MAE counts each error in proportion, so the storm cases do not dominate the fit.'],
        [
          ['Mean squared error, because it ignores outliers', 'MSE does the opposite: it squares large errors, so outliers dominate.'],
          ['No loss at all', 'Training needs a loss. Without one, there is nothing to minimise.'],
          ['A loss that only counts the largest error', 'That would make the model focus entirely on the worst point.'],
        ],
      ),
    ),
    piece(
      'A bug in the loss',
      [
        P('Loss functions are short, which makes small mistakes easy to miss. Forgetting the square means positive and negative errors cancel out, so a bad model can show a loss near zero.'),
      ],
      fixbug(
        'q4',
        'This function should compute the mean squared error, but it can report a tiny loss for a poor model. Find the line, then pick the fix.',
        [
          [0, 'def mse(y_true, y_pred):'],
          [1, 'return sum((a - b) for a, b in zip(y_true, y_pred)) / len(y_true)'],
        ],
        2,
        'return sum((a - b) ** 2 for a, b in zip(y_true, y_pred)) / len(y_true)',
        [
          ['return sum(abs(a - b) for a, b in zip(y_true, y_pred)) / len(y_true)', 'This is the mean absolute error, not the mean squared error. It avoids cancellation, but it is a different loss.'],
          ['return sum((a - b) ** 2 for a, b in zip(y_true, y_pred))', 'This is the sum of squared errors. The mean also divides by the number of examples.'],
          ['return max((a - b) ** 2 for a, b in zip(y_true, y_pred))', 'This returns only the single worst squared error, not the average.'],
        ],
        {
          lineWhy: { 1: 'The function header is fine.' },
          correct: 'Without squaring, an error of +5 and an error of −5 cancel to zero. Squaring makes every error positive, so errors can never cancel.',
          verify: [{ py: 'def mse(y_true, y_pred):\n    return sum((a - b) ** 2 for a, b in zip(y_true, y_pred)) / len(y_true)\n\nprint(mse([1, 3], [3, 1]))', expect: '4.0' }],
        },
      ),
    ),
    piece(
      'Finding the best weights',
      [
        P('For linear regression, the weights that minimise the squared error can be computed directly with a formula (the **normal equation**), which is what scikit-learn\'s `LinearRegression` does. For bigger or more complex models, there is no formula, so the weights are improved step by step by **gradient descent**, which you met in the gradients lesson.'),
        P('Each step nudges every weight against its gradient: `w = w − lr × gradient`.'),
      ],
      predict(
        'q5',
        'One step of gradient descent for the model y = w·x + b. Starting at w = 0 and b = 0, with data x = [1, 2], y = [2, 4] and learning rate 0.1, what does this print?',
        'x = [1, 2]\ny = [2, 4]\nw, b, lr = 0.0, 0.0, 0.1\nn = len(x)\n\npred = [w * xi + b for xi in x]\ndw = (2 / n) * sum((p - yi) * xi for p, yi, xi in zip(pred, y, x))\ndb = (2 / n) * sum(p - yi for p, yi in zip(pred, y))\nw, b = w - lr * dw, b - lr * db\nprint(round(w, 2), round(b, 2))',
        ['1.0 0.6', 'The model predicts 0 everywhere, so the gradients are dw = −10 and db = −6. Stepping against them gives w = 0 + 0.1×10 = 1.0 and b = 0 + 0.1×6 = 0.6.'],
        [
          ['0.0 0.0', 'The gradients are not zero, because the model currently predicts 0 and the answers are 2 and 4.'],
          ['−1.0 −0.6', 'The signs are reversed. The gradients are negative, so stepping against them increases the weights.'],
          ['10.0 6.0', 'Those are the sizes of the gradients. The update multiplies them by the learning rate of 0.1.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Local minima and the shape of the loss',
      [
        P('For linear regression with squared error, the loss is a smooth bowl with **one** lowest point, so gradient descent always finds it, if the learning rate is sensible. For deep neural networks, the loss surface is far more complicated, but the same step-by-step idea works well in practice.'),
        NOTE('If the learning rate is too large, the steps overshoot, as you saw in the gradients lesson.'),
      ],
      mc(
        'q6',
        'Why is linear regression with squared error considered an "easy" optimisation problem?',
        ['Its loss is a smooth bowl with a single lowest point, so there are no traps to get stuck in.', 'Any downhill path leads to the same minimum, and there is even a direct formula for it.'],
        [
          ['It has no weights to learn.', 'It has weights. They are learned by minimising the loss.'],
          ['It never makes any error.', 'It makes errors. It simply finds the best possible line.'],
          ['It does not use data.', 'It is fitted entirely from data.'],
        ],
      ),
    ),
  ],
  summary: [
    'The loss is one number saying how wrong the model is, and training searches for the weights that make it small.',
    'MSE averages squared errors, so it punishes large errors heavily. MAE is more robust to outliers.',
    'Forgetting the square lets positive and negative errors cancel, hiding a bad model.',
    'Linear regression has a direct formula; other models are trained by gradient descent: `w = w − lr × gradient`.',
  ],
  goDeeper: [ESL, { label: 'scikit-learn: metrics for regression', url: 'https://scikit-learn.org/stable/modules/model_evaluation.html#regression-metrics' }],
})
