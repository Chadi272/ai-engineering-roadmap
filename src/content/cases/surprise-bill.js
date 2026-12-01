// Cloud boss level (Detective): the surprise bill.
export default {
  id: 'surprise-bill',
  title: 'Case: the surprise bill',
  module: 'cloud',
  minutes: 9,
  brief:
    'Last month the AI bill was £4,100. This month it is £31,800, and nobody can say why. Traffic is up about 10%, no new features shipped, and the team insists nothing changed. The finance director wants an explanation by Friday. Find where the money went.',
  evidence: [
    {
      id: 'bill',
      title: 'The bill, by month',
      sub: 'Model usage only',
      kind: 'rows',
      rows: [
        { id: 'b-last', k: 'Last month', v: '£4,100' },
        { id: 'b-this', k: 'This month', v: '£31,800', key: true },
        { id: 'b-traffic', k: 'Requests, change month on month', v: '+10% (980,000 to 1,078,000)', key: true },
        { id: 'b-per', k: 'Cost per request', v: '£0.0042 last month, £0.0295 this month', key: true },
      ],
    },
    {
      id: 'tokens',
      title: 'Tokens per request',
      sub: 'Mean, by week',
      kind: 'bars',
      rows: [
        { id: 't-w1', k: 'Week 1: 3,200 input tokens, relative to 40,000', v: 0.08 },
        { id: 't-w2', k: 'Week 2: 3,300 input tokens', v: 0.08 },
        { id: 't-w3', k: 'Week 3: 24,100 input tokens', v: 0.6, key: true },
        { id: 't-w4', k: 'Week 4: 25,600 input tokens', v: 0.64 },
      ],
    },
    {
      id: 'attribution',
      title: 'Cost by feature',
      sub: 'This month, from tagged request logs',
      kind: 'table',
      columns: ['Feature', 'Requests', 'Cost', 'Share'],
      rows: [
        { id: 'a-search', cells: ['Document assistant', '402,000', '£28,900', '91%'], key: true },
        { id: 'a-class', cells: ['Ticket classifier', '610,000', '£1,400', '4%'] },
        { id: 'a-summ', cells: ['Daily summaries', '66,000', '£1,500', '5%'] },
      ],
    },
    {
      id: 'changes',
      title: 'What changed, from the release records',
      sub: 'Document assistant',
      kind: 'code',
      lines: [
        { id: 'c-1', text: 'release 2026-04-02.1   prompts: answer.v6   retrieval: k=4, rerank to 4   index: docs_v3' },
        { id: 'c-2', text: 'release 2026-04-15.2   prompts: answer.v7   retrieval: k=50, rerank to 20  index: docs_v4', key: true },
        { id: 'c-3', text: '  note in the pull request: "improved recall by retrieving more candidates"' },
        { id: 'c-4', text: '  no change to the model or its version' },
      ],
    },
    {
      id: 'quality',
      title: 'Did it help?',
      sub: 'Evaluation results, same set',
      kind: 'rows',
      rows: [
        { id: 'q-before', k: 'Correctness before (k=4, rerank 4)', v: '0.88' },
        { id: 'q-after', k: 'Correctness after (k=50, rerank 20)', v: '0.89', key: true },
        { id: 'q-recall', k: 'Recall@50 before and after', v: '0.94 in both cases: retrieval was never the bottleneck', key: true },
        { id: 'q-gate', k: 'Did the evaluation gate check cost?', v: 'No: quality only' },
      ],
    },
    {
      id: 'ruled-out',
      title: 'Ruled out',
      sub: 'Checks already done',
      kind: 'rows',
      rows: [
        { id: 'x-leak', k: 'Credential leak or unauthorised use', v: 'No: all usage is from the application identity' },
        { id: 'x-model', k: 'Model or price change', v: 'None: same model, same version, same price list' },
        { id: 'x-loop', k: 'Retry storm or agent loop', v: 'No: retry rate unchanged at 0.4%' },
        { id: 'x-region', k: 'Region or capacity change', v: 'None' },
      ],
    },
  ],
  keyClues: [
    { id: 'b-per', why: 'Cost per request rose seven times while traffic rose 10%. The cause is per-request cost, not volume, which immediately rules out growth.' },
    { id: 't-w3', why: 'Mean input tokens jumped from 3,300 to 24,100 in week 3. Something started sending about seven times more context per request.' },
    { id: 'c-2', why: 'The release on 15 April raised retrieval from 4 candidates to 50 and the reranked context from 4 chunks to 20. That is the context increase.' },
    { id: 'a-search', why: 'The document assistant is 91% of the bill on 37% of the requests, which is where to look and where to fix.' },
    { id: 'q-after', why: 'Correctness went from 0.88 to 0.89: one point, for roughly five times the context. The change did not earn its cost.' },
    { id: 'q-recall', why: 'Recall@50 was already 0.94 before the change, so retrieval was never the limiting factor. The extra candidates had nothing to add.' },
  ],
  hints: [
    'Compare the change in traffic with the change in cost per request. Which one explains the bill?',
    'Look at the tokens-per-request chart and find the week it changed.',
    'Read the release records around that week. What did the retrieval settings become?',
    'Then ask the uncomfortable question: did the change actually improve anything?',
  ],
  verdict: {
    cause: {
      prompt: 'Why did the bill rise almost eightfold?',
      options: [
        { id: 'a', text: 'A retrieval change on 15 April raised candidates from 4 to 50 and context from 4 chunks to 20, which multiplied input tokens per request by about seven. Traffic was almost flat, and the evaluation gate checked quality but not cost.' },
        { id: 'b', text: 'Traffic grew, so the bill grew proportionally.' },
        { id: 'c', text: 'A credential leaked and someone else is using the model.' },
        { id: 'd', text: 'The provider raised prices, or the deployment moved to a more expensive model.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Cost per request rose from £0.0042 to £0.0295 while traffic rose 10%. Mean input tokens went from about 3,300 to about 24,100 in the week of the release that raised k from 4 to 50 and the context from 4 chunks to 20. The gate passed it because it only measured quality.',
        wrong: {
          b: 'Traffic rose 10% and the bill rose by a factor of nearly eight. Volume cannot explain it.',
          c: 'All usage comes from the application identity, and the pattern matches an internal change exactly.',
          d: 'The model, version and price list are unchanged.',
        },
      },
    },
    fix: {
      prompt: 'What is the right fix?',
      options: [
        { id: 'a', text: 'Revert to a context size justified by the evaluation evidence (retrieve more candidates if useful, but rerank down to a few chunks), add cost per request and mean prompt tokens to the evaluation gate, and alert on tokens per request.' },
        { id: 'b', text: 'Negotiate a discount with the provider and keep the current settings.' },
        { id: 'c', text: 'Switch to a cheaper model to absorb the larger context.' },
        { id: 'd', text: 'Cap the monthly budget and let requests fail once it is reached.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Retrieving 50 candidates is cheap: sending 20 chunks to the model is not. Reranking down to a few restores the cost while keeping any recall benefit, and adding cost and token-size checks to the gate means the next such change is caught before release rather than on an invoice.',
        wrong: {
          b: 'A discount on spending that buys one point of correctness is still waste.',
          c: 'That hides a five-times context increase that was not earning anything, and a cheaper model may cost quality.',
          d: 'A budget cap is a necessary safety net and not a fix: it would turn the waste into an outage at month end.',
        },
      },
    },
  },
  lesson:
    'When a bill jumps, divide it by requests first: cost per request separates a volume story from a per-request story. Then look at tokens per request by week, and read the release records around the week it moved. The deeper lesson is that an evaluation gate measuring only quality will happily pass a change that buys one point of correctness for five times the context, so gate cost and prompt size alongside quality, and alert on tokens per request.',
  points: { cause: 35, fix: 35 },
  goDeeper: [
    { label: 'AI gateway capabilities in Azure API Management', url: 'https://learn.microsoft.com/en-us/azure/api-management/genai-gateway-capabilities' },
    { label: 'Your lessons: cost and model choice, evaluation gates, observability', local: '06_Cloud_and_Enterprise' },
  ],
}
