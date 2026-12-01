import { CODE, FLOW, NOTE, P, TABLE, blank, fixbug, lesson, mc, piece, predict } from '../kit.js'

const ESL = { label: 'The Elements of Statistical Learning, chapters 12 and 13: SVMs and prototype methods (PDF in your folder)', local: '02_Machine_Learning/pdfs/The_Elements_of_Statistical_Learning.pdf' }
const SK = { label: 'scikit-learn: supervised learning algorithms', url: 'https://scikit-learn.org/stable/supervised_learning.html' }

export default lesson({
  id: 'cls-knn-svm-nb',
  title: 'k-nearest neighbours, SVMs and Naive Bayes',
  module: 'ml',
  topic: 'regression-classification',
  minutes: 7,
  pieces: [
    piece(
      'k-nearest neighbours',
      [
        P('**k-nearest neighbours (kNN)** is the simplest classifier. It does **no training**: it stores the examples. To classify a new point, it finds the `k` closest stored examples and lets them **vote**.'),
        FLOW(['New point arrives'], ['Measure the distance to every stored example'], ['Take the k closest'], ['Majority vote decides the class']),
      ],
      predict(
        'q1',
        'What does this print?',
        'from collections import Counter\n\ntrain = [(1, "a"), (2, "a"), (3, "b"), (10, "b")]\nquery = 2.6\nnearest = sorted(train, key=lambda p: abs(p[0] - query))[:3]\nprint(Counter(label for _, label in nearest).most_common(1)[0][0])',
        ['a', 'The three points closest to 2.6 are 3 (class b), 2 (class a) and 1 (class a). Two of the three votes are for a, so the answer is a.'],
        [
          ['b', 'Only one of the three nearest neighbours is class b. The majority vote is a.'],
          ['10', 'The far-away point at 10 is not among the three nearest, and the answer is a class label, not a value.'],
          ['2.6', 'That is the query point. The answer is the winning class label.'],
        ],
        { py: true },
      ),
      { goDeeper: [ESL, SK] },
    ),
    piece(
      'Distance needs comparable scales',
      [
        P('kNN is built on distances, so a feature with a large range dominates them. If one feature is income (thousands) and another is age (tens), "closest" is decided almost entirely by income. **Scale the features** first.'),
        NOTE('kNN is also slow at prediction time on large datasets, since every new point must be compared with every stored example.'),
      ],
      fixbug(
        'q2',
        'This kNN model gives poor results because income (in thousands) swamps age. Find the line, then pick the fix.',
        [
          [0, 'from sklearn.neighbors import KNeighborsClassifier'],
          [0, 'model = KNeighborsClassifier(n_neighbors=5)'],
          [0, 'model.fit(X_train, y_train)'],
        ],
        2,
        'model = make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=5))',
        [
          ['model = KNeighborsClassifier(n_neighbors=1000000)', 'A huge `k` would average over almost everything and ignore local structure. It does not fix the scale problem.'],
          ['model = KNeighborsClassifier(n_neighbors=0)', '`n_neighbors` must be at least 1, so this raises an error.'],
          ['model = KNeighborsClassifier(n_neighbors=5, scale=True)', 'There is no `scale` option. Scaling is done with a separate transformer.'],
        ],
        {
          lineWhy: { 1: 'The import is fine.', 3: 'Fitting is fine once the model includes a scaler.' },
          correct: 'Put a scaler in front of the model with a pipeline, so each feature contributes to the distance on a comparable scale.',
        },
      ),
    ),
    piece(
      'Choosing k',
      [
        P('`k` controls how smooth the model is. With `k = 1`, one odd neighbour decides everything, so the model **overfits**. With a very large `k`, the vote is dominated by the overall majority, so it **underfits**. Choose `k` with cross-validation, and prefer an odd number for two classes to avoid ties.'),
      ],
      blank(
        'q3',
        'Fill the blank to ask for a vote among the 5 nearest neighbours.',
        'model = KNeighborsClassifier(n_neighbors=___)',
        ['5'],
        'Yes. `n_neighbors` is the `k` of kNN.',
        'The number of voters is stated in the sentence: the 5 nearest neighbours.',
      ),
    ),
    piece(
      'Support vector machines',
      [
        P('A **support vector machine (SVM)** looks for the dividing line (or plane) that leaves the **widest possible gap**, the **margin**, between the two classes. Only the few points closest to the line, the **support vectors**, decide where it goes. With a **kernel**, it can also draw curved boundaries by working in a transformed space.'),
        TABLE(
          ['Idea', 'Meaning'],
          ['Margin', 'The gap between the boundary and the nearest points of each class'],
          ['Support vectors', 'The points on the edge of the margin that define the boundary'],
          ['Kernel', 'A trick that lets a linear method draw curved boundaries'],
        ),
      ],
      mc(
        'q4',
        'What is an SVM trying to do when it draws its decision boundary?',
        ['Separate the classes with the widest possible margin', 'A wide margin leaves room for new points, which tends to generalise well.'],
        [
          ['Touch as many training points as possible', 'It aims for the gap between classes to be wide, not for the line to touch points.'],
          ['Put every point on the line', 'Points on the boundary are uncertain. The aim is to keep them away from it.'],
          ['Memorise the training labels', 'That would be overfitting. The margin idea is meant to generalise.'],
        ],
      ),
    ),
    piece(
      'Naive Bayes',
      [
        P('**Naive Bayes** applies Bayes\' rule with a simplifying ("naive") assumption: given the class, the features are **independent**. It then only needs simple counts per feature and class, so it is **very fast** to train, needs little data, and works well for **text** such as spam filtering. The assumption is rarely exactly true, yet the model often still works well.'),
        CODE('P(spam | words) ∝ P(spam) × P(word1 | spam) × P(word2 | spam) × ...'),
      ],
      mc(
        'q5',
        'Which situation suits Naive Bayes best?',
        ['A quick baseline for classifying text, such as spam filtering, with little training data', 'It is fast, simple and effective on word counts, even though the independence assumption is not exactly right.'],
        [
          ['Predicting house prices from many numeric features', 'That is a regression problem. Naive Bayes is a classifier.'],
          ['Drawing a very curved boundary through two interleaved spirals', 'The independence assumption makes it poor at such tangled structure.'],
          ['Problems where features are strongly dependent and that dependence is the key signal', 'The model ignores dependence between features, so it would miss it.'],
        ],
      ),
    ),
    piece(
      'Choosing among them',
      [
        TABLE(
          ['Model', 'Strengths', 'Watch out for'],
          ['kNN', 'No training, easy to understand', 'Needs scaling, slow on big data'],
          ['SVM', 'Strong on medium-sized data, flexible with kernels', 'Slow on very large data, needs scaling'],
          ['Naive Bayes', 'Very fast, good for text', 'Independence assumption'],
          ['Logistic regression', 'Fast, interpretable probabilities', 'Linear boundaries'],
        ),
        NOTE('A sensible workflow: start with a simple, fast baseline, then try one or two stronger models and compare them with cross-validation.'),
      ],
      mc(
        'q6',
        'You have a new classification task and little idea what will work. What is a good first step?',
        ['Train a simple, fast baseline such as logistic regression, then compare stronger models against it', 'A baseline tells you how hard the problem is, and gives you something to beat.'],
        [
          ['Start with the most complex model you can find', 'Without a baseline you cannot tell whether the complexity helped.'],
          ['Pick a model at random and stop', 'Comparing models is how you find one that works well.'],
          ['Wait until you have a million examples', 'You can learn a lot from a baseline on the data you have now.'],
        ],
      ),
    ),
  ],
  summary: [
    'kNN stores the examples and lets the k nearest ones vote. It needs scaled features and is slow on big data.',
    'A small `k` overfits and a huge `k` underfits. Choose it by cross-validation.',
    'An SVM draws the boundary with the widest margin, and kernels allow curved boundaries.',
    'Naive Bayes is fast and works well for text, using a "naive" independence assumption. Always start with a baseline.',
  ],
  goDeeper: [ESL, SK],
})
