import { CODE, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const MIKOLOV = { label: 'Mikolov et al. 2013: the noise distribution and subsampling (PDF in your folder)', local: '02_Machine_Learning/pdfs/Mikolov_2013_Negative_Sampling.pdf' }

export default lesson({
  id: 'ns-distribution',
  title: 'How negatives are chosen',
  module: 'ml',
  topic: 'negative-sampling',
  minutes: 7,
  pieces: [
    piece(
      'Uniform or by frequency?',
      [
        P('When you draw fake context words, **how** you draw them matters. Two obvious choices both have problems.'),
        TABLE(
          ['Choice', 'How it samples', 'Problem'],
          ['**Uniform**', 'Every word equally likely', 'Rare words are drawn far too often relative to real text, so the fakes look unlike real data'],
          ['**By frequency** (unigram)', 'Common words drawn most', 'Words like "the" would dominate almost every negative, which teaches the model little'],
        ),
      ],
      mc(
        'q1',
        'What goes wrong if negatives are drawn purely in proportion to word frequency?',
        ['Very common words such as "the" fill almost every negative, so rare words hardly ever appear as negatives', 'The model sees the same few frequent words again and again, and learns little about everything else.'],
        [
          ['Rare words are drawn too often', 'That is the problem with uniform sampling. Frequency sampling has the opposite problem.'],
          ['The model cannot train at all', 'It can train, but wastes most negatives on a few words.'],
          ['Every word is drawn equally often', 'That would be uniform sampling.'],
        ],
      ),
      { goDeeper: [MIKOLOV] },
    ),
    piece(
      'The 3/4 power compromise',
      [
        P('The word2vec paper found a simple middle path: sample each word with probability proportional to its frequency **raised to the power 3/4**: `U(w)^(3/4) / Z`, where `Z` makes the probabilities sum to 1. This **flattens** the distribution: common words are still more likely than rare ones, but not as extreme, so rare words get a fairer share.'),
        P('The paper reports that this choice **significantly outperformed** both the plain unigram and the uniform distributions.'),
      ],
      snippet(
        'q2',
        'The count of a word is in `count`. Write the expression for its (unnormalised) sampling weight under the 3/4 power rule.',
        {
          placeholder: '...',
          accept: ['count ** 0.75', 'count ** (3 / 4)', 'count ** (3/4)'],
          hint: 'Raise the count to the power three quarters.',
          near: [[/^count\*0\.75$/, 'Multiplying by 0.75 only scales every weight equally. The 3/4 is an **exponent**, which compresses large counts more than small ones.']],
          correct: 'Yes. Divide each word\'s weight by the sum of all the weights to get probabilities.',
          wrong: 'Not quite. Use the power operator `**` with 0.75 (or 3/4).',
          verify: [{ py: 'count = 16\nprint(count ** 0.75)', expect: '8.0' }],
        },
      ),
    ),
    piece(
      'Seeing the flattening',
      [
        P('Here are the counts of three words: a very common one, a medium one and a rare one. Compare their sampling shares with plain frequency, and with the 3/4 power.'),
      ],
      predict(
        'q3',
        'What does this print for the share of each word with the 3/4 power rule?',
        'counts = {"the": 100, "cat": 16, "rare": 1}\nweights = {w: c ** 0.75 for w, c in counts.items()}\ntotal = sum(weights.values())\nprint({w: round(v / total, 3) for w, v in weights.items()})',
        ["{'the': 0.778, 'cat': 0.197, 'rare': 0.025}", 'With plain frequency, "rare" would get about 0.9% of the draws and "the" about 85%. The 3/4 power lifts "rare" to about 2.5%, and brings "the" down to about 77.8%, a flatter spread.'],
        [
          ["{'the': 0.855, 'cat': 0.137, 'rare': 0.009}", 'Those are the plain frequency shares. The 3/4 power makes the distribution flatter.'],
          ["{'the': 0.333, 'cat': 0.333, 'rare': 0.333}", 'That would be uniform sampling. The 3/4 power keeps common words more likely than rare ones.'],
          ["{'the': 100, 'cat': 16, 'rare': 1}", 'These are the raw counts. The shares are probabilities that add up to 1.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Do not sample the true answer',
      [
        P('A random draw from the vocabulary might, by chance, return the **actual context word**, which would then be labelled as a negative and contradict the positive. For huge vocabularies this is rare, but a careful implementation checks and redraws. Real systems apply the same care to documents: do not use a query\'s own answer as one of its negatives.'),
      ],
      fixbug(
        'q4',
        'The negative sampler can return the true context word, labelling it both positive and negative. Find the line, then pick the fix.',
        [
          [0, 'def draw_negatives(true_word, vocab, k):'],
          [1, 'negatives = []'],
          [1, 'while len(negatives) < k:'],
          [2, 'w = random.choice(vocab)'],
          [2, 'negatives.append(w)'],
          [1, 'return negatives'],
        ],
        5,
        'if w != true_word: negatives.append(w)',
        [
          ['if w == true_word: negatives.append(w)', 'This is inverted: it keeps only the true word and rejects every other draw.'],
          ['negatives.append(true_word)', 'This deliberately adds the true word as a negative, which is the opposite of the goal.'],
          ['negatives = [w]', 'This throws away everything collected so far and keeps a single word.'],
        ],
        {
          lineWhy: { 1: 'The function header is fine.', 2: 'An empty list to fill is fine.', 3: 'Looping until there are k negatives is fine.', 4: 'Drawing a random word is fine. The problem is what happens to it next.', 6: 'Returning the negatives is fine.' },
          correct: 'Keep the draw only if it is different from the true context word. A skipped draw leaves the list shorter, so the loop simply draws again.',
          verify: [{ py: 'import random\nrandom.seed(0)\n\ndef draw_negatives(true_word, vocab, k):\n    negatives = []\n    while len(negatives) < k:\n        w = random.choice(vocab)\n        if w != true_word: negatives.append(w)\n    return negatives\n\nprint("a" in draw_negatives("a", ["a", "b", "c"], 20))', expect: 'False' }],
        },
      ),
    ),
    piece(
      'Subsampling frequent words',
      [
        P('A related trick from the same paper is **subsampling** the training text itself. Words like "the" and "of" appear millions of times but carry little meaning. Each occurrence of a very frequent word is **randomly dropped** with a probability that grows with its frequency. This **speeds up training** and gives rare words more influence. The paper also reports better vectors for the rarer words.'),
      ],
      mc(
        'q5',
        'Why does word2vec randomly drop many occurrences of very frequent words such as "the" during training?',
        ['Those words carry little information and dominate the training pairs, so dropping some speeds training and helps rarer words', 'The vectors of a very frequent word stop changing after a few examples, so seeing it millions of times adds little.'],
        [
          ['Because "the" is not a real word', 'It is a real word. It is simply too common to be informative.'],
          ['Because frequent words make the vectors incorrect', 'The aim is to save effort and rebalance the data, not to correct errors.'],
          ['Because the model can only handle 100 words', 'There is no such limit.'],
        ],
      ),
    ),
    piece(
      'The same idea reappears',
      [
        P('The lesson generalises: **the distribution you draw negatives from shapes what the model learns**. For words it is the 3/4 power. For documents and images, the choices are random items in the batch, items from the same category, or items that are deliberately hard to tell apart, which is the topic of the hard-negatives lesson.'),
        NOTE('There is no universal best sampler. The right one depends on what you want the model to be good at.'),
      ],
      mc(
        'q6',
        'Which statement about negative sampling is most accurate?',
        ['The way negatives are sampled strongly affects the quality of what the model learns', 'The paper tried several noise distributions and found large differences in the results.'],
        [
          ['Any random sampling works equally well', 'The 3/4 power distribution clearly outperformed uniform and unigram sampling.'],
          ['Negatives never matter once the data is large', 'Even with a lot of data, how negatives are chosen matters.'],
          ['Only the positive pairs affect the result', 'Negatives supply the contrast that shapes the embeddings.'],
        ],
      ),
    ),
  ],
  summary: [
    'Uniform sampling over-draws rare words, and pure frequency sampling is dominated by "the" and its kind.',
    'Word2vec samples negatives with probability proportional to frequency to the power 3/4, which flattens the distribution and worked best in the paper.',
    'Make sure the true context word is not drawn as a negative.',
    'Subsampling very frequent words speeds training and helps rare words. The sampling distribution shapes what the model learns.',
  ],
  goDeeper: [MIKOLOV],
})
