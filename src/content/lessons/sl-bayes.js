import { CODE, NOTE, P, TABLE, blank, lesson, mc, piece, predict } from '../kit.js'

const THINKBAYES = { label: 'Think Bayes 2e (online book)', url: 'https://greenteapress.com/wp/think-bayes/' }

export default lesson({
  id: 'sl-bayes',
  title: "Bayes' rule",
  module: 'foundation',
  topic: 'stats-la',
  minutes: 7,
  pieces: [
    piece(
      'Updating a belief',
      [
        P('**Bayes\' rule** tells you how to update the probability of something when you see new evidence. You start with a **prior** (what you believed before), see the evidence, and end with a **posterior** (what you believe now).'),
        CODE('P(A | B) = P(B | A) × P(A) / P(B)'),
        P('In words: the chance of A given the evidence equals how likely the evidence is if A is true, times how likely A was to begin with, divided by how common the evidence is overall.'),
      ],
      mc(
        'q1',
        'In Bayes\' rule, what is the "prior"?',
        ['What you believed about the chance of A before seeing the new evidence.', 'The prior is the starting probability. The evidence then updates it into the posterior.'],
        [
          ['The probability after seeing the evidence.', 'That is the posterior, the updated belief.'],
          ['The evidence itself.', 'The evidence is the new information, such as a test result.'],
          ['The number of times an event occurred.', 'A count may help estimate a prior, but the prior itself is a probability.'],
        ],
      ),
      { goDeeper: [THINKBAYES] },
    ),
    piece(
      'A medical test',
      [
        P('A disease affects 1% of people. A test catches it 90% of the time (**sensitivity**), and wrongly flags 5% of healthy people (**false positive rate**). You test positive. How likely is it that you really have the disease?'),
        TABLE(
          ['Quantity', 'Value'],
          ['P(disease) the prior', '0.01'],
          ['P(positive | disease)', '0.90'],
          ['P(positive | healthy)', '0.05'],
        ),
        P('The overall chance of a positive result adds up both ways it can happen: sick and detected, plus healthy and flagged by mistake.'),
      ],
      predict(
        'q2',
        'What does this print for the chance of disease given a positive test?',
        'p = 0.01       # prior\nsens = 0.90    # P(positive | disease)\nfp = 0.05      # P(positive | healthy)\n\nprint(round(sens * p / (sens * p + fp * (1 - p)), 3))',
        ['0.154', 'True positives: 0.9 × 0.01 = 0.009. False positives: 0.05 × 0.99 = 0.0495. Out of 0.0585 positive results, only 0.009 are real, which is about 15.4%.'],
        [
          ['0.9', 'That is the test\'s sensitivity, the chance of a positive result if you are sick. The question reverses it: the chance you are sick given a positive result.'],
          ['0.95', 'A test that is usually right does not make a positive result usually right when the disease is rare.'],
          ['0.01', 'That is the prior. The positive test raises it a lot, to about 15%.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'The base-rate trap',
      [
        P('The result surprises most people: a positive result from a fairly accurate test means only about a 15% chance of disease. The reason is the **base rate**. The disease is rare, so healthy people vastly outnumber sick ones, and even a small false-positive rate produces many more false alarms than true cases.'),
        NOTE('Ignoring the base rate is one of the most common mistakes in reasoning about probabilities, in medicine, security alerts and fraud detection alike.'),
      ],
      mc(
        'q3',
        'A fraud detector flags 2% of honest transactions by mistake and catches 95% of real fraud. Only 0.1% of transactions are fraud. Most of the flagged transactions will be:',
        ['Honest ones, because honest transactions are so much more common.', 'Out of 10,000 transactions, about 10 are fraud (about 9–10 caught) but about 200 honest ones are flagged. The false alarms dominate.'],
        [
          ['Fraud, because the detector is 95% accurate.', 'Accuracy on fraud is not the same as how many flags are fraud. The base rate of fraud is tiny.'],
          ['Exactly half fraud and half honest.', 'The numbers would only balance by coincidence. Here honest flags far outnumber real fraud.'],
          ['Impossible to say anything.', 'You can compute it, as in the medical example, from the base rate and error rates.'],
        ],
      ),
    ),
    piece(
      'Filling in the rule',
      [
        P('Reading the rule slowly makes it easier to remember. The posterior is proportional to **likelihood × prior**. The division by `P(B)` just rescales the answer so that all possibilities add up to 1.'),
      ],
      blank(
        'q4',
        'Fill the blank to complete Bayes\' rule.',
        'P(A | B) = P(B | A) × ___ / P(B)',
        ['P(A)'],
        'Yes. `P(A)` is the prior: how likely A was before seeing B.',
        'The missing term is the probability of A on its own, before any evidence. It is the prior.',
      ),
    ),
    piece(
      'More evidence, updated again',
      [
        P('You can apply the rule repeatedly. Today\'s **posterior** becomes tomorrow\'s **prior** when new evidence arrives. A second independent positive test would push the 15% up much further.'),
      ],
      predict(
        'q5',
        'After the first positive test, the chance of disease is about 0.154. A second, independent, positive test arrives. What does this print, using the new prior?',
        'p = 0.154     # new prior, after test 1\nsens = 0.90\nfp = 0.05\n\nprint(round(sens * p / (sens * p + fp * (1 - p)), 3))',
        ['0.766', 'With the prior at 0.154: true positives 0.9 × 0.154 = 0.1386, false positives 0.05 × 0.846 = 0.0423. So 0.1386 ÷ 0.1809 is about 0.766.'],
        [
          ['0.154', 'That is the prior before the second test. New evidence changes it.'],
          ['0.9', 'A second test does not jump straight to its sensitivity. It updates the current belief.'],
          ['0.308', 'Probabilities do not simply double. The update follows Bayes\' rule.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Where Bayes shows up in AI',
      [
        P('Bayes\' rule is behind the **Naive Bayes** classifier, used for spam filtering: it combines the prior chance of spam with how likely each word is in spam versus normal mail. It also underlies Bayesian optimisation, probabilistic models and the idea of updating a model as new data arrives.'),
      ],
      mc(
        'q6',
        'A spam filter starts out believing 40% of mail is spam, then sees the word "free", which is common in spam. How does the filter use this?',
        ['It raises its estimate that this email is spam, by Bayes\' rule.', 'The evidence "free" is more likely under spam than under normal mail, so the posterior is higher than the 40% prior.'],
        [
          ['It ignores the word because the prior already decides.', 'The whole point is to update the prior with evidence.'],
          ['It sets the chance of spam to exactly 100%.', 'One word rarely settles it. The estimate rises, but stays below certainty.'],
          ['It lowers the estimate, since "free" is a nice word.', 'The word is more common in spam, so it points toward spam, not away from it.'],
        ],
      ),
    ),
  ],
  summary: [
    "Bayes' rule updates a prior belief with new evidence into a posterior: P(A | B) = P(B | A) × P(A) / P(B).",
    'When a condition is rare, even a good test gives mostly false alarms. This is the base-rate effect.',
    "Today's posterior becomes tomorrow's prior when more evidence arrives.",
    'Naive Bayes spam filters apply the same rule, word by word.',
  ],
  goDeeper: [THINKBAYES, { label: 'Mathematics for Machine Learning (PDF in your folder)', local: '01_Foundation/pdfs/Mathematics_for_Machine_Learning.pdf' }],
})
