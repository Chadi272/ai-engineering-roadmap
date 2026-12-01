import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const SK = { label: 'scikit-learn: regression metrics', url: 'https://scikit-learn.org/stable/modules/model_evaluation.html#regression-metrics' }

export default lesson({
  id: 'eval-regression-metrics',
  title: 'Regression metrics: MAE, RMSE and R squared',
  module: 'ml',
  topic: 'model-evaluation',
  minutes: 6,
  pieces: [
    piece(
      'MAE: the typical error',
      [
        P('For regression, you need a number that says how far off the predictions are. The **mean absolute error (MAE)** is the average size of the errors, in the **same units** as what you predict. An MAE of 3 on a delivery-time model means the predictions are off by about 3 minutes on average.'),
      ],
      predict(
        'q1',
        'What does this print?',
        'y_true = [3, 5, 8]\ny_pred = [3, 5, 7]\nmae = sum(abs(a - b) for a, b in zip(y_true, y_pred)) / len(y_true)\nprint(round(mae, 3))',
        ['0.333', 'The absolute errors are 0, 0 and 1, which add up to 1. Divided by 3 examples, the MAE is about 0.333.'],
        [
          ['1.0', '1 is the total error. The mean divides it by the number of examples.'],
          ['0.0', 'One prediction is off by 1, so the MAE is above zero.'],
          ['0.577', 'That is the RMSE, a different metric that squares the errors first.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'RMSE: punishing big misses',
      [
        P('The **root mean squared error (RMSE)** squares the errors, averages them and takes the square root. Like MAE, it is in the original units, but it weights **large errors more heavily**. RMSE is always at least as large as MAE, and the bigger the gap between them, the more the errors vary in size.'),
        TABLE(
          ['Metric', 'Large errors', 'When to prefer'],
          ['MAE', 'Counted in proportion', 'Every unit of error costs the same'],
          ['RMSE', 'Punished heavily', 'Big misses are much worse than small ones'],
        ),
      ],
      predict(
        'q2',
        'Three predictions are each off by 2, and then one is off by 10. What does this print for the MAE and the RMSE?',
        'import math\n\nerrors = [2, 2, 2, 10]\nmae = sum(abs(e) for e in errors) / len(errors)\nrmse = math.sqrt(sum(e ** 2 for e in errors) / len(errors))\nprint(mae, round(rmse, 2))',
        ['4.0 5.29', 'The MAE is 16 ÷ 4 = 4. For RMSE, the squares are 4, 4, 4 and 100, which average 28, and its square root is about 5.29. The one large error raises the RMSE well above the MAE.'],
        [
          ['4.0 4.0', 'The two differ when errors vary in size. The large error of 10 pushes the RMSE higher.'],
          ['5.29 4.0', 'The values are swapped. The RMSE can never be smaller than the MAE.'],
          ['2.0 10.0', 'These are the typical and the largest errors, not the averages.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'R squared: compared with guessing the mean',
      [
        P('**R²** (the coefficient of determination) measures how much better the model is than the simplest possible predictor: always guessing the **mean** of the answers. It is `1 − (model error ÷ error of guessing the mean)`.'),
        TABLE(
          ['R²', 'Meaning'],
          ['1.0', 'Perfect predictions'],
          ['0.0', 'No better than always predicting the mean'],
          ['below 0', 'Worse than predicting the mean'],
        ),
      ],
      predict(
        'q3',
        'What does this print for the MAE, the RMSE and the R²?',
        'import math\n\ny = [3, 5, 8]\np = [3, 5, 7]\nn = len(y)\nmean = sum(y) / n\nss_res = sum((a - b) ** 2 for a, b in zip(y, p))\nss_tot = sum((a - mean) ** 2 for a in y)\nprint(round(sum(abs(a - b) for a, b in zip(y, p)) / n, 3), round(math.sqrt(ss_res / n), 3), round(1 - ss_res / ss_tot, 3))',
        ['0.333 0.577 0.921', 'The MAE is 1 ÷ 3. The RMSE is the square root of 1 ÷ 3, about 0.577. The residual error is 1, against 12.67 for always guessing the mean, so R² = 1 − 1 ÷ 12.67, about 0.921.'],
        [
          ['0.333 0.333 0.667', 'The RMSE is the square root of the mean squared error, not the same as the MAE here.'],
          ['1.0 1.0 0.0', 'These are not the right numbers. The model is nearly perfect, so R² is close to 1.'],
          ['0.577 0.333 0.921', 'The first two are swapped. MAE is the smaller one here.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'A formula slip',
      [
        P('R² can be written from two sums: the squared errors of the model (`ss_res`) and the squared errors of always guessing the mean (`ss_tot`).'),
      ],
      fixbug(
        'q4',
        'This function should return R², but it returns a number that gets larger as the model gets worse. Find the line, then pick the fix.',
        [
          [0, 'def r2(ss_res, ss_tot):'],
          [1, 'return ss_res / ss_tot'],
        ],
        2,
        'return 1 - ss_res / ss_tot',
        [
          ['return ss_tot / ss_res', 'This inverts the ratio, and gets larger as the model improves, but it is not R² either.'],
          ['return 1 + ss_res / ss_tot', 'Adding the ratio would make a worse model score higher.'],
          ['return ss_res', 'This is the raw error. R² compares it with the error of guessing the mean.'],
        ],
        {
          lineWhy: { 1: 'The function header is fine.' },
          correct: '`ss_res / ss_tot` is the share of variation the model leaves unexplained. R² is the share it **does** explain, which is one minus that.',
          verify: [{ py: 'def r2(ss_res, ss_tot):\n    return 1 - ss_res / ss_tot\n\nprint(r2(2, 8))', expect: '0.75' }],
        },
      ),
    ),
    piece(
      'Which one to report?',
      [
        P('Report **more than one**. R² is scale-free, so it is easy to compare across problems, but hides the size of the errors. MAE and RMSE are in real units, so a stakeholder can understand them: "off by about 4 minutes on average". Also **plot the residuals** to see whether the errors are random or show a pattern.'),
      ],
      mc(
        'q5',
        'You tell a manager: "R² is 0.93". They ask how far off a typical delivery-time prediction is. Which metric answers that?',
        ['The MAE (or RMSE), because it is in minutes', 'It tells them the typical size of the error in the units they care about.'],
        [
          ['R² again', 'R² is a unit-free ratio and does not say how many minutes the prediction is off by.'],
          ['The number of features', 'That does not describe prediction error.'],
          ['The learning rate', 'That is a training setting, not an error metric.'],
        ],
      ),
    ),
    piece(
      'Errors that are not random',
      [
        P('A single summary hides **patterns**. If the model consistently **under-predicts** large values, or its errors **grow** with the size of the target, the average error can look fine while the model is clearly wrong in a particular range. Always look at the residuals against the predictions.'),
        NOTE('Ideally, residuals scatter randomly around zero with no visible structure.'),
      ],
      mc(
        'q6',
        'The residuals of a house-price model are tiny for cheap houses but become very large and positive for expensive ones. What does this tell you?',
        ['The model systematically under-predicts expensive houses, so a single average error hides a real weakness', 'Errors that depend on the size of the target show the model is missing something about that range.'],
        [
          ['The model is perfect', 'Large, patterned errors in one range are a clear weakness.'],
          ['Residuals do not matter', 'They reveal patterns that summary numbers hide.'],
          ['The dataset has too many features', 'The pattern points to how the model handles expensive houses, not to the feature count.'],
        ],
      ),
    ),
  ],
  summary: [
    'MAE is the average size of the errors, in the original units. RMSE squares first, so large errors weigh more.',
    'R² compares the model with always guessing the mean: 1 is perfect, 0 is no better than the mean, and it can be negative.',
    'Report in real units (MAE or RMSE) for stakeholders, and R² for comparison.',
    'Plot residuals: patterns in them reveal weaknesses that one summary number hides.',
  ],
  goDeeper: [SK],
})
