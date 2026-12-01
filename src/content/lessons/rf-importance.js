import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const SK = { label: 'scikit-learn: permutation feature importance', url: 'https://scikit-learn.org/stable/modules/permutation_importance.html' }
const FEAT = { label: 'Feature Engineering and Selection (online book)', url: 'https://feat.engineering/' }

export default lesson({
  id: 'rf-importance',
  title: 'Feature importance and its limits',
  module: 'ml',
  topic: 'trees-forests',
  minutes: 6,
  pieces: [
    piece(
      'Which features matter?',
      [
        P('A trained forest can tell you **how much each feature contributed** to its decisions. This is a very useful side-effect: it helps you understand the problem, drop useless features, and spot suspicious ones.'),
        P('scikit-learn stores it in `feature_importances_`: one number per feature, which add up to 1.'),
        CODE('forest.feature_importances_   # e.g. [0.55, 0.30, 0.15]'),
      ],
      predict(
        'q1',
        'What does this print for the sum of the importances?',
        'importances = [0.5, 0.3, 0.2]\nprint(sum(importances))',
        ['1.0', 'Impurity-based importances are normalised so that they add up to 1, and each number is that feature\'s share of the total.'],
        [
          ['0.5', 'That is the largest single importance. The values add up to the full total.'],
          ['3.0', 'There are 3 features, but the importances are shares, not counts.'],
          ['0.0', 'Importances are non-negative shares, so they cannot sum to zero.'],
        ],
        { py: true },
      ),
      { goDeeper: [SK] },
    ),
    piece(
      'How the numbers are computed',
      [
        P('The default importance measures **how much each feature reduced impurity**, summed over every split that used it, across all trees. A feature used in important, early splits that sharply separate the classes scores high.'),
      ],
      mc(
        'q2',
        'A forest\'s `feature_importances_` gives "monthly_spend" an importance of 0.40. What does that mean?',
        ['About 40% of the total impurity reduction in the forest came from splits on that feature.', 'It is the feature\'s share of the total improvement in purity that the trees achieved.'],
        [
          ['The feature is correct 40% of the time.', 'Importance is not an accuracy.'],
          ['40% of the rows have a value for this feature.', 'Importance says nothing about missing values.'],
          ['Removing the feature would lower accuracy by exactly 40%.', 'It is a share of impurity reduction, not an exact change in accuracy.'],
        ],
      ),
    ),
    piece(
      'Limits of the default importance',
      [
        P('Impurity-based importance is quick, but has known weaknesses.'),
        TABLE(
          ['Weakness', 'What happens'],
          ['Bias toward many-valued features', 'IDs, timestamps and continuous numbers offer many split points, so they look more important than they are'],
          ['Correlated features share the credit', 'Two copies of the same signal each look half as important'],
          ['Measured on training data', 'A feature can look important because it helped memorise noise'],
        ),
      ],
      mc(
        'q3',
        'A random forest ranks "customer_id" as the third most important feature. What is the most sensible conclusion?',
        ['It is suspicious: an ID has many unique values, so it can look useful by letting trees memorise rows, and should probably be removed.', 'Impurity importance favours features with many distinct values, and an ID carries no real signal.'],
        [
          ['IDs are the most informative features, so keep it.', 'An ID is just a label. Its apparent usefulness is a sign of memorisation.'],
          ['The forest is perfect.', 'A high rank for an ID is a warning sign, not a success.'],
          ['Importance does not matter at all.', 'It matters, as a diagnostic. The skill is reading it critically.'],
        ],
      ),
    ),
    piece(
      'Permutation importance',
      [
        P('A more reliable approach is **permutation importance**. Take a trained model and a validation set. **Shuffle one feature\'s values** to break its link with the answer, and measure how much the score **drops**. A big drop means the model really relied on that feature. It is computed on held-out data, so memorisation does not inflate it.'),
      ],
      mc(
        'q4',
        'You shuffle the values of one feature on the validation set and the model\'s accuracy hardly changes. What does that tell you?',
        ['The model does not rely on that feature for its predictions.', 'If scrambling a feature does not hurt, the model was not using it, so it carries little useful signal for this model.'],
        [
          ['The feature is the most important one.', 'The most important features cause the biggest drop when shuffled.'],
          ['The validation set is broken.', 'A small drop is a normal result for an unimportant feature.'],
          ['The model needs to be retrained on the shuffled data.', 'The shuffle is only a test. The original data stays correct.'],
        ],
      ),
    ),
    piece(
      'Computing it',
      [
        P('scikit-learn provides `permutation_importance`. Always use held-out data, not the training set.'),
        CODE('from sklearn.inspection import permutation_importance\n\nresult = permutation_importance(forest, X_val, y_val, n_repeats=10, random_state=0)\nresult.importances_mean'),
      ],
      fixbug(
        'q5',
        'This permutation importance is computed on the data the forest was trained on, so memorised features look important. Find the line, then pick the fix.',
        [
          [0, 'forest.fit(X_train, y_train)'],
          [0, 'result = permutation_importance(forest, X_train, y_train, n_repeats=10)'],
        ],
        2,
        'result = permutation_importance(forest, X_val, y_val, n_repeats=10)',
        [
          ['result = permutation_importance(forest, X_train, y_train, n_repeats=1000)', 'More repeats make the numbers steadier, but still measure memorisation on the training data.'],
          ['result = forest.feature_importances_', 'That is the impurity-based importance, which has the weaknesses we are trying to avoid.'],
          ['result = permutation_importance(forest, X_val, y_train, n_repeats=10)', 'The features and answers would have different numbers of rows, and would not match.'],
        ],
        {
          lineWhy: { 1: 'Training the forest on the training data is correct.' },
          correct: 'Measuring on validation data shows how much the model relies on each feature for examples it has not memorised.',
        },
      ),
    ),
    piece(
      'Importance is a clue, not a cause',
      [
        P('Feature importance tells you what the **model** used, not what **causes** the outcome. And a very high importance for a suspicious feature can signal **leakage**. Remember the 99% churn model from the Detective case: its model relied on 71% for a field that only exists after a customer cancels.'),
        NOTE('Always ask of a top-ranked feature: would I really know this at prediction time?'),
      ],
      mc(
        'q6',
        'A model for predicting hospital readmission gives huge importance to the feature "discharge_summary_written". What should you suspect?',
        ['Leakage: the feature may only be filled in after the outcome is already known', 'A dominating feature that is created after the event suggests the model is reading the answer rather than predicting it.'],
        [
          ['The model has discovered the true cause of readmission.', 'Importance shows what the model used. It does not prove causation.'],
          ['More importance is always a good sign.', 'A single feature dominating can be a warning sign of leakage.'],
          ['Nothing: importance cannot show problems.', 'It is one of the most useful ways to spot suspicious features.'],
        ],
      ),
      { goDeeper: [FEAT] },
    ),
  ],
  summary: [
    '`feature_importances_` shows each feature\'s share of the impurity reduction, adding up to 1.',
    'The default importance is biased toward features with many distinct values, and splits credit among correlated features.',
    'Permutation importance shuffles a feature on held-out data and measures the score drop, which is more reliable.',
    'Importance is a diagnostic, and a dominating feature that appears after the outcome is a classic sign of leakage.',
  ],
  goDeeper: [SK, FEAT],
})
