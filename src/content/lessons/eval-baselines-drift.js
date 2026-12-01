import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const SK = { label: 'scikit-learn: probability calibration', url: 'https://scikit-learn.org/stable/modules/calibration.html' }
const DUMMY = { label: 'scikit-learn: dummy estimators (baselines)', url: 'https://scikit-learn.org/stable/modules/model_evaluation.html#dummy-estimators' }

export default lesson({
  id: 'eval-baselines-drift',
  title: 'Baselines, calibration and drift',
  module: 'ml',
  topic: 'model-evaluation',
  minutes: 7,
  pieces: [
    piece(
      'Always compare with a baseline',
      [
        P('A score means little on its own. Is 85% accuracy good? It depends entirely on the problem. A **baseline** is a very simple predictor that gives the number your model must beat. For classification, the usual baseline is "always predict the most common class". For regression, it is "always predict the mean".'),
        CODE('from sklearn.dummy import DummyClassifier\n\nbaseline = DummyClassifier(strategy="most_frequent")'),
      ],
      predict(
        'q1',
        'In a dataset, 90% of customers stay and 10% leave. A model has an accuracy of 91%. What does this print for the baseline of always predicting "stay"?',
        'stay, leave = 900, 100\nbaseline = stay / (stay + leave)\nprint(baseline)',
        ['0.9', 'Always predicting "stay" is right for 900 of 1,000 customers. The model\'s 91% is barely better than that 90% baseline, so it has learned very little.'],
        [
          ['0.1', 'That is the share who leave. The baseline predicts the majority class, which is right 90% of the time.'],
          ['0.91', 'That is the model\'s accuracy. The baseline is the simple always-"stay" strategy.'],
          ['0.5', 'The classes are very unbalanced, not 50/50.'],
        ],
        { py: true },
      ),
      { goDeeper: [DUMMY] },
    ),
    piece(
      'Writing a baseline',
      [
        P('In scikit-learn, `DummyClassifier` gives you baselines with the same `fit` and `predict` interface as any model, so comparing is easy.'),
      ],
      snippet(
        'q2',
        'Write the expression that creates a baseline classifier that always predicts the most frequent class.',
        {
          placeholder: 'DummyClassifier(...)',
          accept: ['DummyClassifier(strategy="most_frequent")', "DummyClassifier(strategy='most_frequent')"],
          hint: 'The setting is called `strategy`, and its value names the rule.',
          near: [[/^DummyClassifier\(\)$/, 'The default strategy is not always the most frequent class. State it with `strategy="most_frequent"`.']],
          correct: 'Yes. If your real model barely beats this, it is not adding much value.',
          wrong: 'Not quite. Pass `strategy="most_frequent"` to `DummyClassifier`.',
          verify: [{ py: 'from sklearn.dummy import DummyClassifier\nm = DummyClassifier(strategy="most_frequent").fit([[0], [1], [2]], ["a", "a", "b"])\nprint(m.predict([[9]])[0])', expect: 'a' }],
        },
      ),
    ),
    piece(
      'Calibration: do the probabilities mean what they say?',
      [
        P('A model that says "80% likely" should be right about 80 times in 100. When that holds, it is **calibrated**. Many models, especially tree ensembles and boosted models, produce scores that rank well but are not true probabilities. If you use the number to make decisions (pricing, risk, triage), calibration matters.'),
      ],
      predict(
        'q3',
        'Ten cases were each given a predicted probability of 0.8, and 5 of them were actually positive. What does this print for the real hit rate?',
        'predicted_probability = 0.8\ncases, positives = 10, 5\nprint(positives / cases)',
        ['0.5', 'Only half of the cases the model called "80% likely" came true, so the model is over-confident: it says 80% when the reality is 50%.'],
        [
          ['0.8', 'That is what the model claimed. The real hit rate is the observed share of positives, 5 out of 10.'],
          ['0.2', 'That is 1 minus 0.8. The observed rate is 5 out of 10.'],
          ['5.0', 'That is the count of positives. The rate is the count divided by the number of cases.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Fixing calibration',
      [
        P('A calibration check groups predictions into bins and compares the average predicted probability with the actual fraction of positives in each bin (a **reliability diagram**). If they disagree, you can correct it: scikit-learn\'s `CalibratedClassifierCV` fits a small mapping from scores to honest probabilities, using held-out data.'),
        NOTE('Calibrate on data the model was not trained on, or the correction will be over-optimistic.'),
      ],
      mc(
        'q4',
        'A boosted model ranks cases very well (high AUC), but when it says "70%", only about 40% of those cases are positive. What should you do before using its numbers as probabilities?',
        ['Calibrate it on held-out data, for example with `CalibratedClassifierCV`', 'Ranking quality and calibration are different. A calibration step maps the scores to honest probabilities.'],
        [
          ['Nothing: a high AUC guarantees good probabilities', 'AUC measures ranking only. It says nothing about whether 70% means 70%.'],
          ['Retrain with fewer rows', 'Fewer rows would not fix over-confident probabilities.'],
          ['Round all probabilities to 1', 'That would make the model even more over-confident.'],
        ],
      ),
      { goDeeper: [SK] },
    ),
    piece(
      'Drift: the world changes',
      [
        P('A model is trained on **past** data and used on **future** data. If the world changes, performance quietly decays. This is **drift**.'),
        TABLE(
          ['Kind', 'What changes', 'Example'],
          ['**Data drift** (covariate shift)', 'The inputs look different', 'A new product line brings customers unlike the training ones'],
          ['**Concept drift**', 'The relationship between inputs and answer changes', 'A new law changes who defaults on loans'],
        ),
      ],
      mc(
        'q5',
        'A fraud model was trained two years ago. Fraudsters have since changed their tricks, so the same transaction features now mean something different. Which problem is this?',
        ['Concept drift: the relationship between the features and fraud has changed', 'The inputs may look similar, but what they predict has shifted, so the old patterns no longer apply.'],
        [
          ['Data leakage', 'Leakage is about information that is unavailable at prediction time. This is a change over time.'],
          ['Overfitting to the test set', 'The model did well at launch. The world then changed.'],
          ['A bug in scikit-learn', 'The library works as designed. The world is what moved.'],
        ],
      ),
    ),
    piece(
      'Noticing drift',
      [
        P('You cannot see drift by looking at the model, so you must **monitor** it. Compare the **distribution of recent inputs** with the training data (for example average values and category shares), watch the **distribution of predictions**, and track **real outcomes** once they become known. When quality drops or inputs shift, investigate and **retrain** on recent data.'),
        NOTE('Monitoring is not optional for a deployed model. You will see it again in the deployment and monitoring lessons.'),
      ],
      mc(
        'q6',
        'Six months after launch, the average value of a key input has shifted by a large amount compared with the training data. What does that suggest?',
        ['Possible data drift: check whether performance has dropped, and consider retraining on recent data', 'An input that no longer looks like the training data is an early warning that the model may be less reliable.'],
        [
          ['Nothing: input distributions never change', 'They change often in real systems, which is why monitoring exists.'],
          ['The model has become more accurate', 'A shift does not improve accuracy. It signals risk.'],
          ['The model should be deleted immediately', 'First investigate. The shift may or may not hurt performance, and retraining may fix it.'],
        ],
      ),
    ),
  ],
  summary: [
    'Always compare with a baseline, such as always predicting the most common class. A score only means something relative to it.',
    'A calibrated model\'s "80%" comes true about 80% of the time. Ranking quality and calibration are different things.',
    'Drift: the world changes. Data drift changes the inputs, and concept drift changes the relationship to the answer.',
    'Monitor inputs, predictions and real outcomes, and retrain when quality drops.',
  ],
  goDeeper: [DUMMY, SK],
})
