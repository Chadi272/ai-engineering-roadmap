import { FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const NIST = { label: 'NIST AI Risk Management Framework', url: 'https://www.nist.gov/itl/ai-risk-management-framework' }
const SECURITY = { label: 'Azure AI security best practices', url: 'https://learn.microsoft.com/en-us/azure/security/fundamentals/ai-security-best-practices' }
const GOV = { label: 'azure-foundry-governance (repo in your folder)', local: '06_Cloud_and_Enterprise/repos/azure-foundry-governance' }

export default lesson({
  id: 'sg-responsible-ai',
  title: 'Responsible AI practices',
  module: 'cloud',
  topic: 'security-governance',
  minutes: 8,
  pieces: [
    piece(
      'Engineering decisions, not a values statement',
      [
        P('Responsible AI is often presented as a list of principles, which makes it easy to agree with and hard to act on. The useful framing for an engineer is that each principle corresponds to **specific decisions you make in code and architecture**. This lesson is about those decisions.'),
        TABLE(
          ['Principle', 'The engineering decision behind it'],
          ['Fairness', 'Who is in your evaluation set, and do you measure results per group?'],
          ['Reliability and safety', 'Grounding, refusal, validation, limits, approval gates'],
          ['Privacy and security', 'Minimisation, access filtering, identity, retention'],
          ['Inclusiveness', 'Languages, accessibility, and who the system works badly for'],
          ['Transparency', 'Telling users it is AI, citing sources, explaining limits'],
          ['Accountability', 'A named owner, an appeal route, and audit evidence'],
        ),
        NOTE('If a principle in your organisation\'s framework does not map to a decision you could point at in the codebase or the architecture, it is not yet being implemented.'),
      ],
      mc(
        'q1',
        'What makes a responsible AI principle actually implemented?',
        ['It corresponds to a specific decision visible in the code, the architecture or the evaluation set', 'A principle without a decision is an aspiration.'],
        [
          ['It appears in the company\'s published values', 'Publication is not implementation.'],
          ['Everyone on the team agrees with it', 'Agreement is not a control.'],
          ['It is covered by the platform provider', 'The provider cannot make your product decisions.'],
        ],
      ),
      { goDeeper: [NIST] },
    ),
    piece(
      'Fairness, measured not assumed',
      [
        P('Models perform **unevenly** across groups, dialects, names, writing styles and languages, and an aggregate score hides that completely. The practical requirement is to measure per **slice**, which means deliberately building slices into your evaluation set.'),
        TABLE(
          ['Slice', 'Why it often differs'],
          ['Language and dialect', 'Training data is unevenly distributed'],
          ['Names and places', 'Unfamiliar names are handled worse'],
          ['Writing style', 'Non-native, informal or very brief phrasing'],
          ['Domain or product line', 'Uneven documentation coverage'],
          ['Accessibility needs', 'Long, dense answers serve some users badly'],
        ),
      ],
      predict(
        'q2',
        'Overall accuracy is 0.90. On two slices it is 0.94 and 0.62. What does this print for the overall figure and the gap between the slices?',
        'overall, best, worst = 0.90, 0.94, 0.62\nprint(overall, round(best - worst, 2))',
        ['0.9 0.32', 'A healthy 90% overall conceals a 32-point gap between groups. Only slicing reveals it, and only a slice-aware evaluation set makes slicing possible.'],
        [
          ['0.9 0.9', 'The gap is the difference between the slices.'],
          ['0.78 0.32', 'The overall figure is what was measured: 0.90.'],
          ['0.32 0.9', 'The values are reversed.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Transparency, concretely',
      [
        P('Transparency is three specific product decisions, each small and each frequently omitted. **Disclose** that the user is interacting with an AI system. **Cite** where an answer came from. **State the limits**, including what it cannot do and when it should not be relied on.'),
        TABLE(
          ['Decision', 'What good looks like'],
          ['Disclosure', '"You are chatting with an AI assistant" and a route to a person'],
          ['Citations', 'Document, section and a link, built from the chunks actually used'],
          ['Uncertainty', '"I could not find this in the handbook" rather than a guess'],
          ['Limits', '"I cannot advise on employment matters: contact HR"'],
          ['Provenance of actions', '"Drafted by the assistant, reviewed by Sam"'],
        ),
        NOTE('Citations built from the chunks you actually sent are both a transparency feature and your best debugging tool. Build them once and both audiences are served.'),
      ],
      mc(
        'q3',
        'Why are citations built from the chunks actually sent better than citations the model writes freely?',
        ['They are verifiable and reflect what the answer was based on, which serves both the user and your debugging', 'A model-written citation proves nothing.'],
        [
          ['They are shorter', 'Length is not the point.'],
          ['They avoid the need for retrieval', 'They come from retrieval.'],
          ['Users prefer links', 'The substantive reason is verifiability.'],
        ],
      ),
    ),
    piece(
      'Human oversight, and designing for the person',
      [
        P('Where a system influences something consequential, a person must be able to **understand, override and appeal**. That is not satisfied by a human who clicks approve on a queue they cannot evaluate. Design for the reviewer: give them the evidence, the uncertainty, the time, and the authority to say no.'),
        FLOW(['The proposal, in plain words'], ['The evidence it rests on'], ['The uncertainty'], ['Approve, edit or reject'], ['An appeal route for the affected person']),
        TABLE(
          ['Requirement', 'Why it is often missed'],
          ['Enough information to judge', 'Queues show a decision without its basis'],
          ['Enough time to judge', 'Volume forces rubber-stamping'],
          ['Real authority to reject', 'Rejection is sometimes harder than approval'],
          ['An appeal route for the affected person', 'Nobody builds it until someone complains'],
          ['Measuring the intervention rate', 'Without it, rubber-stamping is invisible'],
        ),
      ],
      mc(
        'q4',
        'A reviewer approves 1,200 decisions a day in a queue. What is the likely reality?',
        ['They cannot be meaningfully evaluating each one, so the oversight is nominal and the intervention rate will show it', 'Volume makes real review impossible.'],
        [
          ['Oversight is working well, given the throughput', 'Throughput is evidence against real review.'],
          ['The system must be very accurate', 'Approval volume says nothing about accuracy.'],
          ['The reviewer should be replaced by a model', 'That removes oversight rather than fixing it.'],
        ],
      ),
    ),
    piece(
      'Accessibility and inclusion',
      [
        P('Two things an AI product can do badly that rarely appear on a risk register. **Language**: an assistant that works well in English and poorly in the languages your users actually speak is excluding people, and only a sliced evaluation shows it. **Accessibility**: long, dense, markdown-heavy answers are hard to use with a screen reader, and streaming output can be disorienting if it is not announced properly.'),
        TABLE(
          ['Concern', 'Design response'],
          ['Languages your users speak', 'Evaluate per language; choose models accordingly'],
          ['Screen readers', 'Structured headings, plain text alternatives, sensible reading order'],
          ['Streaming output', 'Announce completion; do not rely on visual motion alone'],
          ['Dense answers', 'Offer a short answer first, detail on request'],
          ['Colour and contrast in generated content', 'Do not encode meaning in colour alone'],
        ),
      ],
      mc(
        'q5',
        'Your users ask questions in four languages. What does a responsible evaluation set look like?',
        ['It includes real questions in all four languages, scored separately, so uneven quality is visible', 'Slicing by language is what reveals exclusion.'],
        [
          ['English questions only, since the model is multilingual', 'Multilingual capability is uneven, and unmeasured here.'],
          ['Machine-translated English questions', 'Translated questions do not reflect how people actually write.'],
          ['One question per language, as a sample', 'Too few to measure anything.'],
        ],
      ),
    ),
    piece(
      'What to do when it goes wrong',
      [
        P('Finally, the practice that distinguishes a responsible team: a plan for failure that exists **before** the failure. It needs a way to turn the system off, a way to explain what happened, a route for affected people, and a record that feeds back into the evaluation set.'),
        TABLE(
          ['Element', 'Why'],
          ['A kill switch', 'Turn the feature off without a deployment'],
          ['A named owner on call', 'Someone responds'],
          ['Traces to reconstruct what happened', 'An explanation rather than a guess'],
          ['A route for affected people', 'Remedy, not only apology'],
          ['A post-incident evaluation case', 'The same failure cannot silently return'],
          ['A disclosure decision', 'Who must be told, and when'],
        ),
        NOTE('A feature flag that disables the AI path and falls back to a human or a simpler flow is the single most valuable safety mechanism you can build, and it takes an afternoon.'),
      ],
      mc(
        'q6',
        'Which single mechanism gives the most safety value for the least effort?',
        ['A feature flag that disables the AI path and falls back to a human or simpler flow, without a deployment', 'It bounds every unknown failure immediately.'],
        [
          ['A larger model', 'It does not bound failure.'],
          ['A longer system prompt about safety', 'Not a control.'],
          ['More retrieved chunks', 'Unrelated to failure containment.'],
        ],
      ),
      { goDeeper: [SECURITY, GOV] },
    ),
  ],
  summary: [
    'Each responsible AI principle corresponds to a specific engineering decision: if you cannot point at the decision, the principle is not implemented.',
    'Fairness requires sliced evaluation, because an aggregate score hides large gaps between groups, languages and styles.',
    'Transparency is disclosure, verifiable citations built from the chunks actually used, honest uncertainty and stated limits.',
    'Design for the human reviewer (evidence, time, authority, appeal), evaluate per language and for accessibility, and build a kill switch and an incident plan before you need them.',
  ],
  goDeeper: [NIST, SECURITY, GOV],
})
