import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const FEAT = { label: 'Feature Engineering and Selection (online book)', url: 'https://feat.engineering/' }
const SK = { label: 'scikit-learn: feature selection', url: 'https://scikit-learn.org/stable/modules/feature_selection.html' }

export default lesson({
  id: 'fe-selection',
  title: 'Feature selection',
  module: 'ml',
  topic: 'feature-engineering',
  minutes: 6,
  pieces: [
    piece(
      'Why drop features?',
      [
        P('More features are not always better. Irrelevant or redundant ones add **noise**, invite **overfitting**, slow down training and make the model harder to explain. **Feature selection** keeps the useful ones.'),
        TABLE(
          ['Approach', 'How it works', 'Example'],
          ['**Filter**', 'Score each feature on its own, before any model', 'Drop constant columns, drop highly correlated ones'],
          ['**Wrapper**', 'Try subsets of features, and keep the one that scores best', 'Recursive feature elimination'],
          ['**Embedded**', 'The model selects as it trains', 'Lasso zeroing weights, tree importances'],
        ),
      ],
      mc(
        'q1',
        'Why can removing useless features improve a model?',
        ['It reduces noise and the chance of overfitting, and makes the model faster and easier to explain', 'Irrelevant features give the model more ways to latch onto accidental patterns.'],
        [
          ['It always gives more accuracy on training data', 'Training accuracy often falls slightly. The gain shows up on new data.'],
          ['Because models can only use ten features', 'There is no such limit.'],
          ['It makes the data collection unnecessary', 'You still need the features you keep.'],
        ],
      ),
      { goDeeper: [FEAT, SK] },
    ),
    piece(
      'Useless columns',
      [
        P('The easiest filter: a column whose value **never changes** has zero variance and carries no information. Near-constant columns are almost as useless. `VarianceThreshold` removes them.'),
      ],
      predict(
        'q2',
        'What does this print for the variance of each column?',
        'import statistics as st\n\ncolumns = {"constant": [5, 5, 5, 5], "useful": [1, 4, 2, 9]}\nprint({name: round(st.pvariance(vals), 2) for name, vals in columns.items()})',
        ["{'constant': 0, 'useful': 9.5}", 'A column that never changes has variance 0, so it cannot help to tell examples apart. The "useful" column has a mean of 4 and deviations of −3, 0, −2 and 5, so its variance is (9 + 0 + 4 + 25) ÷ 4 = 9.5.'],
        [
          ["{'constant': 5.0, 'useful': 4.0}", 'Those are the constant value and the mean of the second column, not variances.'],
          ["{'constant': 9.5, 'useful': 0}", 'The two are swapped. The constant column has the zero variance.'],
          ["{'constant': 0, 'useful': 0}", 'The second column does vary, so its variance is above zero.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Redundant columns',
      [
        P('Two features that carry the **same information** (such as temperature in Celsius and in Fahrenheit) are redundant. A correlation close to 1 or −1 flags them. Keeping both rarely helps and can confuse linear models, which then split the credit unpredictably.'),
      ],
      predict(
        'q3',
        'What does this print for the correlation between the two columns?',
        'import statistics as st\n\na = [1, 2, 3, 4]\nb = [2, 4, 6, 8]\nprint(round(st.correlation(a, b), 3))',
        ['1.0', 'The second column is exactly twice the first, so they move together perfectly. The correlation is 1.0, and one of them adds nothing new.'],
        [
          ['0.0', 'Zero would mean no linear relationship. Here the relationship is perfect.'],
          ['2.0', 'Correlation is always between −1 and 1. The factor of 2 is the slope, not the correlation.'],
          ['-1.0', 'The columns rise together, so the correlation is positive.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Selection belongs inside cross-validation',
      [
        P('Choosing features by looking at their relationship with the answer uses the labels. If you do it on the **whole** dataset before cross-validation, information from every validation fold has already shaped the feature choice, so the score is optimistic. Put the selector **inside the pipeline**, so that it is refitted on each training fold.'),
      ],
      fixbug(
        'q4',
        'Features are chosen using all of the labels, before cross-validation starts, which leaks information. Find the line, then pick the fix.',
        [
          [0, 'selector = SelectKBest(k=10)'],
          [0, 'X_sel = selector.fit_transform(X, y)'],
          [0, 'scores = cross_val_score(LogisticRegression(), X_sel, y, cv=5)'],
        ],
        3,
        'scores = cross_val_score(make_pipeline(selector, LogisticRegression()), X, y, cv=5)',
        [
          ['scores = cross_val_score(LogisticRegression(), X_sel, y, cv=10)', 'More folds do not remove the leak. The features were already chosen with all labels.'],
          ['scores = cross_val_score(LogisticRegression(), X_sel, y, cv=1)', '`cv` must be at least 2, and this would not fix the leak either.'],
          ['scores = LogisticRegression().fit(X_sel, y).score(X_sel, y)', 'This scores on the training data itself, which is even more optimistic.'],
        ],
        {
          lineWhy: { 1: 'Creating the selector is fine.', 2: 'This is the step that peeks at all the labels before the folds exist.' },
          correct: 'In a pipeline, the selector is fitted on each training fold only, so the validation fold never influences which features are chosen.',
        },
      ),
    ),
    piece(
      'Embedded methods',
      [
        P('Some models select features as part of training. **Lasso** drives the weights of unhelpful features to exactly zero. **Tree ensembles** report importances you can use to rank features, ideally with permutation importance on held-out data. `SelectFromModel` wraps such a model and keeps the features it considers important.'),
      ],
      mc(
        'q5',
        'You fit a Lasso model on 300 features and find that 270 of the weights are exactly zero. What does that suggest?',
        ['The model considers only about 30 features useful, so those are the candidates to keep', 'The L1 penalty zeroes out features that do not help, which doubles as feature selection.'],
        [
          ['The model is broken', 'Sparse weights are exactly what Lasso is designed to produce.'],
          ['The 270 features are the most important ones', 'A zero weight means the model did not use that feature.'],
          ['You need to add 270 new features', 'Nothing suggests that.'],
        ],
      ),
    ),
    piece(
      'Selection is not understanding',
      [
        P('Automatic selection finds features that help **the model on this data**. It does not know your domain. A feature may be dropped because it is correlated with another one, even though you need it for explaining or auditing the model. Combine automatic methods with **domain knowledge**, and keep an eye out for leakage: the most "important" feature is sometimes simply the one that gives the answer away.'),
        NOTE('Remember the churn Detective case: its most important feature was one that only exists after a customer cancels.'),
      ],
      mc(
        'q6',
        'A selection method keeps one feature far ahead of all the others in importance. What should you do before trusting it?',
        ['Check whether the feature is really available at prediction time, and does not leak the answer', 'A dominating feature may be a leak. Verify where its values come from.'],
        [
          ['Nothing: the algorithm is always right', 'Algorithms optimise the score on your data. They cannot tell if a feature is legitimate.'],
          ['Delete all the other features', 'That would throw away the rest of the useful signal.'],
          ['Increase the number of trees', 'More trees do not tell you whether the feature is a leak.'],
        ],
      ),
    ),
  ],
  summary: [
    'Dropping useless or redundant features cuts noise and overfitting, and makes the model faster and easier to explain.',
    'Filters (zero variance, high correlation), wrappers (try subsets) and embedded methods (Lasso, trees) are the three families.',
    'Run selection inside the cross-validation pipeline, or the validation scores will be optimistic.',
    'Combine automatic selection with domain knowledge, and treat one dominating feature as a possible leak.',
  ],
  goDeeper: [FEAT, SK],
})
