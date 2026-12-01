import { CODE, NOTE, P, TABLE, arrange, fixbug, lesson, mc, piece, predict } from '../kit.js'

const CT = { label: 'scikit-learn: ColumnTransformer for heterogeneous data', url: 'https://scikit-learn.org/stable/modules/compose.html#columntransformer-for-heterogeneous-data' }

export default lesson({
  id: 'sk-column-transformer',
  title: 'ColumnTransformer for mixed data',
  module: 'ml',
  topic: 'sklearn',
  minutes: 7,
  pieces: [
    piece(
      'Different columns, different treatment',
      [
        P('Real tables mix kinds of columns. Numbers such as `age` should be **scaled**. Categories such as `city` must be **encoded** as numbers, because models cannot read text. One scaler for everything would be wrong.'),
        P('A **ColumnTransformer** applies a different transformer to each group of columns, and joins the results into one table for the model.'),
        TABLE(
          ['Column', 'Kind', 'Treatment'],
          ['age', 'number', 'StandardScaler'],
          ['income', 'number', 'StandardScaler'],
          ['city', 'category', 'OneHotEncoder'],
        ),
      ],
      mc(
        'q1',
        'A dataset has the columns `age` (number), `income` (number) and `city` (text). Why do you need a ColumnTransformer?',
        ['Numbers and categories need different preprocessing, and a ColumnTransformer applies the right one to each column.', 'It lets you scale the numeric columns and encode the text column, and then feeds everything to the model together.'],
        [
          ['A model cannot be trained on more than one column.', 'Models happily use many columns. The issue is that columns differ in kind.'],
          ['It makes the dataset larger.', 'It prepares columns. It does not add rows.'],
          ['It automatically finds the best model.', 'It only handles preprocessing, and does not choose models.'],
        ],
      ),
      { goDeeper: [CT] },
    ),
    piece(
      'One-hot encoding',
      [
        P('A category cannot just be turned into 1, 2, 3, because that would suggest an order that is not real ("Paris" is not "bigger" than "Oslo"). **One-hot encoding** instead makes one new column per category, holding 1 where the row has that category and 0 elsewhere.'),
      ],
      predict(
        'q2',
        'What does this print? (The categories are sorted alphabetically: `a`, then `b`.)',
        'from sklearn.preprocessing import OneHotEncoder\n\nenc = OneHotEncoder()\nout = enc.fit_transform([["a"], ["b"], ["a"]])\nprint(out.toarray().tolist())',
        ['[[1.0, 0.0], [0.0, 1.0], [1.0, 0.0]]', 'Column 1 means "is a" and column 2 means "is b". The first and third rows are a, so they get [1, 0]. The second row is b, so it gets [0, 1].'],
        [
          ['[[0], [1], [0]]', 'That would be a single column with numeric codes. One-hot creates one column per category.'],
          ['[[1.0, 0.0], [1.0, 0.0], [0.0, 1.0]]', 'The rows keep their original order: a, b, a.'],
          ['[[1.0], [2.0], [1.0]]', 'One-hot encoding uses 0s and 1s in separate columns, not numbered categories.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Building a ColumnTransformer',
      [
        P('You give `ColumnTransformer` a list of `(name, transformer, columns)` triples. Columns you do not mention are **dropped** by default, unless you set `remainder="passthrough"`.'),
        CODE('from sklearn.compose import ColumnTransformer\nfrom sklearn.preprocessing import StandardScaler, OneHotEncoder\n\nprep = ColumnTransformer([\n    ("num", StandardScaler(), ["age", "income"]),\n    ("cat", OneHotEncoder(), ["city"]),\n])'),
      ],
      mc(
        'q3',
        'A table has columns `age`, `income`, `city` and `notes`. The ColumnTransformer above lists only `age`, `income` and `city`. What happens to `notes`?',
        ['It is dropped, because unlisted columns are removed unless `remainder="passthrough"` is set.', 'By default, a ColumnTransformer keeps only the columns you ask it to transform.'],
        [
          ['It is passed through unchanged.', 'That only happens when you set `remainder="passthrough"`.'],
          ['It is scaled automatically.', 'Nothing is applied to columns you did not list.'],
          ['An error is raised.', 'Unlisted columns are simply dropped, with no error.'],
        ],
      ),
    ),
    piece(
      'New categories at prediction time',
      [
        P('After training, a new row may contain a category the encoder has **never seen**, such as a new city. By default the encoder raises an error, which would crash a live service. Setting `handle_unknown="ignore"` encodes an unseen category as all zeros instead.'),
        CODE('OneHotEncoder(handle_unknown="ignore")'),
      ],
      mc(
        'q4',
        'Your deployed model suddenly crashes on a customer from a city that was not in the training data. What setting avoids the crash?',
        ['`OneHotEncoder(handle_unknown="ignore")`, which encodes unseen categories as all zeros', 'The encoder no longer raises an error for new values, so the service keeps running.'],
        [
          ['Increase the number of trees.', 'Trees belong to a different model. The crash comes from the encoder.'],
          ['Remove the `city` column from the live request.', 'Then the model would receive different columns from the ones it was trained on.'],
          ['Retrain on the test set.', 'This leaks test data and does not handle future unseen values.'],
        ],
      ),
    ),
    piece(
      'Put it all into a pipeline',
      [
        P('The ColumnTransformer is the first step, and the model is the second. The result is a single estimator that accepts the raw table and handles everything.'),
      ],
      arrange(
        'q5',
        'Tap the lines in order to build the full model.',
        [
          [0, 'prep = ColumnTransformer(['],
          [1, '("num", StandardScaler(), ["age", "income"]),'],
          [1, '("cat", OneHotEncoder(), ["city"]),'],
          [0, '])'],
          [0, 'model = make_pipeline(prep, LogisticRegression())'],
          [0, 'model.fit(X_train, y_train)'],
        ],
        {
          alt: [[1, 3, 2, 4, 5, 6]],
          solution: 'prep = (  →  num  →  cat  →  ])  →  pipeline  →  fit',
          correct: 'Right. The two column groups can be listed in either order. The transformer is closed, wrapped in a pipeline with the model, and then fitted.',
          wrong: 'Not yet. Open the ColumnTransformer, list its parts, close it, then build the pipeline from it and fit that.',
        },
      ),
    ),
    piece(
      'A column name slip',
      [
        P('The column names you give must match the names in your table exactly, including capital letters. A mismatch raises an error when you fit.'),
      ],
      fixbug(
        'q6',
        'The table has the numeric columns `age` and `income`, but fitting fails with a "column not found" error. Find the line, then pick the fix.',
        [
          [0, 'prep = ColumnTransformer(['],
          [1, '("num", StandardScaler(), ["Age", "income"]),'],
          [1, '("cat", OneHotEncoder(), ["city"]),'],
          [0, '])'],
        ],
        2,
        '("num", StandardScaler(), ["age", "income"]),',
        [
          ['("num", OneHotEncoder(), ["Age", "income"]),', 'This still uses the wrong name `Age`, and one-hot encoding is for categories, not numbers.'],
          ['("num", StandardScaler(), "age, income"),', 'A single string is treated as one column name, not a list of two.'],
          ['("num", StandardScaler(), []),', 'An empty list would leave the numeric columns out entirely.'],
        ],
        {
          lineWhy: { 1: 'The opening line is fine.', 3: 'The categorical column is named correctly.', 4: 'The closing line is fine.' },
          correct: 'Column names are case-sensitive. The table has `age`, in lower case, so `"Age"` does not exist.',
        },
      ),
    ),
  ],
  summary: [
    'Numbers and categories need different preprocessing. A ColumnTransformer applies the right transformer to each group of columns.',
    'One-hot encoding turns a category into one 0/1 column per value, with no false ordering.',
    'Unlisted columns are dropped unless `remainder="passthrough"`. Use `handle_unknown="ignore"` so new categories do not crash a live model.',
    'Put the ColumnTransformer and the model in one pipeline, and keep column names exact.',
  ],
  goDeeper: [CT],
})
