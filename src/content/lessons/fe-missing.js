import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const FEAT = { label: 'Feature Engineering and Selection: handling missing data', url: 'https://feat.engineering/08-Handling_Missing_Data.html' }
const SK = { label: 'scikit-learn: imputation of missing values', url: 'https://scikit-learn.org/stable/modules/impute.html' }

export default lesson({
  id: 'fe-missing',
  title: 'Handling missing values',
  module: 'ml',
  topic: 'feature-engineering',
  minutes: 6,
  pieces: [
    piece(
      'Missing data is everywhere',
      [
        P('Real datasets have gaps: a customer did not give their age, a sensor failed, a field was added later. Most models cannot accept empty values, so you must decide what to do. The first question is **why** the value is missing, because that changes what is safe.'),
        TABLE(
          ['Why missing', 'Example', 'Implication'],
          ['Random, unrelated to anything', 'A sensor glitch', 'Imputing is usually safe'],
          ['Related to other columns', 'Younger users skip the income field', 'Imputing can distort relationships'],
          ['Related to the value itself', 'High earners hide their income', 'The missingness is itself informative'],
        ),
      ],
      mc(
        'q1',
        'Customers with very high incomes tend to leave the income field blank. What follows?',
        ['The fact that income is missing carries information, so it is worth keeping as a feature', 'Missingness that depends on the value is itself a signal, and imputing alone would hide it.'],
        [
          ['It does not matter why values are missing', 'The reason determines what is safe, and whether the gap is informative.'],
          ['You should delete the income column', 'Deleting loses useful information, including the signal in the gaps.'],
          ['You should fill every gap with 0', 'Zero income is a false value that would mislead the model.'],
        ],
      ),
      { goDeeper: [FEAT, SK] },
    ),
    piece(
      'Simple imputation',
      [
        P('**Imputation** fills each gap with a typical value. The standard choices: the **mean** for symmetric numeric columns, the **median** for skewed ones (it ignores outliers), and the **most frequent** value for categories.'),
      ],
      predict(
        'q2',
        'What does this print for the median and the mean of the known ages?',
        'import statistics as st\n\nages = [25, 30, 28, 90]\nprint(st.median(ages), st.mean(ages))',
        ['29.0 43.25', 'The sorted ages are 25, 28, 30, 90, so the median is (28 + 30) ÷ 2 = 29. The extreme age of 90 pulls the mean up to 43.25. Median imputation would fill gaps with a more typical value.'],
        [
          ['43.25 29.0', 'The two are swapped. The mean is the one pulled up by the outlier.'],
          ['28 25', 'These are not the median and mean of the list.'],
          ['30 30', 'The mean and the median differ here, because of the value 90.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'In scikit-learn',
      [
        P('`SimpleImputer` does this with the usual `fit` and `transform`. As with scaling, **fit it on the training data only**, and reuse the learned fill values on new data. Put it in a pipeline.'),
        CODE('from sklearn.impute import SimpleImputer\n\nimp = SimpleImputer(strategy="median")'),
      ],
      snippet(
        'q3',
        'Write the expression that creates an imputer that fills gaps with the median.',
        {
          placeholder: 'SimpleImputer(...)',
          accept: ['SimpleImputer(strategy="median")', "SimpleImputer(strategy='median')"],
          hint: 'The setting is called `strategy`.',
          near: [[/^SimpleImputer\(\)$/, 'The default strategy fills with the **mean**. Ask for the median with `strategy="median"`.']],
          correct: 'Yes. The median is robust to outliers, which makes it a safer default for skewed columns.',
          wrong: 'Not quite. Pass `strategy="median"` to `SimpleImputer`.',
          verify: [{ py: 'import numpy as np\nfrom sklearn.impute import SimpleImputer\nimp = SimpleImputer(strategy="median")\nprint(imp.fit_transform([[1.0], [np.nan], [3.0], [100.0]]).ravel().tolist())', expect: '[1.0, 3.0, 3.0, 100.0]' }],
        },
      ),
    ),
    piece(
      'Do not leak through the imputer',
      [
        P('An imputer learns a fill value from data, so it can leak just like a scaler. Computing the median from the **whole** dataset lets test rows influence the fill value used in training.'),
      ],
      fixbug(
        'q4',
        'The fill value is computed from every row, including the test rows. Find the line, then pick the fix.',
        [
          [0, 'imp = SimpleImputer(strategy="median")'],
          [0, 'imp.fit(X)'],
          [0, 'X_train_f = imp.transform(X_train)'],
        ],
        2,
        'imp.fit(X_train)',
        [
          ['imp.fit(X_test)', 'Learning from the test set is the same mistake, and mismatches the training data.'],
          ['imp.fit(X, y)', 'Passing the answers does not help. `X` still contains the test rows.'],
          ['imp.fit_transform(X)', 'This still learns from every row.'],
        ],
        {
          lineWhy: { 1: 'Creating the imputer is fine.', 3: 'Transforming the training data is right, once the imputer has learned from it only.' },
          correct: 'Fit on the training data only. The same learned fill values are then used for the test set and for new data in production.',
        },
      ),
    ),
    piece(
      'Missing-value indicators',
      [
        P('When the fact that a value is missing carries information, keep it. A **missing indicator** is an extra 0/1 column saying "this value was originally missing". `SimpleImputer(add_indicator=True)` adds one for each column that had gaps.'),
        NOTE('The model can then learn that "income missing" is itself a clue, while the imputed value keeps the column usable.'),
      ],
      predict(
        'q5',
        'What does this print? Each row shows the filled value and the missing-indicator.',
        'ages = [25, None, 31]\nmedian = 28\nrows = [(a if a is not None else median, int(a is None)) for a in ages]\nprint(rows)',
        ['[(25, 0), (28, 1), (31, 0)]', 'The missing age is filled with the median 28, and its indicator is 1. The known ages are unchanged, with an indicator of 0.'],
        [
          ['[(25, 1), (28, 0), (31, 1)]', 'The indicator is 1 only for the row that was missing.'],
          ['[(25, 0), (None, 1), (31, 0)]', 'The missing value is replaced by the median, so it is no longer None.'],
          ['[(25, 0), (0, 1), (31, 0)]', 'The fill value is the median 28, not 0.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Dropping versus filling',
      [
        P('You can also **drop** rows or columns with missing data. That is simple, but costly: dropping rows throws away information and can **bias** the data if the missing rows differ from the rest. Dropping a column is fine if it is mostly empty. Which option is right depends on how much is missing and why.'),
      ],
      mc(
        'q6',
        'In a dataset, 40% of rows are missing the "income" value, and they are mostly young customers. What is the risk of dropping those rows?',
        ['The remaining data would under-represent young customers, biasing the model', 'The rows are not missing at random, so deleting them changes who the model learns from.'],
        [
          ['There is no risk: fewer rows are always better', 'Removing a large, non-random group changes the data in a harmful way.'],
          ['The model will train twice as fast with no downside', 'The speed gain is not worth the bias.'],
          ['The test set will become larger', 'Dropping training rows does not enlarge the test set.'],
        ],
      ),
    ),
  ],
  summary: [
    'First ask why a value is missing: random gaps are safe to fill, but missingness that depends on the value is itself informative.',
    'Impute with the mean, the median (for skewed columns) or the most frequent value. Fit the imputer on training data only.',
    'A missing indicator column keeps the signal that a value was absent.',
    'Dropping rows throws away information and can bias the data when the gaps are not random.',
  ],
  goDeeper: [FEAT, SK],
})
