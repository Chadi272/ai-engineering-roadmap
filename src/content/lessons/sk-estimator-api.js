import { CODE, NOTE, P, arrange, blank, lesson, mc, piece, predict, snippet } from '../kit.js'

const SK = { label: 'scikit-learn user guide', url: 'https://scikit-learn.org/stable/user_guide.html' }

export default lesson({
  id: 'sk-estimator-api',
  title: 'The fit and predict API',
  module: 'ml',
  topic: 'sklearn',
  minutes: 6,
  pieces: [
    piece(
      'One pattern for every model',
      [
        P('**scikit-learn** gives almost every model the same small interface. You create the model with its settings, **`fit`** it on training data so it learns, and **`predict`** on new data. An object like this is called an **estimator**.'),
        CODE('from sklearn.linear_model import LinearRegression\n\nmodel = LinearRegression()\nmodel.fit(X, y)\nmodel.predict(X_new)'),
      ],
      mc(
        'q1',
        'In scikit-learn, what does calling `model.fit(X, y)` do?',
        ['It trains the model on the data X with the known answers y.', '`fit` is the learning step: the model adjusts its internal values to match the examples.'],
        [
          ['It makes predictions for new data.', 'That is `predict`. `fit` only learns.'],
          ['It measures how accurate the model is.', 'Accuracy is measured with `score` or a metric after training.'],
          ['It downloads the dataset.', 'Data loading is a separate step. `fit` expects the data to be ready.'],
        ],
      ),
      { goDeeper: [SK] },
    ),
    piece(
      'X and y',
      [
        P('By convention, **`X`** holds the input features, with one row per example and one column per feature, and **`y`** holds the answer for each row. Even a single feature must be given as a 2D table, such as `[[1], [2], [3]]`.'),
      ],
      predict(
        'q2',
        'What does this print?',
        'from sklearn.linear_model import LinearRegression\n\nX = [[1], [2], [3]]\ny = [2, 4, 6]\nmodel = LinearRegression().fit(X, y)\nprint(round(model.predict([[4]])[0], 2))',
        ['8.0', 'The examples follow y = 2x exactly, so the model learns a slope of 2. For x = 4 it predicts 8.'],
        [
          ['6.0', '6 is the last known answer, for x = 3. The model extends the pattern to x = 4.'],
          ['4.0', 'The input is 4, but the model predicts the answer for it, which follows y = 2x.'],
          ['An error, because 4 is not in the data', 'A model can predict for inputs it has never seen. That is the point of training.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'What the model learned',
      [
        P('After `fit`, the learned values are stored as attributes whose names end with an **underscore**, such as `coef_` (the slopes) and `intercept_`. The trailing underscore is a scikit-learn convention that means "set during fitting".'),
      ],
      snippet(
        'q3',
        'The fitted model is called `model`. Write the expression for the learned slopes (the coefficients).',
        {
          placeholder: 'model. ...',
          accept: ['model.coef_'],
          hint: 'It is an attribute that ends with an underscore.',
          near: [[/^model\.coef$/, 'Learned values end with an underscore, so the attribute is `coef_`.']],
          correct: 'Yes. For a model fitted on y = 2x, `model.coef_` is an array holding the slope, about [2.].',
          wrong: 'Not quite. The attribute is named after the coefficients, with a trailing underscore.',
          verify: [{ py: 'from sklearn.linear_model import LinearRegression\nmodel = LinearRegression().fit([[1], [2], [3]], [2, 4, 6])\nprint(round(float(model.coef_[0]), 2))', expect: '2.0' }],
        },
      ),
    ),
    piece(
      'Settings versus learned values',
      [
        P('Settings you choose before training are called **hyperparameters**. They go in the constructor, such as `LogisticRegression(C=0.5)`. Values the model works out from the data are **parameters**, and they appear after `fit` with a trailing underscore.'),
      ],
      blank(
        'q4',
        'Fill the blank so the model learns from the data.',
        'model = LinearRegression()\nmodel.___(X, y)',
        ['fit'],
        'Yes. `fit` is the training step, and it returns the model itself, which is why `LinearRegression().fit(X, y)` works as a one-liner.',
        'The method that learns from examples is named for what the model does: it is made to "fit" the data.',
      ),
    ),
    piece(
      'The usual order',
      [
        P('The steps always come in the same order. You cannot predict before you fit: scikit-learn raises a `NotFittedError`, because the model has not learned anything yet.'),
      ],
      arrange(
        'q5',
        'Tap the lines in the right order.',
        [
          [0, 'from sklearn.linear_model import LinearRegression'],
          [0, 'model = LinearRegression()'],
          [0, 'model.fit(X_train, y_train)'],
          [0, 'predictions = model.predict(X_test)'],
        ],
        {
          solution: 'import  →  create  →  fit  →  predict',
          correct: 'Right. Import and create the model, train it with `fit`, and only then use it to predict.',
          wrong: 'Not yet. The model must exist before it is fitted, and it must be fitted before it can predict.',
        },
      ),
    ),
    piece(
      'Why one interface helps',
      [
        P('Because every estimator offers `fit` and `predict`, you can swap models by changing one line, and compare them fairly. The surrounding code stays the same.'),
        NOTE('Transformers, such as scalers, use a similar pair: `fit` to learn from data, and `transform` to apply what was learned.'),
      ],
      mc(
        'q6',
        'You want to try a random forest instead of linear regression. What is the main change needed in your code?',
        ['Swap the line that creates the model. The `fit` and `predict` calls stay the same.', 'The shared interface means the surrounding code does not need to change, so comparing models is quick.'],
        [
          ['Rewrite the whole training loop from scratch.', 'scikit-learn hides the training details. You only change the model object.'],
          ['Convert the data to a different file format.', 'The same X and y work with all models, as long as they suit the model type.'],
          ['Nothing: scikit-learn picks the best model for you.', 'You choose the model. scikit-learn does not choose it automatically.'],
        ],
      ),
    ),
  ],
  summary: [
    'Every scikit-learn estimator is created with its settings, trained with `fit(X, y)` and used with `predict(X_new)`.',
    '`X` is a 2D table of features (rows are examples) and `y` holds the answers.',
    'Values learned during `fit` end in an underscore, such as `coef_`. Settings you choose go in the constructor.',
    'The shared interface lets you swap models by changing one line.',
  ],
  goDeeper: [SK, { label: 'scikit-learn: getting started', url: 'https://scikit-learn.org/stable/getting_started.html' }],
})
