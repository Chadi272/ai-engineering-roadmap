import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const ESL = { label: 'The Elements of Statistical Learning, chapter 9: classification trees (PDF in your folder)', local: '02_Machine_Learning/pdfs/The_Elements_of_Statistical_Learning.pdf' }

export default lesson({
  id: 'tree-impurity',
  title: 'Gini, entropy and information gain',
  module: 'ml',
  topic: 'trees-forests',
  minutes: 7,
  pieces: [
    piece(
      'Measuring how mixed a group is',
      [
        P('To pick a good split, the tree needs a way to score how **mixed** a group of examples is. A group with only one class is **pure**, and a 50/50 mix is as impure as it gets. The most common score is **Gini impurity**.'),
        CODE('gini = 1 − sum( p² )     # p is the share of each class'),
      ],
      predict(
        'q1',
        'What does this print for a group with 5 of each class, and for a group where all 10 are one class?',
        'def gini(counts):\n    total = sum(counts)\n    return 1 - sum((c / total) ** 2 for c in counts)\n\nprint(gini([5, 5]), gini([10, 0]))',
        ['0.5 0.0', 'A 50/50 group has p = 0.5 for each class: 1 − (0.25 + 0.25) = 0.5. A pure group has p = 1 and p = 0, so 1 − 1 = 0.'],
        [
          ['0.0 0.5', 'The values are swapped. The pure group has no impurity.'],
          ['1.0 1.0', 'Gini never reaches 1, and a pure group scores 0.'],
          ['0.25 0.25', 'A 50/50 group gives 1 − (0.25 + 0.25), which is 0.5.'],
        ],
        { py: true },
      ),
      { goDeeper: [ESL] },
    ),
    piece(
      'Writing Gini',
      [
        P('Given a list `probs` of class shares, the Gini impurity is one minus the sum of their squares.'),
      ],
      snippet(
        'q2',
        'Write the expression for the Gini impurity of a group whose class shares are in the list `probs`.',
        {
          placeholder: '1 - ...',
          accept: ['1 - sum(p ** 2 for p in probs)', '1 - sum(p * p for p in probs)', '1 - sum(x ** 2 for x in probs)', '1 - sum(x * x for x in probs)'],
          hint: 'One minus the sum of the squared shares.',
          near: [[/^sum\(p\*\*2forpinprobs\)$/, 'That is the sum of squares, which is the purity. Gini impurity is one minus it.']],
          correct: 'Yes. The sum of squares is high when one class dominates (a pure group), so one minus it is low for pure groups.',
          wrong: 'Not quite. Square each class share, add them up, and subtract the total from 1.',
          verify: [{ py: 'probs = [0.5, 0.5]\nprint(1 - sum(p ** 2 for p in probs))', expect: '0.5' }],
        },
      ),
    ),
    piece(
      'Entropy',
      [
        P('**Entropy** is another measure of mixedness, from information theory: `−sum(p × log₂ p)`. A 50/50 group has an entropy of exactly 1 bit, and a pure group has 0. Entropy and Gini give very similar trees in practice, and either is a fine choice.'),
      ],
      predict(
        'q3',
        'What does this print for a 50/50 group?',
        'import math\n\nprobs = [0.5, 0.5]\nprint(-sum(p * math.log2(p) for p in probs))',
        ['1.0', 'Each class contributes 0.5 × log₂(0.5) = −0.5. The sum is −1, and the minus sign makes the entropy +1.0 bit, the maximum for two classes.'],
        [
          ['0.5', 'That is the Gini impurity of the same group, not its entropy.'],
          ['0.0', 'Zero entropy means a pure group. A 50/50 mix is the most uncertain it can be.'],
          ['-1.0', 'The minus sign at the front makes entropy non-negative.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'A split should reduce impurity',
      [
        P('Splitting a group into two parts gives two smaller groups. A good split makes them **purer** than the parent. The **weighted** impurity after the split averages the two groups, weighted by their sizes. The drop from the parent\'s impurity is the **information gain**.'),
        TABLE(
          ['Group', 'Class counts', 'Gini'],
          ['Parent', '[5, 5]', '0.5'],
          ['Left child', '[4, 0]', '0.0'],
          ['Right child', '[1, 5]', '0.278'],
        ),
      ],
      predict(
        'q4',
        'The parent group [5, 5] is split into [4, 0] and [1, 5]. What does this print for the weighted impurity after the split, and the gain?',
        'def gini(c):\n    t = sum(c)\n    return 1 - sum((x / t) ** 2 for x in c)\n\nleft, right = [4, 0], [1, 5]\nn = sum(left) + sum(right)\nweighted = (sum(left) * gini(left) + sum(right) * gini(right)) / n\nprint(round(weighted, 3), round(gini([5, 5]) - weighted, 3))',
        ['0.167 0.333', 'The left group (4 examples) is pure with impurity 0, and the right group (6 examples) has impurity 0.278. The weighted average is (0 + 6 × 0.278) ÷ 10 = 0.167. The gain is 0.5 − 0.167 = 0.333.'],
        [
          ['0.139 0.361', 'The weights must be the group sizes, 4 and 6 out of 10, not equal halves.'],
          ['0.278 0.222', '0.278 is the impurity of the right child alone. The weighted impurity includes the pure left group.'],
          ['0.5 0.0', '0.5 is the impurity before the split. This split improves on it.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Choosing the best split',
      [
        P('The tree evaluates every candidate question and picks the one with the **lowest weighted impurity**, which is the **highest information gain**. This is a **greedy** strategy: it picks the best split for now, without looking ahead. It is fast, and works well in practice.'),
        NOTE('Because the choice is greedy, the tree is not guaranteed to be the best possible tree, only a good one.'),
      ],
      mc(
        'q5',
        'Two candidate splits for the same node produce weighted impurities of 0.35 and 0.18. Which does the tree choose?',
        ['The split with weighted impurity 0.18, because it separates the classes better', 'A lower weighted impurity means purer child groups, which is a higher information gain.'],
        [
          ['The split with 0.35, because it is larger', 'Larger impurity means the groups are more mixed, which is worse.'],
          ['Whichever came first in the data', 'The tree compares all candidates and picks the best score.'],
          ['Neither: it stops splitting immediately', 'There is a gain available, so it will split, unless a stopping rule applies.'],
        ],
      ),
    ),
    piece(
      'What the tree predicts at a leaf',
      [
        P('When no more splits are made, the leaf predicts the **majority class** of the training examples that landed in it, and can report the **share** of each class as a probability. A pure leaf with 8 examples gives probability 1.0 for its class, which may be **too confident** if it holds only a few examples.'),
      ],
      mc(
        'q6',
        'A leaf contains 3 training examples, all of the same class. The tree reports a probability of 100% for that class. How much should you trust that?',
        ['Not much: it is based on only 3 examples, so the certainty is an artefact of tiny leaves.', 'Small leaves produce extreme probabilities from very little evidence. Requiring a minimum leaf size makes them more reliable.'],
        [
          ['Completely: 100% means certain', 'Three examples are far too few to be certain about anything.'],
          ['It means the model is perfect', 'It only means that those three training examples agreed.'],
          ['Probabilities from trees are always exactly right', 'Leaf probabilities can be unreliable, especially for tiny leaves.'],
        ],
      ),
    ),
  ],
  summary: [
    'Gini impurity (1 − Σp²) and entropy (−Σp log₂ p) measure how mixed a group is. Pure groups score 0.',
    'A good split lowers the weighted impurity of the two child groups. The drop is the information gain.',
    'The tree greedily picks the split with the highest gain at each step.',
    'A leaf predicts its majority class. Tiny leaves give overconfident probabilities.',
  ],
  goDeeper: [ESL, { label: 'scikit-learn: tree mathematical formulation', url: 'https://scikit-learn.org/stable/modules/tree.html#mathematical-formulation' }],
})
