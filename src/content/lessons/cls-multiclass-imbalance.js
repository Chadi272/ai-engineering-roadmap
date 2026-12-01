import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const IMB = { label: 'scikit-learn: class_weight and imbalanced data', url: 'https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LogisticRegression.html' }
const ESL = { label: 'The Elements of Statistical Learning (PDF in your folder)', local: '02_Machine_Learning/pdfs/The_Elements_of_Statistical_Learning.pdf' }

export default lesson({
  id: 'cls-multiclass-imbalance',
  title: 'Multiclass problems and imbalanced classes',
  module: 'ml',
  topic: 'regression-classification',
  minutes: 7,
  pieces: [
    piece(
      'More than two classes',
      [
        P('Many problems have **several** classes: which of ten digits is in the image, which of five support categories a ticket belongs to. Binary classifiers can be extended in two common ways.'),
        TABLE(
          ['Strategy', 'How it works'],
          ['**One-vs-rest**', 'Train one classifier per class ("this class or not"), and pick the one that is most confident'],
          ['**Softmax** (multinomial)', 'Produce a probability for every class at once, adding up to 1'],
        ),
        P('scikit-learn handles this for you: `LogisticRegression` accepts any number of classes, and `predict_proba` returns one probability per class.'),
      ],
      mc(
        'q1',
        'A model classifies support tickets into 5 categories. What does `predict_proba` return for one ticket?',
        ['Five probabilities, one per category, adding up to 1', 'A multiclass model spreads one unit of probability across the classes, and the largest is usually the predicted class.'],
        [
          ['A single probability for "is it urgent or not"', 'With 5 classes, there is a probability for each one, not a yes/no.'],
          ['Five numbers that can each be any size', 'Probabilities lie between 0 and 1 and sum to 1.'],
          ['The name of the predicted category only', 'That is what `predict` returns. `predict_proba` gives the probabilities.'],
        ],
      ),
      { goDeeper: [ESL] },
    ),
    piece(
      'The accuracy trap',
      [
        P('When one class is **rare**, plain accuracy can be badly misleading. Suppose only 5 transactions in 100 are fraud. A "model" that always says "not fraud" is right 95% of the time, and catches **no** fraud.'),
      ],
      predict(
        'q2',
        'There are 95 normal transactions and 5 fraudulent ones. A model that always predicts "normal" is evaluated on them. What does this print?',
        'normal, fraud = 95, 5\naccuracy = normal / (normal + fraud)\nprint(accuracy)',
        ['0.95', 'It is right on all 95 normal cases and wrong on all 5 fraud cases, so its accuracy is 95 out of 100, even though it is useless for finding fraud.'],
        [
          ['0.05', 'That is the share of fraud. Predicting "normal" is correct for the other 95%.'],
          ['0.5', 'The classes are very unbalanced, so a model that always picks the majority is right most of the time.'],
          ['1.0', 'It gets all 5 fraud cases wrong, so it is not perfect.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Better questions to ask',
      [
        P('For imbalanced problems, ask how well the model finds the **rare class**. **Recall** is the share of real positives it catches. **Precision** is the share of its alarms that are real. You will study them in detail in the evaluation topic.'),
        NOTE('A baseline that always predicts the majority class is useful: if your model\'s accuracy barely beats it, the model has learned little.'),
      ],
      mc(
        'q3',
        'A fraud model has 99% accuracy on data where 99% of transactions are honest. What should you check before celebrating?',
        ['How many of the real fraud cases it actually catches (recall)', 'High accuracy is easy when one class dominates. Recall on the rare class shows whether the model finds what it is for.'],
        [
          ['Nothing: 99% is excellent', 'A model that never flags anything would also score 99%.'],
          ['How many honest transactions there are', 'You already know that. The question is about the rare class.'],
          ['The colour of the report', 'Presentation has nothing to do with whether the model works.'],
        ],
      ),
    ),
    piece(
      'Telling the model that rare cases matter',
      [
        P('During training, a rare class contributes little to the loss, so the model can ignore it. **Class weights** fix this by making each rare example count **more**. In scikit-learn, `class_weight="balanced"` sets the weights automatically, in inverse proportion to class frequency.'),
        CODE('LogisticRegression(class_weight="balanced")'),
      ],
      snippet(
        'q4',
        'Write the expression that creates a logistic regression that automatically weights classes in inverse proportion to their frequency.',
        {
          placeholder: 'LogisticRegression(...)',
          accept: ['LogisticRegression(class_weight="balanced")', "LogisticRegression(class_weight='balanced')"],
          hint: 'The setting is called `class_weight`, and the automatic option is the word "balanced".',
          near: [[/^LogisticRegression\(\)$/, 'The default treats every example equally, so the rare class is easy to ignore. Add `class_weight` to counter that.']],
          correct: 'Yes. A mistake on a rare example now costs more, so the model pays attention to it.',
          wrong: 'Not quite. Pass `class_weight="balanced"` to `LogisticRegression`.',
          verify: [{ py: 'from sklearn.linear_model import LogisticRegression\nprint(LogisticRegression(class_weight="balanced").class_weight)', expect: 'balanced' }],
        },
      ),
    ),
    piece(
      'Resampling',
      [
        P('Another option is to change the data. **Oversampling** repeats (or synthesises) examples of the rare class. **Undersampling** throws away some examples of the common class. Both rebalance the training set. Resample **only the training data**, never the test set, so that the test set still reflects the real world.'),
      ],
      mc(
        'q5',
        'You oversample the rare class, then split into train and test sets. The test score looks great. What went wrong?',
        ['Copies of the same example ended up in both sets, so the model was tested on data it had already seen.', 'Resampling before splitting leaks duplicates across the split. Split first, then resample the training set only.'],
        [
          ['Oversampling always gives perfect scores', 'It does not. The leak from duplicated examples is what inflates the score.'],
          ['The test set was too large', 'Its size is not the issue. Its contents overlap with the training data.'],
          ['Nothing: this is the correct order', 'The correct order is to split first, and then resample only the training set.'],
        ],
      ),
    ),
    piece(
      'The threshold is another lever',
      [
        P('A model trained on imbalanced data often gives the rare class low probabilities, so the default 0.5 threshold rarely flags it. You can lower the threshold for the rare class, which raises recall at the cost of more false alarms. Pick it using **validation data** and the real costs of each kind of mistake.'),
        TABLE(
          ['Lever', 'Changes'],
          ['Class weights', 'What the model learns'],
          ['Resampling', 'The data the model sees'],
          ['Threshold', 'How probabilities become decisions'],
        ),
      ],
      mc(
        'q6',
        'Your fraud model rarely produces a probability above 0.5, even for real fraud, because fraud is so rare. What can you adjust without retraining?',
        ['The decision threshold, for example flagging anything above 0.1', 'The model\'s probabilities are not wrong, they are just low. A lower threshold turns more of them into alarms.'],
        [
          ['The size of the test set', 'The test set does not change how the model makes decisions.'],
          ['The number of rows in the training file', 'That would need retraining, and does not directly address the threshold.'],
          ['The name of the model file', 'Names have no effect on predictions.'],
        ],
      ),
    ),
  ],
  summary: [
    'Multiclass models give one probability per class. LogisticRegression handles any number of classes.',
    'On imbalanced data, accuracy is misleading: a model that always predicts the majority class scores very high and catches nothing.',
    'Use `class_weight="balanced"` or resampling (on the training data only) to make rare cases matter.',
    'Tune the decision threshold on validation data, and judge the model by how it handles the rare class.',
  ],
  goDeeper: [IMB, ESL],
})
