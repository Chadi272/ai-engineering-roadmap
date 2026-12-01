import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const SK = { label: 'scikit-learn: decision tree tips on practical use', url: 'https://scikit-learn.org/stable/modules/tree.html#tips-on-practical-use' }
const ESL = { label: 'The Elements of Statistical Learning, chapter 9: tree size (PDF in your folder)', local: '02_Machine_Learning/pdfs/The_Elements_of_Statistical_Learning.pdf' }

export default lesson({
  id: 'tree-overfitting',
  title: 'Depth, pruning and overfitting',
  module: 'ml',
  topic: 'trees-forests',
  minutes: 6,
  pieces: [
    piece(
      'A tree that memorises',
      [
        P('If you let a tree keep splitting until every leaf is pure, it can fit **any** training data perfectly, including the noise, by building a unique path for each odd example. Its training accuracy hits 100%, and its accuracy on new data falls: classic overfitting.'),
      ],
      mc(
        'q1',
        'An unrestricted decision tree scores 100% on its training data but 72% on validation data. What does this suggest?',
        ['It has overfitted: it grew branches to memorise individual training examples.', 'A perfect training score combined with a much lower validation score is the signature of overfitting.'],
        [
          ['It is working perfectly.', 'Only the validation score reflects performance on new data, and that is much lower.'],
          ['The validation data is wrong.', 'The gap is exactly what overfitting looks like.'],
          ['It needs more depth.', 'More depth would make the overfitting worse.'],
        ],
      ),
      { goDeeper: [ESL, SK] },
    ),
    piece(
      'Limiting the depth',
      [
        P('The **depth** of a tree is the number of questions on the longest path. A tree of depth `d` has at most `2^d` leaves, so limiting `max_depth` caps how finely it can carve up the data.'),
        CODE('from sklearn.tree import DecisionTreeClassifier\nDecisionTreeClassifier(max_depth=3)'),
      ],
      predict(
        'q2',
        'What does this print for the largest possible number of leaves in trees of depth 1, 3 and 10?',
        'print([2 ** d for d in (1, 3, 10)])',
        ['[2, 8, 1024]', 'Each extra level can double the number of leaves: 2 at depth 1, 8 at depth 3 and up to 1,024 at depth 10. Deep trees can carve the data into very many tiny regions.'],
        [
          ['[1, 3, 10]', 'Leaves grow exponentially with depth, not in step with it.'],
          ['[2, 6, 20]', 'Each level doubles the leaves, which is a power of 2, not a multiple.'],
          ['[1, 4, 9]', 'These are squares. The number of leaves is a power of 2.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Other ways to stop growth',
      [
        P('Depth is not the only limit. You can also require a **minimum number of examples in a leaf** (`min_samples_leaf`), or a minimum number needed to attempt a split (`min_samples_split`). These stop the tree from isolating tiny groups, and make its leaf probabilities more reliable.'),
        TABLE(
          ['Setting', 'Effect'],
          ['`max_depth`', 'Caps the number of questions on any path'],
          ['`min_samples_leaf`', 'Every leaf must hold at least this many examples'],
          ['`min_samples_split`', 'A node needs at least this many examples to split'],
          ['`ccp_alpha`', 'Cost-complexity pruning: trims branches that add little'],
        ),
      ],
      snippet(
        'q3',
        'Write the expression that creates a decision tree classifier whose leaves must each hold at least 5 examples.',
        {
          placeholder: 'DecisionTreeClassifier(...)',
          accept: ['DecisionTreeClassifier(min_samples_leaf=5)'],
          hint: 'The setting is called `min_samples_leaf`.',
          near: [[/^DecisionTreeClassifier\(max_depth=5\)$/, '`max_depth=5` limits how deep the tree grows. The requirement is about how many examples a leaf holds, which is `min_samples_leaf`.']],
          correct: 'Yes. A leaf now needs at least 5 examples, so the tree cannot isolate a single odd point.',
          wrong: 'Not quite. Pass `min_samples_leaf=5` to `DecisionTreeClassifier`.',
          verify: [{ py: 'from sklearn.tree import DecisionTreeClassifier\nprint(DecisionTreeClassifier(min_samples_leaf=5).min_samples_leaf)', expect: '5' }],
        },
      ),
    ),
    piece(
      'Pruning',
      [
        P('**Pruning** trims a tree after it has grown, cutting branches that give little benefit on held-out data. scikit-learn supports **cost-complexity pruning** through `ccp_alpha`: the larger it is, the more aggressively the tree is cut back. As with every such setting, you choose it by cross-validation.'),
      ],
      mc(
        'q4',
        'What is the idea behind pruning a decision tree?',
        ['Cut back branches that add complexity without improving performance on unseen data', 'A smaller tree generalises better, because it no longer memorises noise.'],
        [
          ['Add more branches to cover every example', 'That is what causes overfitting. Pruning does the opposite.'],
          ['Remove the features from the dataset', 'Pruning shrinks the tree, not the data.'],
          ['Retrain the tree on the test set', 'That would leak test data. Pruning is chosen using validation data.'],
        ],
      ),
    ),
    piece(
      'Choosing depth the right way',
      [
        P('To choose `max_depth`, plot or compare the **validation** score for several depths. The right depth is where it peaks, before it starts to fall as the tree overfits. Picking by training score would always choose the deepest tree.'),
      ],
      fixbug(
        'q5',
        'This code is meant to pick the depth with the best validation accuracy, but it picks the deepest one every time. Find the line, then pick the fix.',
        [
          [0, 'train_acc = {2: 0.80, 5: 0.93, 20: 1.00}'],
          [0, 'val_acc = {2: 0.78, 5: 0.88, 20: 0.74}'],
          [0, 'best_depth = max(train_acc, key=train_acc.get)'],
        ],
        3,
        'best_depth = max(val_acc, key=val_acc.get)',
        [
          ['best_depth = min(val_acc, key=val_acc.get)', 'That picks the depth with the lowest validation accuracy, the worst one.'],
          ['best_depth = max(train_acc)', 'This returns the largest depth value (the largest key), not the best depth.'],
          ['best_depth = 20', 'This hard-codes the deepest tree, which overfits.'],
        ],
        {
          lineWhy: { 1: 'Recording training accuracy is fine, as a diagnostic.', 2: 'The validation accuracies are the numbers to choose with.' },
          correct: 'Training accuracy keeps rising with depth because the tree can memorise. Validation accuracy peaks at depth 5, then falls.',
          verify: [{ py: 'val_acc = {2: 0.78, 5: 0.88, 20: 0.74}\nprint(max(val_acc, key=val_acc.get))', expect: '5' }],
        },
      ),
    ),
    piece(
      'Why a single tree is not enough',
      [
        P('Even a well-tuned tree is **unstable**: a small change in the training data can produce a completely different tree, because one early split changes everything below it. High variance is a basic weakness of single trees. The fix, in the next lesson, is to build **many** trees and combine them.'),
        NOTE('Unstable models are exactly the kind that benefit most from averaging.'),
      ],
      mc(
        'q6',
        'You retrain a decision tree on a slightly different sample of the same data, and get a very different tree. What does this tell you?',
        ['A single tree has high variance: it is sensitive to the particular training sample.', 'Small changes in the data move the early splits, and everything below them changes too.'],
        [
          ['The data must contain an error.', 'This instability is typical of trees even on clean data.'],
          ['Trees always find the same solution.', 'That is not true. Their structure can change a lot between samples.'],
          ['scikit-learn is random by design for all models.', 'The instability comes from the way trees split, not from library behaviour.'],
        ],
      ),
    ),
  ],
  summary: [
    'An unrestricted tree grows until it memorises the training data, which is overfitting.',
    '`max_depth` caps the number of questions (up to 2^depth leaves), and `min_samples_leaf` stops tiny leaves.',
    'Pruning cuts back branches that do not help on unseen data (`ccp_alpha`).',
    'Choose depth by validation score. A single tree is unstable, which leads to forests.',
  ],
  goDeeper: [SK, ESL],
})
