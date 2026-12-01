import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const D2L = { label: 'Dive into Deep Learning, attention mechanisms (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }
const PAPER = { label: 'Attention Is All You Need (original transformer paper)', url: 'https://arxiv.org/abs/1706.03762' }
const BAHDANAU = { label: 'Neural Machine Translation by Jointly Learning to Align and Translate (first attention paper)', url: 'https://arxiv.org/abs/1409.0473' }

export default lesson({
  id: 'seq-attention',
  title: 'Attention',
  module: 'dl',
  topic: 'cnn-rnn',
  minutes: 7,
  pieces: [
    piece(
      'The bottleneck attention solved',
      [
        P('Early translation models used two RNNs: an **encoder** read the whole sentence and squeezed it into **one fixed-size vector**, and a **decoder** wrote the translation from that vector. For long sentences, one vector cannot hold everything, and quality dropped.'),
        P('**Attention** removes the bottleneck. Instead of one summary, the decoder can **look back at all the encoder\'s states** and, for each word it writes, **choose which ones to focus on**.'),
      ],
      mc(
        'q1',
        'What problem did attention solve in early translation models?',
        ['A single fixed-size vector had to hold the whole input sentence. Attention lets the decoder look at every input position instead', 'It gives direct access to the relevant parts of the input, whatever the length.'],
        [
          ['Sentences were too short', 'The trouble was with long sentences.'],
          ['The vocabulary was too large', 'Vocabulary size was not the bottleneck described here.'],
          ['The GPU ran out of memory on every example', 'The issue was the information bottleneck, not just memory.'],
        ],
      ),
      { goDeeper: [BAHDANAU, D2L] },
    ),
    piece(
      'Queries, keys and values',
      [
        P('Attention works like a **soft lookup** in a dictionary. You have a **query** (what I am looking for), and a set of **keys** (a label for each item) with matching **values** (the content). You compare the query with every key to get a **score**, turn the scores into weights with **softmax**, and return the **weighted average of the values**.'),
        FLOW(['Query'], ['Score against each key'], ['Softmax → weights'], ['Weighted sum of values']),
        CODE('scores  = q · k_i                 # one number per key\nweights = softmax(scores)         # add up to 1\noutput  = sum(weight_i * value_i)'),
      ],
      predict(
        'q2',
        'The query is [1, 0]. There are two keys, [1, 0] and [0, 1], with the values 10 and 20. What does this print for the attention output?',
        'import math\nq = [1, 0]\nkeys = [[1, 0], [0, 1]]\nvalues = [10, 20]\nscores = [sum(a * b for a, b in zip(q, k)) for k in keys]\nexps = [math.exp(s) for s in scores]\nweights = [e / sum(exps) for e in exps]\nprint(round(sum(w * v for w, v in zip(weights, values)), 2))',
        ['12.69', 'The scores are 1 and 0, so the weights are about 0.73 and 0.27. The output is 0.73 × 10 + 0.27 × 20 ≈ 12.69, which leans towards the value whose key matched the query.'],
        [
          ['10.0', 'That would take only the best-matching value. Attention blends all of them, in proportion to the weights.'],
          ['15.0', 'That is the plain average. The weights favour the key that matches the query.'],
          ['20.0', 'The first key matches the query better, so its value gets more weight.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Why divide by the square root of the dimension',
      [
        P('In the transformer, scores are scaled: **score = (q · k) / √d**, where `d` is the size of the key vectors. Without this, a high dimension makes the dot products large, which pushes softmax into a nearly one-hot state with almost no gradient. Dividing by √d keeps the scores in a sensible range.'),
      ],
      predict(
        'q3',
        'A dot product is 16 and the key size is d = 16. What does this print after scaling?',
        'import math\nprint(16 / math.sqrt(16))',
        ['4.0', 'The square root of 16 is 4, so the scaled score is 16 ÷ 4 = 4.0.'],
        [
          ['1.0', 'That divides by d (16), not by its square root.'],
          ['16.0', 'That is the unscaled score.'],
          ['0.25', 'That divides by 64.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Self-attention',
      [
        P('In **self-attention**, the sequence attends to **itself**. Every word produces a query, a key and a value (each through its own learned linear layer), and every word looks at every other word, including itself. The result is a new vector for each word that blends in information from the words that matter most for it.'),
        P('This is how "it" in "The animal did not cross the street because **it** was tired" can pull in information from "animal". The model learns which words to look at, and no distance limit applies: word 1 can attend to word 500 as directly as to word 2.'),
      ],
      mc(
        'q4',
        'In self-attention, where do the queries, keys and values come from?',
        ['All three are computed from the same sequence, using different learned linear layers', 'Each word is projected three ways, so words can query one another.'],
        [
          ['The queries come from the output labels only', 'In self-attention, all three come from the input sequence itself.'],
          ['They are fixed random numbers that never change', 'The projections are learned weights.'],
          ['They come from three different datasets', 'They are derived from the same sequence.'],
        ],
      ),
    ),
    piece(
      'Cost: every pair',
      [
        P('Because every position attends to every other, the number of scores for a sequence of length `n` is **n × n**. That is what lets the model connect distant words directly, and also why very long inputs are expensive: doubling the length **quadruples** the attention work.'),
      ],
      predict(
        'q5',
        'A text has 1,000 tokens. What does this print for the number of attention scores in one head?',
        'n = 1000\nprint(n * n)',
        ['1000000', 'Every one of the 1,000 tokens scores against all 1,000 tokens, which makes 1,000,000 scores.'],
        [
          ['1000', 'That would be one score per token. Attention compares every pair.'],
          ['2000', 'Doubling is not how the cost grows. It is quadratic.'],
          ['500000', 'That is half of the real number. Each ordered pair is scored.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Multi-head attention and masks',
      [
        P('One attention pattern is not enough, since words relate in many ways (grammar, meaning, position). **Multi-head attention** runs several attention operations **in parallel** with different learned projections, called heads, and joins their results. Different heads often specialise in different relationships.'),
        P('A **causal mask** is used when generating text: each position is only allowed to look at itself and **earlier** positions, never at the future. The scores for the future are set to minus infinity before softmax, so they get zero weight.'),
        TABLE(
          ['Position', 'May attend to'],
          ['1', '1'],
          ['2', '1, 2'],
          ['3', '1, 2, 3'],
        ),
      ],
      mc(
        'q6',
        'Why does a text-generating model use a causal mask in its attention?',
        ['During training, it must not see the next words it is trying to predict, otherwise it could just copy them', 'Masking the future keeps training honest and matches how generation works at run time.'],
        [
          ['To make the sequence shorter', 'Masking does not change the length.'],
          ['To remove the need for softmax', 'Softmax is still used on the allowed positions.'],
          ['To speed up the optimizer', 'The mask is about what can be seen, not about the optimizer.'],
        ],
      ),
    ),
  ],
  summary: [
    'Attention removes the one-vector bottleneck: the model can look at every input position and weigh what matters.',
    'Queries are compared with keys to give scores, softmax turns the scores into weights, and the output is the weighted sum of the values.',
    'Scores are divided by √d to keep softmax healthy. Self-attention lets every position attend to every other position of the same sequence.',
    'The cost is n² scores. Multi-head attention captures different relationships, and a causal mask hides the future when generating.',
  ],
  goDeeper: [PAPER, BAHDANAU, D2L],
})
