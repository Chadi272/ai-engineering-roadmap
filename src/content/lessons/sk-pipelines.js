import { CODE, NOTE, P, arrange, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const PIPE = { label: 'scikit-learn: pipelines and composite estimators', url: 'https://scikit-learn.org/stable/modules/compose.html' }

export default lesson({
  id: 'sk-pipelines',
  title: 'Pipelines and preprocessing',
  module: 'ml',
  topic: 'sklearn',
  minutes: 7,
  pieces: [
    piece(
      'Scaling features',
      [
        P('Many models work better when features are on a similar scale. A feature in the thousands (income) can drown out one between 0 and 1. A **StandardScaler** subtracts each feature\'s mean and divides by its spread, so every feature ends up centred on 0.'),
        P('A scaler is a **transformer**: `fit` learns the mean and spread, and `transform` applies them.'),
      ],
      predict(
        'q1',
        'What does this print?',
        'from sklearn.preprocessing import StandardScaler\n\nscaled = StandardScaler().fit_transform([[1], [2], [3]])\nprint(scaled.round(3).tolist())',
        ['[[-1.225], [0.0], [1.225]]', 'The mean is 2 and the spread is about 0.816, so 1 becomes about -1.225, 2 becomes 0 and 3 becomes about 1.225. The values are now centred on zero.'],
        [
          ['[[1.0], [2.0], [3.0]]', 'The scaler changes the values. They are shifted to a mean of 0.'],
          ['[[0.0], [0.5], [1.0]]', 'That would be min-max scaling to the range 0 to 1. A standard scaler centres on 0.'],
          ['[[-1.0], [0.0], [1.0]]', 'The spread is about 0.816, not 1, so the outer values are a little beyond ±1.'],
        ],
        { py: true },
      ),
      { goDeeper: [PIPE] },
    ),
    piece(
      'The leakage trap with scalers',
      [
        P('A scaler learns from data, so the rule from the earlier lesson applies: **fit it on the training data only**, then use `transform` on the test data. Calling `fit_transform` on the test set would let the test data decide its own scaling.'),
      ],
      fixbug(
        'q2',
        'The test features are scaled in a way that leaks information from the test set. Find the line, then pick the fix.',
        [
          [0, 'scaler = StandardScaler()'],
          [0, 'X_train_s = scaler.fit_transform(X_train)'],
          [0, 'X_test_s = scaler.fit_transform(X_test)'],
        ],
        3,
        'X_test_s = scaler.transform(X_test)',
        [
          ['X_test_s = scaler.fit(X_test)', '`fit` returns the scaler itself, not scaled data, and it would still learn from the test set.'],
          ['X_test_s = X_test', 'This skips scaling, so the model would see unscaled test data while it trained on scaled data.'],
          ['X_test_s = StandardScaler().fit_transform(X_test)', 'A new scaler fitted on the test set is the same mistake: the test data decides its own scaling.'],
        ],
        {
          lineWhy: { 1: 'Creating the scaler is fine.', 2: 'Fitting on the training data is exactly right.' },
          correct: 'Fit on the training set, and only transform the test set. Then the test data is scaled with the training data\'s mean and spread, just as real new data will be.',
        },
      ),
    ),
    piece(
      'Pipelines',
      [
        P('Doing this by hand every time is error-prone. A **Pipeline** chains steps, preprocessing and then a model, into a single estimator. When you call `fit` on the pipeline, each step is fitted in order on the training data. When you call `predict`, the data flows through all the steps.'),
        CODE('from sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.linear_model import LogisticRegression\n\nmodel = make_pipeline(StandardScaler(), LogisticRegression())\nmodel.fit(X_train, y_train)\nmodel.predict(X_test)'),
      ],
      snippet(
        'q3',
        'Write the expression that builds a pipeline with a `StandardScaler()` followed by a `LogisticRegression()`, using `make_pipeline`.',
        {
          placeholder: 'make_pipeline(...)',
          accept: ['make_pipeline(StandardScaler(), LogisticRegression())'],
          hint: '`make_pipeline` takes the steps in order, separated by commas.',
          near: [[/^make_pipeline\(LogisticRegression\(\),StandardScaler\(\)\)$/, 'The steps run in the order you list them. The scaler must come first, so the model receives scaled data.']],
          correct: 'Yes. The scaler runs first, and its output feeds the model.',
          wrong: 'Not quite. Pass the scaler first and the model second to `make_pipeline`.',
        },
      ),
    ),
    piece(
      'What a pipeline protects you from',
      [
        P('A pipeline makes the right thing automatic. When you put it inside **cross-validation**, the scaler is re-fitted on each training fold, so the validation fold never leaks. You cannot forget to apply the same preprocessing at prediction time either, because it is part of the model.'),
      ],
      mc(
        'q4',
        'What is the main benefit of wrapping scaling and a model in one pipeline?',
        ['Preprocessing is fitted only on training data and applied identically at prediction time, automatically', 'The pipeline enforces the correct order and prevents leakage, so there are fewer places to make a mistake.'],
        [
          ['It makes the model more accurate by itself.', 'It does not change the model. It makes the workflow safer.'],
          ['It removes the need for training data.', 'A pipeline still needs training data to fit its steps.'],
          ['It makes the data smaller.', 'Pipelines organise steps. They do not shrink data.'],
        ],
      ),
    ),
    piece(
      'Reading the steps',
      [
        P('Each step in a pipeline has a name, and you can reach it afterwards. `make_pipeline` names steps automatically from their class names, in lower case: `standardscaler` and `logisticregression`.'),
        CODE('model.named_steps["standardscaler"].mean_   # the learned means'),
      ],
      predict(
        'q5',
        'What does this print?',
        'from sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.linear_model import LogisticRegression\n\nmodel = make_pipeline(StandardScaler(), LogisticRegression())\nprint(list(model.named_steps))',
        ["['standardscaler', 'logisticregression']", '`make_pipeline` names each step after its class, in lower case, and keeps them in the order you gave.'],
        [
          ["['scaler', 'model']", 'Those are names you would have to choose yourself with `Pipeline`. `make_pipeline` generates them from the class names.'],
          ["['StandardScaler', 'LogisticRegression']", 'The generated names are lower case.'],
          ["['logisticregression', 'standardscaler']", 'Steps stay in the order they were given: scaler first.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Build a pipeline step by step',
      [
        P('Here is the full workflow with a pipeline. Notice how few lines it takes, and that scaling needs no separate code.'),
      ],
      arrange(
        'q6',
        'Tap the lines in order to split the data, build a scaled model and train it.',
        [
          [0, 'X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=0)'],
          [0, 'model = make_pipeline(StandardScaler(), LogisticRegression())'],
          [0, 'model.fit(X_train, y_train)'],
          [0, 'score = model.score(X_test, y_test)'],
        ],
        {
          solution: 'split  →  pipeline  →  fit  →  score',
          correct: 'Right. Split first, build the pipeline, fit it on the training data, then score it on the held-out test data.',
          wrong: 'Not yet. Splitting comes first, so the test data stays unseen. The model must be fitted before it can be scored.',
        },
      ),
    ),
  ],
  summary: [
    'A `StandardScaler` centres each feature on 0 and scales its spread. It is a transformer with `fit` and `transform`.',
    'Fit scalers on the training data only, and `transform` the test data.',
    'A `Pipeline` (or `make_pipeline`) chains preprocessing and a model into one estimator that is fitted and used as one.',
    'Pipelines prevent leakage and make sure prediction uses exactly the same preprocessing as training.',
  ],
  goDeeper: [PIPE],
})
