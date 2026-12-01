import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const ESL = { label: 'The Elements of Statistical Learning, chapter 9: additive models and trees (PDF in your folder)', local: '02_Machine_Learning/pdfs/The_Elements_of_Statistical_Learning.pdf' }
const SK = { label: 'scikit-learn: decision trees', url: 'https://scikit-learn.org/stable/modules/tree.html' }

export default lesson({
  id: 'tree-splits',
  title: 'How a decision tree splits',
  module: 'ml',
  topic: 'trees-forests',
  minutes: 6,
  pieces: [
    piece(
      'A tree of questions',
      [
        P('A **decision tree** makes a prediction by asking a chain of simple questions about the features, each with a yes/no answer, like a game of twenty questions. Each answer leads to another question, until it reaches a **leaf**, which holds the prediction.'),
        FLOW(['Is income > 40,000?'], ['Yes: has the person missed a payment?'], ['No: approve'], ['Yes: decline']),
      ],
      mc(
        'q1',
        'How does a decision tree turn an example into a prediction?',
        ['It follows a path of yes/no questions about the features down to a leaf, which gives the answer.', 'Each question narrows down the group the example belongs to, until a leaf holds the prediction.'],
        [
          ['It computes a weighted sum of all the features.', 'That describes a linear model. A tree asks a sequence of questions.'],
          ['It looks for the closest stored example.', 'That is how k-nearest neighbours works.'],
          ['It multiplies matrices of weights.', 'That describes a neural network layer.'],
        ],
      ),
      { goDeeper: [ESL, SK] },
    ),
    piece(
      'Reading a tree as code',
      [
        P('A tree is nothing more than nested `if` statements. Reading one is just following the branches.'),
        CODE('def decide(income, missed):\n    if income > 40000:\n        if missed:\n            return "decline"\n        return "approve"\n    return "decline"'),
      ],
      predict(
        'q2',
        'What does this print?',
        'def decide(income, missed):\n    if income > 40000:\n        if missed:\n            return "decline"\n        return "approve"\n    return "decline"\n\nprint(decide(55000, False), decide(55000, True), decide(20000, False))',
        ['approve decline decline', 'The first person earns over 40,000 and has missed no payments, so they are approved. The second earns enough but has missed a payment, so is declined. The third earns too little and is declined.'],
        [
          ['approve approve decline', 'The second person has missed a payment, which sends them down the "decline" branch.'],
          ['decline decline decline', 'The first person passes both questions, so reaches the "approve" leaf.'],
          ['approve decline approve', 'The third person fails the first question, so goes straight to "decline".'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Where do the questions come from?',
      [
        P('The tree is **learned**. At each step it tries many possible questions of the form "is feature X below value T?", and keeps the one that **separates the classes best**. It then repeats the process on each resulting group, until a stopping rule is met.'),
        P('For a numeric feature, the candidate thresholds are the **midpoints between neighbouring sorted values**.'),
      ],
      predict(
        'q3',
        'The sorted values of a feature are [1, 2, 10, 11], with labels a, a, b, b. The best split is between the 2 and the 10. What threshold does the tree pick? What does this print?',
        'print((2 + 10) / 2)',
        ['6.0', 'The midpoint between 2 and 10 is 6. "Is the value below 6?" sends the two a-examples left and the two b-examples right.'],
        [
          ['2.0', 'The threshold sits between the two values, at their midpoint.'],
          ['10.0', 'The threshold lies halfway between 2 and 10, not at the larger value.'],
          ['12.0', '12 is the sum, before dividing by 2.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'No scaling needed',
      [
        P('Because a tree only asks "is the value above or below a threshold?", only the **order** of the values matters, not their size. Trees do not need feature scaling, are unaffected by monotonic transformations such as taking a logarithm, and cope with mixed feature ranges without fuss.'),
        NOTE('This is a major practical advantage over kNN, SVMs and linear models, which are sensitive to scale.'),
      ],
      mc(
        'q4',
        'You have one feature in the range 0 to 1 and another in the millions. Which model is least affected by the difference in scale?',
        ['A decision tree', 'It splits each feature at a threshold, so the ranges do not matter.'],
        [
          ['k-nearest neighbours', 'Distances would be dominated by the feature with the huge range.'],
          ['A support vector machine with an RBF kernel', 'Its distances are also driven by the larger-scale feature.'],
          ['Ridge regression', 'The penalty treats weights alike, so scale affects which features it shrinks.'],
        ],
      ),
    ),
    piece(
      'A tree that uses the wrong comparison',
      [
        P('When you write a tree rule by hand, it is easy to flip a comparison. This rule is meant to flag high-risk customers: anyone with 3 or more late payments.'),
      ],
      fixbug(
        'q5',
        'The rule is supposed to return "high risk" for 3 or more late payments, but it returns it for people with few. Find the line, then pick the fix.',
        [
          [0, 'def risk(late_payments):'],
          [1, 'if late_payments < 3:'],
          [2, 'return "high risk"'],
          [1, 'return "low risk"'],
        ],
        2,
        'if late_payments >= 3:',
        [
          ['if late_payments > 3:', 'This leaves out people with exactly 3 late payments, who should be high risk.'],
          ['if late_payments <= 3:', 'This still flags people with few late payments, and wrongly includes those with 3.'],
          ['if late_payments == 3:', 'This flags only people with exactly 3, and misses everyone with more.'],
        ],
        {
          lineWhy: { 1: 'The function header is fine.', 3: 'Returning "high risk" in the matching branch is fine.', 4: 'The default branch is fine.' },
          correct: 'The question is "3 or more", which is `>= 3`. The original `< 3` asked the opposite question.',
          verify: [{ py: 'def risk(late_payments):\n    if late_payments >= 3:\n        return "high risk"\n    return "low risk"\n\nprint(risk(2), risk(3), risk(5))', expect: 'low risk high risk high risk' }],
        },
      ),
    ),
    piece(
      'The strength: you can read it',
      [
        P('Small trees are easy to **explain**: you can show a person exactly which questions led to a decision. That matters in lending, health and anywhere you must justify a prediction. The weakness, which the next lessons deal with, is that a single deep tree tends to **overfit**.'),
        TABLE(
          ['Strength', 'Weakness'],
          ['Easy to read and explain', 'A deep tree memorises the training data'],
          ['No scaling needed', 'A small change in data can change the whole tree'],
          ['Handles numbers and categories', 'Predictions are step-like, not smooth'],
        ),
      ],
      mc(
        'q6',
        'A bank must explain to a customer why a loan was declined. Which model type makes that easiest?',
        ['A small decision tree, because the path of questions shows the reasons directly', 'The customer can be shown which answers led to the decline.'],
        [
          ['A very deep neural network', 'Its decision depends on millions of numbers that are hard to explain in plain terms.'],
          ['A model that gives no reasons by design', 'A regulator and the customer both expect an explanation.'],
          ['A random guess', 'A guess has no reasons to explain.'],
        ],
      ),
    ),
  ],
  summary: [
    'A decision tree is a chain of yes/no questions on the features, ending in a leaf that holds the prediction.',
    'It is learned from data: at each step it picks the question that best separates the classes. For numeric features, thresholds sit at midpoints between neighbouring values.',
    'Trees need no feature scaling, and small trees are easy to explain.',
    'A single deep tree overfits, which is why pruning and forests matter.',
  ],
  goDeeper: [ESL, SK],
})
