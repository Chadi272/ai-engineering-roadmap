import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const ESL = { label: 'The Elements of Statistical Learning, chapter 3 (PDF in your folder)', local: '02_Machine_Learning/pdfs/The_Elements_of_Statistical_Learning.pdf' }
const SK = { label: 'scikit-learn: linear models', url: 'https://scikit-learn.org/stable/modules/linear_model.html' }

export default lesson({
  id: 'reg-linear',
  title: 'Linear regression',
  module: 'ml',
  topic: 'regression-classification',
  minutes: 7,
  pieces: [
    piece(
      'Predicting a number',
      [
        P('**Regression** predicts a **number**: a price, a temperature, a delivery time. **Classification**, in contrast, predicts a category. The simplest regression model draws a straight line through the data.'),
        CODE('y = w * x + b'),
        P('`w` is the **weight** (the slope: how much `y` changes when `x` goes up by 1) and `b` is the **bias** or intercept (the value of `y` when `x` is 0).'),
      ],
      mc(
        'q1',
        'Which of these is a regression problem?',
        ['Predicting the price a house will sell for', 'The answer is a number on a continuous scale, which is what regression predicts.'],
        [
          ['Deciding whether an email is spam or not spam', 'That is classification: the answer is a category.'],
          ['Recognising which animal is in a photo', 'That is also classification, with many categories.'],
          ['Sorting customers into three named groups', 'Choosing among named groups is classification or clustering, not regression.'],
        ],
      ),
      { goDeeper: [ESL, SK] },
    ),
    piece(
      'Using the line',
      [
        P('Once you know `w` and `b`, a prediction is just arithmetic. A model with `w = 2` and `b = 1` predicts `2x + 1`.'),
      ],
      predict(
        'q2',
        'What does this print?',
        'w, b = 2, 1\nxs = [1, 2, 3]\nprint([w * x + b for x in xs])',
        ['[3, 5, 7]', 'For each x the model computes 2x + 1: 2×1+1 = 3, 2×2+1 = 5, 2×3+1 = 7.'],
        [
          ['[2, 4, 6]', 'That leaves out the bias. The model adds b = 1 to each result.'],
          ['[1, 2, 3]', 'These are the inputs. The model multiplies by w and adds b.'],
          ['[3, 6, 9]', 'The bias is added, not multiplied. The second value is 2×2+1 = 5.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Learning the line from data',
      [
        P('Training finds the `w` and `b` that fit the examples best. In scikit-learn that is `LinearRegression().fit(X, y)`. When the data follows an exact line, the model recovers it, and you can read the learned values from `coef_` and `intercept_`.'),
      ],
      predict(
        'q3',
        'What does this print?',
        'from sklearn.linear_model import LinearRegression\n\nX = [[1], [2], [3], [4]]\ny = [3, 5, 7, 9]\nm = LinearRegression().fit(X, y)\nprint(round(float(m.coef_[0]), 2), round(float(m.intercept_), 2))',
        ['2.0 1.0', 'The examples follow y = 2x + 1 exactly (x = 1 gives 3, x = 2 gives 5), so the model learns a weight of 2 and a bias of 1.'],
        [
          ['1.0 2.0', 'The two are swapped. The slope is the amount y rises per step of x, which is 2.'],
          ['3.0 0.0', 'At x = 0 the line would give y = 1, so the bias is 1, not 0.'],
          ['2.0 0.0', 'The line passes through (1, 3). With a slope of 2 and no bias it would give 2, not 3.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Residuals: how wrong each prediction is',
      [
        P('A **residual** is the actual value minus the predicted value. A positive residual means the model guessed too low, and a negative one too high. Looking at the residuals tells you where and how the model is wrong.'),
      ],
      predict(
        'q4',
        'What does this print?',
        'y_true = [3, 5, 8]\ny_pred = [3, 5, 7]\nprint([a - b for a, b in zip(y_true, y_pred)])',
        ['[0, 0, 1]', 'The first two predictions are exact, so their residuals are 0. The last is 1 too low, so its residual is +1.'],
        [
          ['[0, 0, -1]', 'The residual is actual minus predicted: 8 − 7 = +1. The model guessed too low.'],
          ['[3, 5, 8]', 'Those are the actual values, not the differences.'],
          ['[0, 0, 7]', '7 is the prediction. The residual is the difference from the actual 8.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Writing the formula',
      [
        P('For one feature, the model is a weight times the input, plus a bias.'),
      ],
      snippet(
        'q5',
        'Write the expression for the prediction of a one-feature linear model with weight `w`, bias `b` and input `x`.',
        {
          placeholder: '...',
          accept: ['w * x + b', 'b + w * x', 'x * w + b', 'b + x * w'],
          hint: 'Multiply the weight by the input, then add the bias.',
          near: [[/^w\*\(x\+b\)$/, 'The bias is added after multiplying. The weight does not multiply the bias.']],
          correct: 'Yes. With several features, the same idea becomes a sum of weight times feature for each one, plus the bias.',
          wrong: 'Not quite. The prediction is the weight times the input, plus the bias.',
          verify: [{ py: 'w, b, x = 2, 1, 4\nprint(w * x + b)', expect: '9' }],
        },
      ),
    ),
    piece(
      'Many features',
      [
        P('Real problems have many inputs, so the model becomes a **weighted sum**: `y = w1·x1 + w2·x2 + ... + b`. Each weight says how much that feature pushes the prediction, and its **sign** says in which direction.'),
        TABLE(
          ['Feature', 'Weight', 'Reading'],
          ['floor area (m²)', '+3,000', 'Each extra square metre adds about 3,000'],
          ['distance to city (km)', '−1,500', 'Each extra kilometre away lowers the price by about 1,500'],
        ),
        NOTE('Weights can only be compared directly if the features are on a similar scale, which is one reason to scale them.'),
      ],
      mc(
        'q6',
        'A house-price model learns a weight of −1,500 for "distance to city in km". What does that mean?',
        ['Other things being equal, each extra kilometre from the city lowers the predicted price by about 1,500.', 'A negative weight means the prediction goes down as that feature goes up.'],
        [
          ['The model is broken, because weights must be positive.', 'Weights can be any sign. A negative weight just means the feature pushes the prediction down.'],
          ['Houses are exactly 1,500 km from the city.', 'The weight is a rate of change, not a distance.'],
          ['The feature is not used by the model.', 'A weight near zero would mean the feature has little effect. A large negative weight means a strong effect.'],
        ],
      ),
    ),
  ],
  summary: [
    'Regression predicts a number. A linear model is `y = w·x + b`, a weighted sum of the features plus a bias.',
    'Training finds the weights and bias from data, which you can read from `coef_` and `intercept_`.',
    'A residual is actual minus predicted, and shows how wrong each prediction was.',
    'A weight\'s sign says whether a feature pushes the prediction up or down.',
  ],
  goDeeper: [ESL, SK],
})
