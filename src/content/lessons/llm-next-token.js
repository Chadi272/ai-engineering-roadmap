import { CODE, FLOW, NOTE, P, TABLE, arrange, lesson, mc, piece, predict } from '../kit.js'

const CS336 = { label: 'Stanford CS336: Language Modeling from Scratch', url: 'https://cs336.stanford.edu/' }
const MAKEMORE = { label: 'makemore: a character-level language model (repo in your folder)', local: '03_Deep_Learning/repos/nn-zero-to-hero/lectures/makemore' }
const D2L = { label: 'Dive into Deep Learning, language models (PDF in your folder)', local: '03_Deep_Learning/pdfs/Dive_into_Deep_Learning.pdf' }

export default lesson({
  id: 'llm-next-token',
  title: 'Next-token prediction',
  module: 'genai',
  topic: 'llm-fundamentals',
  minutes: 6,
  pieces: [
    piece(
      'One simple task',
      [
        P('At its core, a large language model does one thing: given the tokens so far, it outputs a **probability for every token in its vocabulary** for what comes next. That is all. Everything impressive, from answering questions to writing code, comes from doing this single task extremely well.'),
        TABLE(
          ['Text so far', 'Possible next tokens', 'Probability'],
          ['The capital of France is', ' Paris', '0.92'],
          ['', ' a', '0.02'],
          ['', ' the', '0.01'],
          ['', '(thousands of others)', '0.05 together'],
        ),
        NOTE('The probabilities across the whole vocabulary always add up to 1. The model produces them with a softmax, as you saw in the deep learning module.'),
      ],
      mc(
        'q1',
        'What does a language model output at each step?',
        ['A probability for every token in its vocabulary, for what comes next', 'Choosing a token from that distribution produces the next piece of text.'],
        [
          ['One complete sentence', 'The model produces one token at a time.'],
          ['A fact retrieved from a database', 'A plain model has no database lookup. It predicts from patterns it learned.'],
          ['A yes or no answer', 'The output is a distribution over the whole vocabulary.'],
        ],
      ),
      { goDeeper: [CS336, D2L] },
    ),
    piece(
      'Generation is a loop',
      [
        P('To produce a whole answer, the model is run **repeatedly**. Each time, one token is chosen from the distribution and **appended to the input**, and then the model runs again with the longer text. This is called **autoregressive** generation. It stops when the model produces an end-of-sequence token, or when it reaches a length limit.'),
        FLOW(['Prompt tokens'], ['Model: probabilities for the next token'], ['Pick one token'], ['Append it to the text'], ['Repeat until the end token']),
      ],
      arrange(
        'q2',
        'Put the steps of generating text in order.',
        [
          [0, 'Tokenize the prompt'],
          [0, 'Run the model to get next-token probabilities'],
          [0, 'Pick a token from the probabilities'],
          [0, 'Append the token to the text so far'],
          [0, 'Repeat until an end token or the length limit'],
        ],
        {
          solution: 'Tokenize, run the model, pick a token, append, repeat',
          correct: 'Yes. Each new token depends on all of the tokens before it, which is why this is called autoregressive.',
          wrong: 'The model needs tokens to read before it can predict, and a new token has to be chosen and appended before the next step.',
        },
      ),
    ),
    piece(
      'Greedy choice',
      [
        P('The simplest way to pick is **greedy decoding**: always take the most probable token. It is deterministic, but can be repetitive and dull. The next lesson covers sampling methods that bring in controlled randomness.'),
      ],
      predict(
        'q3',
        'The model assigns these probabilities to the next token. What does greedy decoding print?',
        'probs = {"Paris": 0.92, "a": 0.02, "the": 0.01, "London": 0.005}\nprint(max(probs, key=probs.get))',
        ['Paris', 'Greedy decoding takes the token with the highest probability, which is "Paris" (0.92).'],
        [
          ['a', 'That has a probability of only 0.02.'],
          ['0.92', 'That is the probability. Decoding picks the token itself.'],
          ['London', 'London has the lowest probability of the four.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'How it is trained',
      [
        P('Training uses the same task on a massive amount of text. For every position in a document, the model predicts the next token, and the loss is the **cross-entropy** between its probabilities and the token that actually came next (exactly the loss you met in deep learning). No human labels are needed, because the text itself supplies the answers. This is called **self-supervised learning**, and it is why models can learn from trillions of tokens.'),
        CODE('# for text "The cat sat"\ninput:  The   cat\ntarget: cat   sat       # each token is the label for the one before'),
      ],
      mc(
        'q4',
        'Why does next-token prediction scale to enormous datasets without human labelling?',
        ['The text itself provides the labels: each next token is the correct answer for the tokens before it', 'Any text can become training data automatically.'],
        [
          ['Humans label every token by hand', 'That would be far too slow for trillions of tokens.'],
          ['The model labels the data by guessing', 'The labels come from the real text, not from guesses.'],
          ['It needs no data at all', 'It needs a huge amount of text.'],
        ],
      ),
    ),
    piece(
      'Measuring quality: perplexity',
      [
        P('To measure a language model, look at how much probability it gave to the **real** next tokens. **Perplexity** turns the average loss into a more intuitive number: roughly **how many equally likely choices the model was torn between** at each step. Lower is better. A perplexity of 4 means the model was as unsure as if it were picking between 4 equally likely tokens.'),
        CODE('perplexity = exp(average negative log probability of the true tokens)'),
      ],
      predict(
        'q5',
        'On three tokens, the model gave the true tokens the probabilities 0.5, 0.25 and 0.125. What does this print for the perplexity?',
        'import math\nprobs = [0.5, 0.25, 0.125]\nnll = [-math.log(p) for p in probs]\nprint(round(math.exp(sum(nll) / len(nll)), 2))',
        ['4.0', 'The average negative log probability is 1.386, and exp(1.386) = 4. These probabilities are 2⁻¹, 2⁻² and 2⁻³, so the typical uncertainty is 2² = 4 equally likely choices.'],
        [
          ['0.25', 'That is one of the probabilities. Perplexity combines all of them and is not below 1.'],
          ['2.0', 'That is the geometric mean in the wrong direction. Work from the average of the log probabilities.'],
          ['0.29', 'That is a rounded average of the probabilities, which is not perplexity.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Why predicting text gives so much',
      [
        P('Predicting the next token well sounds shallow, but it is demanding. To continue "The capital of France is", the model must have absorbed geography. To continue a proof, it must follow logic. To continue code, it must track syntax and meaning. So a model that predicts text very well must have learned a lot about the world, language and reasoning.'),
        P('But there is an important limit: the model is trained to produce **plausible** continuations, which is not the same as **true** ones. This gap is the root of hallucinations, which a later lesson covers.'),
      ],
      mc(
        'q6',
        'Why can a model trained only on next-token prediction answer questions it was never explicitly taught?',
        ['Predicting text well across many topics forces it to learn facts, patterns and reasoning that transfer to new questions phrased as text to continue', 'A question followed by an answer is just another kind of text to continue.'],
        [
          ['It looks the answers up in a hidden database', 'A plain language model has no lookup. Its knowledge sits in its weights.'],
          ['It has a separate program for each question', 'The same network handles all inputs.'],
          ['It is told the answer by the user', 'The user supplies only the prompt.'],
        ],
      ),
    ),
  ],
  summary: [
    'An LLM outputs a probability for every vocabulary token for what comes next, and generation repeats this, appending each chosen token.',
    'Greedy decoding picks the most likely token. Sampling methods add controlled randomness.',
    'Training is self-supervised: the text supplies the labels, and the loss is cross-entropy on the true next token.',
    'Perplexity measures how surprised the model was by real text. Plausible is not the same as true.',
  ],
  goDeeper: [CS336, MAKEMORE, D2L],
})
