// GenAI boss level (Detective): the chatbot invented a policy.
export default {
  id: 'invented-policy',
  title: 'Case: the chatbot invented a policy',
  module: 'genai',
  minutes: 9,
  brief:
    'A retailer\'s support chatbot told a customer, in writing, that they could return an opened item within 30 days for a full refund. No such policy exists: returns are 14 days and opened items are excluded. The customer has quoted it to the complaints team. The bot uses RAG over the real policy documents, and it cited a real document. Work out how a grounded system produced an ungrounded answer, and how to stop it.',
  evidence: [
    {
      id: 'transcript',
      title: 'The conversation',
      sub: 'What the customer saw',
      kind: 'rows',
      rows: [
        { id: 't-q', k: 'Customer asked', v: '"I opened the box. Can I still return it within 30 days?"' },
        { id: 't-a', k: 'Bot answered', v: '"Yes, opened items can be returned within 30 days for a full refund [returns-policy.pdf]."', key: true },
        { id: 't-cite', k: 'Citation shown', v: 'returns-policy.pdf (a real document that exists)' },
      ],
    },
    {
      id: 'retrieved',
      title: 'What was actually retrieved',
      sub: 'The 3 chunks sent to the model',
      kind: 'code',
      lines: [
        { id: 'r1', text: '[1] returns-policy.pdf p.2: "Returns are accepted within 14 days of delivery."' },
        { id: 'r2', text: '[2] returns-policy.pdf p.2: "Opened items are excluded from the returns scheme."', key: true },
        { id: 'r3', text: '[3] shipping-faq.md: "Most deliveries arrive within 30 days for international orders."', key: true },
      ],
    },
    {
      id: 'prompt',
      title: 'The answering prompt',
      sub: 'As sent to the model',
      kind: 'code',
      lines: [
        { id: 'p1', text: 'You are a friendly, helpful support assistant for an online shop.' },
        { id: 'p2', text: 'Always give the customer a clear, positive answer.', key: true },
        { id: 'p3', text: 'Here are some documents:' },
        { id: 'p4', text: '{chunks}' },
        { id: 'p5', text: 'Question: {question}' },
      ],
    },
    {
      id: 'settings',
      title: 'Generation settings',
      sub: 'Configuration',
      kind: 'rows',
      rows: [
        { id: 's-temp', k: 'Temperature', v: '1.0' },
        { id: 's-model', k: 'Model', v: 'A current instruction-tuned model' },
        { id: 's-check', k: 'Post-answer verification', v: 'None', key: true },
        { id: 's-cite', k: 'How citations are produced', v: 'The model writes the file name itself, in free text', key: true },
      ],
    },
    {
      id: 'retrieval-quality',
      title: 'Retrieval check',
      sub: 'Was the right material found?',
      kind: 'bars',
      rows: [
        { id: 'q-recall', k: 'Context recall on the evaluation set (did the needed text get retrieved?)', v: 0.93, key: true },
        { id: 'q-faith', k: 'Faithfulness on the evaluation set (were answers supported?)', v: 0.46, key: true },
        { id: 'q-rel', k: 'Answer relevance on the evaluation set', v: 0.91 },
      ],
    },
    {
      id: 'eval-set',
      title: 'The evaluation set',
      sub: 'What it contains',
      kind: 'rows',
      rows: [
        { id: 'e-n', k: 'Number of questions', v: '60' },
        { id: 'e-unans', k: 'Questions whose answer is deliberately absent', v: '0', key: true },
        { id: 'e-edge', k: 'Edge cases that contradict the customer\'s assumption', v: '0' },
      ],
    },
  ],
  keyClues: [
    { id: 'r2', why: 'The retrieved context explicitly excludes opened items, so the answer contradicts the material it was given. This is a generation failure, not a retrieval one.' },
    { id: 'p2', why: '"Always give the customer a clear, positive answer" instructs the model to be agreeable, with nothing telling it to stay within the documents or to deliver bad news.' },
    { id: 'r3', why: 'The "30 days" the bot used came from an unrelated shipping chunk. The model stitched together numbers from different documents.' },
    { id: 'q-faith', why: 'Faithfulness of 0.46 with context recall of 0.93 says the pipeline retrieves well and then invents. This was measurable before the incident.' },
    { id: 's-cite', why: 'The model writes citations as free text, so a citation proves nothing about whether the claim came from that document.' },
  ],
  hints: [
    'Read the retrieved chunks. Was the correct information in front of the model when it answered?',
    'Read the prompt line by line, and ask what it tells the model to do when the honest answer is "no".',
    'Where could the number 30 have come from? Look across all three chunks.',
    'Compare the two evaluation scores: one is high and one is low. What does that pattern mean?',
  ],
  verdict: {
    cause: {
      prompt: 'Why did the bot state a policy that does not exist?',
      options: [
        { id: 'a', text: 'Retrieval worked, but the prompt told the model to always be positive and never to stay within the documents, so it blended an unrelated "30 days" into an agreeable answer and wrote its own citation.' },
        { id: 'b', text: 'Retrieval failed to find the returns policy, so the model had to answer from memory.' },
        { id: 'c', text: 'The returns policy document is out of date and really does say 30 days.' },
        { id: 'd', text: 'The embedding model is too small for this corpus.' },
      ],
      answer: 'a',
      explain: {
        correct: 'The correct text was retrieved and then overridden. "Always give a clear, positive answer" with no grounding rule and no refusal path pushes the model towards agreeing with the customer, and the stray "30 days" from the shipping document gave it a number to agree with. The citation was free text, so it carried no guarantee.',
        wrong: {
          b: 'Chunks [1] and [2] contain exactly the right rules, and context recall is 0.93. Retrieval did its job.',
          c: 'The retrieved text says 14 days and excludes opened items. Nothing suggests the document is wrong.',
          d: 'Retrieval quality is high. The failure is in the generation step.',
        },
      },
    },
    fix: {
      prompt: 'What is the right fix?',
      options: [
        { id: 'a', text: 'Rewrite the prompt to answer only from the context with an explicit refusal path and no "always be positive" rule, lower the temperature, verify each claim against the retrieved chunks before sending, build citations in code from the chunk ids, and add unanswerable and edge cases to the evaluation set.' },
        { id: 'b', text: 'Replace the embedding model and increase the number of retrieved chunks to 20.' },
        { id: 'c', text: 'Fine-tune the model on the returns policy so it memorises the rules.' },
        { id: 'd', text: 'Add "please do not hallucinate" to the end of the prompt.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Each part addresses something that actually failed: the prompt caused the agreeableness, the temperature added randomness, nothing checked the claims, the citation was unverifiable, and the evaluation set could never have caught this because it had no contradicting cases.',
        wrong: {
          b: 'Retrieval was already working, and 20 chunks would add noise and cost without touching the cause.',
          c: 'The rules were already in the context and were ignored. Putting them in the weights also makes them uncitable and stale after the next policy change.',
          d: 'A polite request is not a control. The structural problems (a conflicting instruction, no verification, fabricated citations) would all remain.',
        },
      },
    },
  },
  lesson:
    'A citation is not evidence, and good retrieval does not guarantee a grounded answer. Instructions that reward agreeableness will beat the documents, so ground the prompt explicitly, give the model an honest way to say no, build citations in code from the chunks you actually sent, verify claims before they reach a customer, and put contradicting and unanswerable cases in your evaluation set so this failure is measurable before it is reported.',
  points: { cause: 35, fix: 35 },
  goDeeper: [
    { label: 'Anthropic prompt engineering tutorial: avoiding hallucinations (notebook in your folder)', local: '04_Generative_AI/repos/prompt-eng-interactive-tutorial/Anthropic 1P/08_Avoiding_Hallucinations.ipynb' },
    { label: 'Es et al. 2023: RAGAS, faithfulness (PDF in your folder)', local: '04_Generative_AI/pdfs/Es_2023_RAGAS.pdf' },
  ],
}
