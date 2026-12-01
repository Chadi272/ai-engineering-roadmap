import { CODE, NOTE, P, TABLE, blank, lesson, mc, piece, predict } from '../kit.js'

const ESL = { label: 'The Elements of Statistical Learning, chapter 4: linear methods for classification (PDF in your folder)', local: '02_Machine_Learning/pdfs/The_Elements_of_Statistical_Learning.pdf' }
const SK = { label: 'scikit-learn: logistic regression', url: 'https://scikit-learn.org/stable/modules/linear_model.html#logistic-regression' }

export default lesson({
  id: 'cls-logistic',
  title: 'Logistic regression',
  module: 'ml',
  topic: 'regression-classification',
  minutes: 7,
  pieces: [
    piece(
      'A probability from a line',
      [
        P('Despite its name, **logistic regression** is a **classification** model. It starts like linear regression, computing a weighted sum `z = w·x + b`, and then squashes `z` through the **sigmoid** function so that the result is a number between 0 and 1: a **probability**.'),
        CODE('sigmoid(z) = 1 / (1 + e^(−z))'),
      ],
      predict(
        'q1',
        'What does this print?',
        'import math\n\nsigmoid = lambda z: 1 / (1 + math.exp(-z))\nprint(round(sigmoid(0), 2), round(sigmoid(2), 3))',
        ['0.5 0.881', 'A score of 0 means "undecided", which is a probability of 0.5. A score of 2 is quite positive, so the probability rises to about 0.881.'],
        [
          ['0.0 2.0', 'The sigmoid never returns values outside the range from 0 to 1.'],
          ['1.0 1.0', 'A score of 0 is exactly neutral. It gives 0.5, and the sigmoid reaches 1 only for very large scores.'],
          ['0.5 0.5', 'Larger scores push the probability higher. A score of 2 is not neutral.'],
        ],
        { py: true },
      ),
      { goDeeper: [ESL, SK] },
    ),
    piece(
      'From probability to a decision',
      [
        P('To get a class, compare the probability with a **threshold**, normally 0.5. Above it, predict the positive class, otherwise the negative one. In scikit-learn, `predict` returns the class and `predict_proba` returns the probabilities.'),
        CODE('model.predict_proba(X)   # [[P(class 0), P(class 1)], ...]\nmodel.predict(X)         # [0, 1, ...]'),
      ],
      blank(
        'q2',
        'Fill the blank so you get the probability of each class instead of just the predicted class.',
        'probabilities = model.___(X)',
        ['predict_proba'],
        'Yes. `predict_proba` returns one probability per class. It is the basis for choosing a threshold that suits your problem.',
        'The method name combines "predict" and the word for the numbers between 0 and 1 that express certainty.',
      ),
    ),
    piece(
      'The threshold is a choice',
      [
        P('0.5 is a default, not a law. If missing a real case is very costly (a disease, a fraud), you may lower the threshold and accept more false alarms. If false alarms are costly (blocking a legitimate user), you raise it.'),
        TABLE(
          ['Threshold', 'You catch', 'You also get'],
          ['Lower (for example 0.2)', 'More real positives', 'More false alarms'],
          ['Higher (for example 0.8)', 'Fewer real positives', 'Fewer false alarms'],
        ),
      ],
      mc(
        'q3',
        'A screening model for a serious disease should miss as few real cases as possible, and follow-up tests are cheap. How should you set the threshold?',
        ['Lower it below 0.5, accepting more false alarms to catch more real cases', 'A low threshold flags more people, so fewer sick people slip through, and the cheap follow-up tests clear the healthy ones.'],
        [
          ['Raise it to 0.99 so only certain cases are flagged', 'That would miss many real cases, which is the opposite of the goal.'],
          ['Leave it at 0.5 because it is the only valid value', 'The threshold is a tunable choice that should reflect the costs of each type of error.'],
          ['Remove the threshold', 'You need some rule that turns a probability into a decision.'],
        ],
      ),
    ),
    piece(
      'How a classifier is trained: log loss',
      [
        P('Squared error is not a good loss for probabilities. Logistic regression uses **log loss** (cross-entropy). For an example whose true class is 1, the loss is `−ln(p)`, where `p` is the probability the model gave to class 1. A confident right answer costs little, and a confident **wrong** answer costs a lot.'),
      ],
      predict(
        'q4',
        'The true class is 1. What does this print for the loss when the model said 0.9, and when it said 0.01?',
        'import math\n\nprint(round(-math.log(0.9), 3), round(-math.log(0.01), 3))',
        ['0.105 4.605', 'A confident correct answer (0.9) has a small loss of about 0.105. A confident wrong answer (0.01 for the true class) has a loss of about 4.605, more than forty times larger.'],
        [
          ['0.9 0.01', 'Those are the probabilities. The loss is the negative logarithm of each.'],
          ['4.605 0.105', 'The values are swapped. The better prediction (0.9) has the smaller loss.'],
          ['0.1 0.99', 'That would be 1 minus the probability, which is not log loss.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Reading the weights',
      [
        P('Each weight shows how a feature moves the **score** `z`, and therefore the probability. A positive weight pushes toward the positive class, and a negative weight pushes away from it. As with linear regression, features should be scaled before you compare weights.'),
      ],
      mc(
        'q5',
        'In a model that predicts whether a customer will cancel, the weight for "support tickets opened" is +0.8, and for "years as a customer" it is −0.5. How do you read these?',
        ['More tickets make cancelling more likely, and longer tenure makes it less likely.', 'A positive weight raises the probability of the positive class (cancel), and a negative weight lowers it.'],
        [
          ['More tickets make cancelling less likely.', 'A positive weight pushes toward cancelling.'],
          ['Both features increase the chance of cancelling.', 'The tenure weight is negative, so it lowers that chance.'],
          ['The weights say nothing about the probability.', 'The weights directly shape the score that the sigmoid turns into a probability.'],
        ],
      ),
    ),
    piece(
      'Regularisation is built in',
      [
        P('scikit-learn\'s `LogisticRegression` applies L2 regularisation by default, controlled by `C`. Note that **`C` is the inverse of the strength**: a **smaller** `C` means **stronger** regularisation. A common source of confusion, because for Ridge the opposite is true of `alpha`.'),
        NOTE('Check whether a parameter measures strength or its inverse before you tune it.'),
      ],
      mc(
        'q6',
        'Your logistic regression overfits. You want stronger regularisation. How should you change `C`?',
        ['Make `C` smaller, for example from 1.0 to 0.1', '`C` is the inverse of the regularisation strength, so a smaller value means a stronger penalty.'],
        [
          ['Make `C` larger, for example to 100', 'That would weaken the regularisation and make overfitting worse.'],
          ['Set `C` to a negative number', '`C` must be positive.'],
          ['`C` has no effect on regularisation', 'It is the main control for the strength of the penalty.'],
        ],
      ),
    ),
  ],
  summary: [
    'Logistic regression computes a weighted sum and passes it through the sigmoid, to get a probability between 0 and 1.',
    '`predict_proba` gives probabilities, `predict` applies a 0.5 threshold, and you can pick another threshold to fit the cost of each mistake.',
    'Log loss punishes confident wrong answers very heavily.',
    'Positive weights push toward the positive class. In scikit-learn, a smaller `C` means stronger regularisation.',
  ],
  goDeeper: [ESL, SK],
})
