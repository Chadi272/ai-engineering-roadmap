import { CODE, NOTE, P, TABLE, arrange, lesson, mc, piece, predict, snippet } from '../kit.js'

const ESL = { label: 'The Elements of Statistical Learning, chapter 3: shrinkage methods (PDF in your folder)', local: '02_Machine_Learning/pdfs/The_Elements_of_Statistical_Learning.pdf' }
const SK = { label: 'scikit-learn: ridge and lasso', url: 'https://scikit-learn.org/stable/modules/linear_model.html#ridge-regression-and-classification' }

export default lesson({
  id: 'reg-regularization',
  title: 'Regularization: ridge and lasso',
  module: 'ml',
  topic: 'regression-classification',
  minutes: 7,
  pieces: [
    piece(
      'Taming an overfit model',
      [
        P('An overfit model often has **huge weights**: it swings wildly to hit every training point. **Regularisation** adds a **penalty on the size of the weights** to the loss, so the model has to balance fitting the data against keeping its weights small. The result is a smoother, simpler model that generalises better.'),
        CODE('new loss = data loss + alpha × (penalty on the weights)'),
        P('`alpha` controls the strength: 0 means no penalty, and larger values mean stronger shrinking.'),
      ],
      mc(
        'q1',
        'What does regularisation add to the loss?',
        ['A penalty that grows with the size of the weights', 'The model is discouraged from using large weights, which reduces overfitting.'],
        [
          ['A bonus for every training example it gets right', 'Regularisation penalises complexity. It does not reward fitting.'],
          ['More training data', 'It changes the loss, and does not add data.'],
          ['A random amount of noise to the labels', 'Noise on the labels would make the data worse. The penalty acts on the weights.'],
        ],
      ),
      { goDeeper: [ESL, SK] },
    ),
    piece(
      'Two kinds of penalty',
      [
        TABLE(
          ['Method', 'Penalty', 'Effect'],
          ['**Ridge** (L2)', 'Sum of the **squared** weights', 'Shrinks all weights smoothly toward zero'],
          ['**Lasso** (L1)', 'Sum of the **absolute** weights', 'Shrinks weights and can set some exactly to zero'],
        ),
      ],
      predict(
        'q2',
        'The weights are 3 and −4, and alpha is 0.5. What does this print for the ridge (L2) penalty and the lasso (L1) penalty?',
        'weights = [3, -4]\nalpha = 0.5\nl2 = alpha * sum(w ** 2 for w in weights)\nl1 = alpha * sum(abs(w) for w in weights)\nprint(l2, l1)',
        ['12.5 3.5', 'Ridge squares the weights: 9 + 16 = 25, times 0.5 gives 12.5. Lasso adds the absolute values: 3 + 4 = 7, times 0.5 gives 3.5.'],
        [
          ['3.5 12.5', 'The two are swapped. Squaring makes the ridge penalty the larger one here.'],
          ['−1.0 −1.0', 'Penalties are never negative, because the weights are squared or made absolute.'],
          ['25 7', 'These are the sums before multiplying by alpha.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Lasso picks features',
      [
        P('Because the L1 penalty can drive weights **exactly to zero**, lasso doubles as **feature selection**: the features whose weights end up at zero are not used at all. That is useful when you have many features and suspect that few of them matter.'),
      ],
      mc(
        'q3',
        'A dataset has 500 features, and you suspect that only about 20 of them matter. Which method helps you find them?',
        ['Lasso, because it can set the weights of unhelpful features to exactly zero', 'The L1 penalty produces sparse solutions, so the surviving non-zero weights point to the useful features.'],
        [
          ['Ridge, because it removes features completely', 'Ridge shrinks weights but rarely makes them exactly zero, so all features stay in play.'],
          ['No regularisation, because more features are always better', 'With many weak features, an unregularised model tends to overfit.'],
          ['Sorting the features alphabetically', 'Alphabetical order has no relationship to usefulness.'],
        ],
      ),
    ),
    piece(
      'Choosing alpha',
      [
        P('`alpha` is a hyperparameter, so you choose it with cross-validation. If it is **too small**, the penalty does nothing and the model still overfits. If it is **too large**, all weights are squeezed toward zero and the model **underfits**.'),
      ],
      mc(
        'q4',
        'You increase `alpha` from 0.001 to 1,000. Both training and validation errors get much worse. What happened?',
        ['The penalty became so strong that the weights were crushed toward zero, so the model underfits.', 'Too much regularisation leaves the model unable to use the features, which hurts its performance everywhere.'],
        [
          ['The model started to overfit.', 'Overfitting would lower the training error. Here both errors rose.'],
          ['The data became noisier.', 'The data did not change. Only the penalty strength did.'],
          ['scikit-learn has a bug.', 'This is the expected effect of an extreme penalty.'],
        ],
      ),
    ),
    piece(
      'Scale first, then regularise',
      [
        P('The penalty treats all weights alike, so the features must be on **comparable scales**. A feature measured in the thousands needs a tiny weight, and the penalty would barely touch it. A feature between 0 and 1 needs a large weight, and the penalty hits it hard. Scale first, in a pipeline.'),
        NOTE('This is one more reason to put a StandardScaler in front of Ridge and Lasso.'),
      ],
      arrange(
        'q5',
        'Tap the lines in order to build a scaled ridge model.',
        [
          [0, 'from sklearn.pipeline import make_pipeline'],
          [0, 'from sklearn.preprocessing import StandardScaler'],
          [0, 'from sklearn.linear_model import Ridge'],
          [0, 'model = make_pipeline(StandardScaler(), Ridge(alpha=1.0))'],
          [0, 'model.fit(X_train, y_train)'],
        ],
        {
          alt: [[2, 1, 3, 4, 5], [3, 1, 2, 4, 5], [1, 3, 2, 4, 5], [2, 3, 1, 4, 5], [3, 2, 1, 4, 5]],
          solution: 'imports  →  make_pipeline(StandardScaler(), Ridge)  →  fit',
          correct: 'Right. The three imports can come in any order. The pipeline scales first and then fits the ridge model, and the fit comes last.',
          wrong: 'Not yet. Import what you need first, then build the pipeline with the scaler before the model, and fit it last.',
        },
      ),
    ),
    piece(
      'Writing the model',
      [
        P('In scikit-learn, regularisation strength is set by `alpha`, in the constructor of `Ridge` or `Lasso`.'),
      ],
      snippet(
        'q6',
        'Write the expression that creates a ridge regression model with a regularisation strength of 1.0.',
        {
          placeholder: 'Ridge(...)',
          accept: ['Ridge(alpha=1.0)', 'Ridge(alpha=1)'],
          hint: 'The class is `Ridge`, and the strength is the `alpha` setting.',
          near: [[/^Lasso\(/, 'Lasso uses an L1 penalty. The question asks for ridge regression, which is the `Ridge` class.']],
          correct: 'Yes. A larger alpha shrinks the weights more, and `alpha=0` would remove the penalty entirely.',
          wrong: 'Not quite. Use the `Ridge` class and set `alpha=1.0`.',
          verify: [{ py: 'from sklearn.linear_model import Ridge\nprint(Ridge(alpha=1.0).alpha)', expect: '1.0' }],
        },
      ),
    ),
  ],
  summary: [
    'Regularisation adds a penalty on the weights to the loss, discouraging large weights and reducing overfitting.',
    'Ridge (L2) shrinks all weights smoothly. Lasso (L1) can set weights exactly to zero, selecting features.',
    '`alpha` sets the strength: too small does nothing and too large underfits. Choose it by cross-validation.',
    'Scale the features before regularising, ideally in a pipeline.',
  ],
  goDeeper: [ESL, SK],
})
