import { CODE, FLOW, NOTE, P, TABLE, arrange, fixbug, lesson, mc, piece, predict, snippet } from '../kit.js'

const DEEPEVAL = { label: 'DeepEval repository in your folder (evaluation framework)', local: '04_Generative_AI/repos/deepeval' }

export default lesson({
  id: 'test-ai-outputs',
  title: 'Testing AI features with unpredictable outputs',
  module: 'foundation',
  topic: 'testing',
  minutes: 7,
  pieces: [
    piece(
      'The problem with exact matches',
      [
        P('Ordinary tests expect one exact answer: `add(2, 3)` is always 5. A language model can word the same correct answer in many ways, and may answer differently each time you ask. A test such as `assert reply == "Refunds take 5 days."` will fail the moment the model says "You will get your refund within 5 days."'),
        P('So for AI features you test **properties** of the answer, not its exact words.'),
      ],
      mc(
        'q1',
        'A test asserts that a chatbot\'s reply equals one exact sentence. The reply is correct but worded differently, and the test fails. What is the best change?',
        ['Check properties of the reply, such as whether it mentions the key fact, instead of the exact wording', 'Several wordings can be correct, so a good test checks what must be true, such as "mentions 5 days", not how it is phrased.'],
        [
          ['Make the model repeat the same sentence forever', 'That would make the feature useless, and the real issue is a brittle test.'],
          ['Delete the test', 'Then nothing protects the behaviour. Better to test a property.'],
          ['Make the test compare the first letter only', 'That would pass for nearly any reply and would catch almost nothing.'],
        ],
      ),
      { goDeeper: [DEEPEVAL] },
    ),
    piece(
      'Property checks',
      [
        P('Useful property checks include: the answer **contains** a required fact, it does **not** contain forbidden content (such as an internal system prompt), it is **valid JSON** when JSON was requested, and its **length** is within limits.'),
        CODE('def test_refund_answer(answer):\n    text = answer("How long do refunds take?").lower()\n    assert "5" in text\n    assert "days" in text'),
      ],
      snippet(
        'q2',
        'The reply is stored in `text`, already lower-cased. Write the assertion that the word "refund" appears in it.',
        {
          placeholder: 'assert ...',
          accept: ['assert "refund" in text', "assert 'refund' in text"],
          hint: 'Use `in` to test that one string is inside another.',
          near: [[/^asserttext=="refund"$/, '`==` would require the whole reply to be exactly "refund". To check that the word appears somewhere inside it, use `in`.']],
          correct: 'Yes. `in` tests whether the word occurs anywhere in the text.',
          wrong: 'Not quite. Use `assert`, the word in quotes, then `in`, then the variable.',
        },
      ),
    ),
    piece(
      'Fixing a brittle test',
      [
        P('This test is far too strict. It works only if the model happens to use exactly these words and exactly this capitalisation.'),
      ],
      fixbug(
        'q3',
        'The model answers correctly but words it differently each time, so the test keeps failing. Find the line, then pick the fix.',
        [
          [0, 'def test_capital():'],
          [1, 'reply = ask("What is the capital of France?")'],
          [1, 'assert reply == "The capital of France is Paris."'],
        ],
        3,
        'assert "paris" in reply.lower()',
        [
          ['assert len(reply) > 0', 'This passes for any non-empty reply, including a wrong one. It checks almost nothing.'],
          ['assert reply == "paris"', 'An exact match on a single word is still brittle, and the real reply is a full sentence.'],
          ['assert True', 'This can never fail, so it protects nothing.'],
        ],
        {
          lineWhy: { 1: 'The function name is fine.', 2: 'Asking the question is the right way to arrange the test.' },
          correct: 'The fact that matters is that the answer mentions Paris. Lower-casing the reply removes capitalisation as a source of failures.',
        },
      ),
    ),
    piece(
      'Structured output',
      [
        P('When you ask for JSON, you can test the **shape** exactly, even though the content varies. Parse the reply, then check that the required keys exist and have the right types.'),
      ],
      predict(
        'q4',
        'What does this print?',
        'import json\n\nreply = \'{"sentiment": "positive", "score": 0.9}\'\ndata = json.loads(reply)\nprint(sorted(data), isinstance(data["score"], float))',
        ["['score', 'sentiment'] True", 'The reply has the two keys, which `sorted` lists alphabetically, and `0.9` is a float.'],
        [
          ["['sentiment', 'score'] True", '`sorted` puts the keys in alphabetical order, so `score` comes before `sentiment`.'],
          ["['score', 'sentiment'] False", '`0.9` is parsed as a float, so the check is true.'],
          ['An error, since JSON is only text', '`json.loads` turns the text into a dict, so the code runs normally.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Evaluating on a set of examples',
      [
        P('One test says little about a probabilistic system. Instead run many **example questions** and measure the **share that pass**. You then say "at least 90% of answers contain the right fact", and a drop below that fails the check.'),
        FLOW(['A fixed set of 100 example questions'], ['Run the feature on each'], ['Score every answer with simple checks'], ['Pass rate above the threshold?']),
      ],
      arrange(
        'q5',
        'Tap the lines in order to compute the pass rate over a list of cases.',
        [
          [0, 'passed = 0'],
          [0, 'for question, fact in cases:'],
          [1, 'if fact in ask(question).lower():'],
          [2, 'passed += 1'],
          [0, 'rate = passed / len(cases)'],
        ],
        {
          solution: 'passed = 0  →  for  →  if fact in answer  →  passed += 1  →  rate',
          correct: 'Right. Start the counter, loop through the cases, count the answers that contain the fact, and divide by the number of cases at the end.',
          wrong: 'Not yet. Set the counter before the loop, count inside the `if` that sits inside the `for`, and work out the rate after the loop.',
          verify: [{ py: 'cases = [("a", "x"), ("b", "y")]\ndef ask(q):\n    return "the answer x" if q == "a" else "nothing"\npassed = 0\nfor question, fact in cases:\n    if fact in ask(question).lower():\n        passed += 1\nrate = passed / len(cases)\nprint(rate)', expect: '0.5' }],
        },
      ),
    ),
    piece(
      'Judges and regressions',
      [
        P('For qualities that are hard to check with simple rules, such as "is the answer helpful and faithful to the documents?", teams use another model as a **judge** to score answers. Judges are useful but imperfect, so you check them against human ratings. You will study this properly in the Generative AI module.'),
        TABLE(
          ['Kind of test', 'Good for', 'Weakness'],
          ['Exact match', 'Fixed outputs', 'Brittle for AI text'],
          ['Property checks', 'Required facts, formats, safety', 'Cannot judge quality'],
          ['Pass rate on a test set', 'Spotting regressions', 'Needs good examples'],
          ['Model as judge', 'Style and faithfulness', 'Can be biased or inconsistent'],
        ),
        NOTE('Whenever you change a prompt or a model, re-run the same example set and compare the pass rate. That is how you notice a regression.'),
      ],
      mc(
        'q6',
        'You change your chatbot\'s prompt to make it friendlier. How do you find out whether you made answers worse?',
        ['Run the same fixed set of example questions before and after, and compare the pass rates', 'Using the same examples makes the two results comparable, so a drop shows up as a number.'],
        [
          ['Try one question by hand', 'One example can look fine while many others got worse.'],
          ['Assume friendlier prompts are always better', 'A change can help some cases and hurt others. Measure it.'],
          ['Wait for users to complain', 'That finds regressions only after real users have been hurt.'],
        ],
      ),
    ),
  ],
  summary: [
    'Exact-match tests are brittle for AI text. Test properties instead: required facts, forbidden content, valid structure and length.',
    'For JSON output, parse it and check the keys and types, which can be tested exactly.',
    'Run a fixed set of examples and track the pass rate, so changes to a prompt or model show up as a measurable difference.',
    'A second model can act as a judge for hard-to-check qualities, but it needs checking too.',
  ],
  goDeeper: [DEEPEVAL, { label: 'Anthropic: Building Effective Agents (evaluation advice)', url: 'https://www.anthropic.com/research/building-effective-agents' }],
})
