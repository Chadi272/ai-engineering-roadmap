import { CODE, FLOW, NOTE, P, TABLE, arrange, lesson, mc, piece, predict } from '../kit.js'

const MIKOLOV = { label: 'Mikolov et al. 2013: Negative Sampling for the Skip-gram model (PDF in your folder)', local: '02_Machine_Learning/pdfs/Mikolov_2013_Negative_Sampling.pdf' }

export default lesson({
  id: 'ns-skipgram',
  title: 'Skip-gram and negative sampling',
  module: 'ml',
  topic: 'negative-sampling',
  minutes: 7,
  pieces: [
    piece(
      'Words from their neighbours',
      [
        P('**Word2vec** learns vectors for words from a simple idea: a word is defined by the company it keeps. The **skip-gram** model takes a word and tries to predict the words **around** it. Words that appear in similar contexts, such as "cat" and "dog", end up with similar vectors.'),
        P('From text, we create training pairs of (centre word, context word) using a **window** around each word.'),
      ],
      predict(
        'q1',
        'With a window of 1 word on each side, what does this print for the training pairs from the sentence "the cat sat"?',
        'tokens = ["the", "cat", "sat"]\npairs = []\nfor i, w in enumerate(tokens):\n    for j in range(max(0, i - 1), min(len(tokens), i + 2)):\n        if j != i:\n            pairs.append((w, tokens[j]))\nprint(pairs)',
        ["[('the', 'cat'), ('cat', 'the'), ('cat', 'sat'), ('sat', 'cat')]", 'Each word is paired with its immediate neighbours. "the" has one neighbour, "cat" has two and "sat" has one, giving four pairs in all.'],
        [
          ["[('the', 'cat'), ('cat', 'sat')]", 'Pairs run in both directions: each word is also paired with the word before it.'],
          ["[('the', 'sat'), ('sat', 'the')]", 'With a window of 1, only adjacent words are paired. "the" and "sat" are two apart.'],
          ["[('the', 'the'), ('cat', 'cat'), ('sat', 'sat')]", 'A word is not paired with itself. The pairs link it to its neighbours.'],
        ],
        { py: true },
      ),
      { goDeeper: [MIKOLOV] },
    ),
    piece(
      'The expensive way: a full softmax',
      [
        P('The straightforward way to predict a context word is a **softmax** over the entire vocabulary: compute a score for **every** word, turn the scores into probabilities and push up the correct one. With a vocabulary of 100,000 words, each training pair needs 100,000 scores. For millions of pairs, that is very slow.'),
      ],
      predict(
        'q2',
        'A full softmax scores 60,000 words for each pair. Negative sampling scores the one true context word plus 5 random ones. How many times fewer scores per pair is that? What does this print?',
        'vocab = 60000\nscored_with_negative_sampling = 1 + 5\nprint(vocab // scored_with_negative_sampling)',
        ['10000', 'Scoring 6 words instead of 60,000 is 10,000 times less work per training pair.'],
        [
          ['60000', 'That is the vocabulary size. Negative sampling scores only a handful of words.'],
          ['6', 'That is how many words negative sampling scores. The question asks for the ratio.'],
          ['300', 'Divide 60,000 by 6 to get the saving.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'The trick: ask a yes/no question instead',
      [
        P('**Negative sampling** replaces the huge "which of 100,000 words?" question with a small **yes/no** question: is this (centre, context) pair **real**, or **fake**? For each real pair, it makes `k` fake pairs by pairing the centre word with **randomly drawn** words. The model learns to say yes to the real pair and no to the fakes.'),
        FLOW(['Real pair: ("cat", "sat")', 'label 1'], ['k fake pairs: ("cat", "piano"), ("cat", "tax"), ...', 'label 0'], ['Train a small classifier to tell them apart']),
      ],
      mc(
        'q3',
        'What question does negative sampling train the model to answer?',
        ['Is this (word, context) pair a real one from the text, or a randomly made-up one?', 'It turns an expensive many-way prediction into a few cheap yes/no decisions.'],
        [
          ['Which of the 100,000 words comes next?', 'That is the full softmax, which negative sampling is designed to avoid.'],
          ['How many words are in the sentence?', 'The model is not counting words.'],
          ['What is the grammar of the sentence?', 'The model learns from co-occurrence, not grammar rules.'],
        ],
      ),
    ),
    piece(
      'A training step',
      [
        P('Putting it together, one training step for a single real pair looks like this. Notice that **only a handful of vectors** are updated, not the whole vocabulary.'),
      ],
      arrange(
        'q4',
        'Tap the steps of one negative-sampling training step in order.',
        [
          [0, 'Take a real pair (centre word, context word) from the text'],
          [0, 'Draw k random words to use as negatives'],
          [0, 'Score the real pair and the k fake pairs'],
          [0, 'Push the real pair\'s score up and the fake pairs\' scores down'],
        ],
        {
          solution: 'real pair  →  draw k negatives  →  score all  →  update',
          correct: 'Right. Start from a real pair, sample the negatives, score everything, then update the few vectors involved so that real pairs score higher than fakes.',
          wrong: 'Not yet. A real pair comes first. The negatives are sampled next, and the scores are computed before the vectors are updated.',
        },
      ),
    ),
    piece(
      'How many negatives?',
      [
        P('The number of negatives, `k`, is a setting. The original paper found that **5 to 20** negatives work well for **small** datasets, while for **large** datasets as few as **2 to 5** are enough. More data already provides plenty of learning signal, so fewer negatives per pair are needed.'),
        TABLE(
          ['Dataset size', 'Useful k (from the paper)'],
          ['Small', '5 to 20'],
          ['Large', '2 to 5'],
        ),
      ],
      mc(
        'q5',
        'You are training word vectors on a very large text collection. According to the original paper, roughly how many negatives per positive pair are usually enough?',
        ['About 2 to 5', 'With lots of data, a few negatives per pair already give a strong signal, and keep training fast.'],
        [
          ['About 500 to 1,000', 'That would be needlessly slow. The paper found small numbers work for large datasets.'],
          ['Exactly 0', 'Without negatives the model has no contrast to learn from.'],
          ['The whole vocabulary', 'That would remove the speed benefit of negative sampling.'],
        ],
      ),
    ),
    piece(
      'What the vectors capture',
      [
        P('After training, words that appear in similar contexts have **similar vectors**, which you can measure with cosine similarity, from the vectors lesson. Such vectors famously support analogies, such as `king − man + woman ≈ queen`. The same idea, learning from which things co-occur, powers today\'s text embeddings, only with transformers instead of this simple model.'),
        NOTE('Word2vec gives one vector per word. Modern models give each word a vector that depends on its sentence, so "bank" differs for "river bank" and "bank loan".'),
      ],
      mc(
        'q6',
        'Why do "cat" and "dog" end up with similar word2vec vectors?',
        ['They appear in similar contexts ("the ___ sat", "feed the ___"), so the training pushes their vectors together', 'Skip-gram learns that words used in the same surroundings should be close.'],
        [
          ['Because they have the same number of letters', 'Spelling plays no role. Only the contexts in which words occur matter.'],
          ['Because someone labelled them as similar by hand', 'The vectors are learned from raw text, with no manual labels.'],
          ['Because both are in the dictionary', 'Being in a dictionary does not make words similar to the model. Shared contexts do.'],
        ],
      ),
    ),
  ],
  summary: [
    'Skip-gram learns word vectors by predicting the words around a centre word. Pairs come from a window.',
    'A full softmax scores every word in the vocabulary for each pair, which is very expensive.',
    'Negative sampling instead asks a yes/no question: is this pair real or randomly made-up? It scores only k+1 words per pair.',
    'The paper found k = 5–20 useful for small datasets and 2–5 for large ones. Words in similar contexts get similar vectors.',
  ],
  goDeeper: [MIKOLOV],
})
