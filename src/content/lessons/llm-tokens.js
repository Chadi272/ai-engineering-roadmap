import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const KARPATHY = { label: 'Let\'s build the GPT tokenizer (lecture, in your folder)', local: '03_Deep_Learning/repos/nn-zero-to-hero/lectures' }
const CS336 = { label: 'Stanford CS336: Language Modeling from Scratch', url: 'https://cs336.stanford.edu/' }
const TIKTOKEN = { label: 'tiktoken: a fast tokenizer library (GitHub)', url: 'https://github.com/openai/tiktoken' }

export default lesson({
  id: 'llm-tokens',
  title: 'Tokens and tokenization',
  module: 'genai',
  topic: 'llm-fundamentals',
  minutes: 6,
  pieces: [
    piece(
      'Models read tokens, not words',
      [
        P('A language model never sees letters or words directly. Text is first cut into pieces called **tokens**, and each token is replaced by an integer id from a fixed **vocabulary** (often 30,000 to 250,000 entries). The model reads and writes sequences of these ids.'),
        FLOW(['Text'], ['Tokenizer splits it'], ['Token ids'], ['Model'], ['Token ids out'], ['Tokenizer joins them back into text']),
        P('A token is usually a **common chunk of text**: a whole short word ("the"), part of a longer word ("un", "believ", "able"), a piece of punctuation, or even a space plus a word. Rare words are split into several tokens.'),
      ],
      mc(
        'q1',
        'Why do language models use tokens instead of whole words or single characters?',
        ['Subword tokens are a compromise: the vocabulary stays a manageable size, but any word, even a rare or new one, can still be written from pieces', 'Words alone would need an enormous vocabulary and could not handle unseen words. Characters alone would make sequences very long.'],
        [
          ['Tokens are always exactly one word long', 'Tokens vary: some are whole words, many are parts of words.'],
          ['Characters cannot be turned into numbers', 'They can, but sequences would become very long and harder to model.'],
          ['Tokenization makes the text shorter than the original in every case', 'Not always. A rare word can turn into several tokens.'],
        ],
      ),
      { goDeeper: [CS336, KARPATHY] },
    ),
    piece(
      'Byte pair encoding: how the vocabulary is built',
      [
        P('Most modern tokenizers use some form of **byte pair encoding (BPE)**. Start with single characters (or bytes). Then repeat: find the **most frequent pair** of neighbouring tokens in the training text, **merge** it into one new token, and add it to the vocabulary. Keep going until the vocabulary reaches the wanted size.'),
        P('Frequent chunks (" the", "ing", ".com") quickly become single tokens. Rare strings stay split into small pieces.'),
      ],
      predict(
        'q2',
        'This finds the most frequent pair of neighbouring characters, which is the first step of BPE. What does this print?',
        'from collections import Counter\ns = "aaabdaaabac"\npairs = Counter(zip(s, s[1:]))\nprint(pairs.most_common(1)[0])',
        ["(('a', 'a'), 4)", 'The pair "aa" appears 4 times (twice in each "aaa"). BPE would merge it into a new single token next.'],
        [
          ["(('a', 'b'), 2)", 'The pair "ab" appears only twice. "aa" is more frequent.'],
          ["('a', 4)", 'The result is a pair of characters with its count, not one character.'],
          ["(('b', 'd'), 1)", 'That pair appears once, and is far from the most frequent.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Counting tokens: why it matters',
      [
        P('Tokens are the unit of **cost, speed and memory**. APIs charge per token (input and output priced separately), the **context window** is a limit measured in tokens, and generation time grows with the number of output tokens.'),
        TABLE(
          ['Rule of thumb for English', 'Approximately'],
          ['1 token', '4 characters, or about three-quarters of a word'],
          ['100 tokens', 'About 75 words'],
          ['1,000 tokens', 'About 750 words, roughly a page and a half'],
        ),
        NOTE('This is only a rule of thumb. Always count with the real tokenizer of your model, because different models split text differently.'),
      ],
      predict(
        'q3',
        'A prompt has 1,500 tokens, and the model costs $3 per million input tokens. What does this print for the input cost in dollars?',
        'tokens = 1500\nprice_per_million = 3\nprint(tokens * price_per_million / 1_000_000)',
        ['0.0045', '1,500 tokens is 0.0015 of a million, so the cost is 0.0015 × $3 = $0.0045, under half a cent. At thousands of requests per day, costs add up.'],
        [
          ['4.5', 'That would be the cost of 1.5 million tokens. This prompt is only 1,500 tokens.'],
          ['0.045', 'That is ten times too much. Divide by a million, not by a hundred thousand.'],
          ['3.0', 'That is the price per million tokens, not the cost of this prompt.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Quirks that come from tokenization',
      [
        P('Because models see tokens, not letters, some tasks are surprisingly hard: **counting letters** in a word, **reversing** a string, or **exact arithmetic on long numbers**, since a number may be split into arbitrary chunks. Text in **other languages** and **code with unusual whitespace** often needs more tokens than the same meaning in English, so it costs more and fills the context faster.'),
        TABLE(
          ['Task', 'Why it is tricky'],
          ['How many "r" in "strawberry"?', 'The model sees a few tokens, not individual letters'],
          ['Add two 12-digit numbers', 'Digits are chunked inconsistently'],
          ['Summarise the same text in Hindi vs English', 'The Hindi text may use several times more tokens'],
        ),
      ],
      mc(
        'q4',
        'A model confidently miscounts the letters in a long word. What is the most useful explanation?',
        ['It sees tokens (chunks), not individual letters, so counting letters is not something its input makes easy', 'The task depends on character-level detail that the token view hides.'],
        [
          ['It does not know English', 'It handles English very well. The difficulty is the token view.'],
          ['The word is too short', 'Length is not the issue.'],
          ['The temperature was too low', 'Temperature changes randomness. It does not give the model access to letters.'],
        ],
      ),
    ),
    piece(
      'Tokenizers belong to their model',
      [
        P('A tokenizer and a model are trained together, as a pair. The model\'s embedding table has one row per token id, so using the wrong tokenizer turns the input into nonsense without necessarily raising an error. Always load the tokenizer that matches the model, and count tokens with it, not with a different model\'s tool.'),
        CODE('from transformers import AutoTokenizer\n\ntok = AutoTokenizer.from_pretrained("model-name")\nids = tok.encode("Hello world")\ntext = tok.decode(ids)'),
      ],
      mc(
        'q5',
        'You fine-tune a model but accidentally tokenize the data with a different model\'s tokenizer. What is the likely result?',
        ['The token ids point to the wrong embeddings, so the model effectively receives scrambled text, and training is poor without an obvious error', 'Token ids only mean something with their own vocabulary.'],
        [
          ['Nothing: all tokenizers produce identical ids', 'Different vocabularies map the same text to different ids.'],
          ['The model automatically converts the ids', 'It cannot know which tokenizer produced the ids.'],
          ['Training becomes faster and more accurate', 'Wrong ids make the data meaningless to the model.'],
        ],
      ),
    ),
    piece(
      'Special tokens',
      [
        P('Vocabularies also contain **special tokens** that carry structure instead of text: an end-of-sequence token that tells the model when to stop, markers for the start of a conversation, and role markers that separate system, user and assistant messages. Chat models are trained on text wrapped in a specific **chat template**. If you format a conversation differently from that template, quality can drop.'),
      ],
      snippet(
        'q6',
        'Hugging Face tokenizers can apply the model\'s own chat template. Write the method call on `tok` that formats the list `messages` using that template, as text, ready for generation (use `tokenize=False` and `add_generation_prompt=True`).',
        {
          placeholder: 'tok. ...',
          accept: ['tok.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)', 'tok.apply_chat_template(messages, add_generation_prompt=True, tokenize=False)'],
          hint: 'The method name says what it does: apply the chat template.',
          near: [[/^tok\.apply_chat_template\(messages\)$/, 'That works, but returns token ids by default and does not add the prompt for the assistant\'s turn. Add `tokenize=False` and `add_generation_prompt=True`.']],
          correct: 'Yes. Using the model\'s own template keeps the roles and special tokens exactly as it was trained to expect them.',
          wrong: 'Not quite. Use tok.apply_chat_template(messages, tokenize=False, add_generation_prompt=True).',
        },
      ),
    ),
  ],
  summary: [
    'Models read token ids from a fixed vocabulary of subword pieces. BPE builds the vocabulary by repeatedly merging the most frequent pair.',
    'Tokens set cost, speed and context size. For English, one token is about 4 characters or three-quarters of a word.',
    'Token-level views make letter counting, long arithmetic and some languages harder or more expensive.',
    'Use the tokenizer and chat template that belong to the model, and count tokens with them.',
  ],
  goDeeper: [CS336, KARPATHY, TIKTOKEN],
})
