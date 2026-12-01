import { FLOW, NOTE, P, TABLE, arrange, lesson, mc, piece } from '../kit.js'

const NIST = { label: 'NIST AI Risk Management Framework', url: 'https://www.nist.gov/itl/ai-risk-management-framework' }
const OWASP = { label: 'OWASP Top 10 for LLM Applications', url: 'https://genai.owasp.org/llm-top-10/' }
const GOV = { label: 'azure-foundry-governance (repo in your folder)', local: '06_Cloud_and_Enterprise/repos/azure-foundry-governance' }

export default lesson({
  id: 'sg-nist-rmf',
  title: 'The NIST AI Risk Management Framework',
  module: 'cloud',
  topic: 'security-governance',
  minutes: 7,
  pieces: [
    piece(
      'What it is, and what it is not',
      [
        P('The **NIST AI Risk Management Framework** is a voluntary framework for managing the risks of AI systems, published by the US National Institute of Standards and Technology. It is **not** a security checklist and not a certification. It is a structure for deciding **which risks matter for a particular system, who owns them, and how you will know**. Organisations use it to make AI risk discussions repeatable rather than ad hoc.'),
        TABLE(
          ['It is', 'It is not'],
          ['A voluntary framework for managing AI risk', 'A regulation or a certification'],
          ['A structure for deciding and documenting', 'A list of technical controls'],
          ['Applicable across the whole lifecycle', 'Specific to language models'],
          ['Useful for making discussions repeatable', 'A substitute for engineering judgement'],
        ),
        NOTE('It is worth knowing because it is widely referenced in enterprise procurement and policy. If a customer or auditor asks how you manage AI risk, this is the vocabulary they are likely to use.'),
      ],
      mc(
        'q1',
        'What is the NIST AI RMF for?',
        ['Providing a structure for identifying, owning, measuring and managing AI risks across a system\'s lifecycle', 'It organises the conversation and the evidence.'],
        [
          ['Certifying that an AI system is safe', 'It is not a certification scheme.'],
          ['Specifying required technical controls', 'It does not prescribe controls.'],
          ['Regulating the use of language models', 'It is voluntary and technology-neutral.'],
        ],
      ),
      { goDeeper: [NIST] },
    ),
    piece(
      'The four functions',
      [
        P('The framework is organised around four functions. They are easiest to remember as a cycle, with **Govern** sitting across all of them rather than as a stage.'),
        FLOW(['Govern', 'across everything'], ['Map', 'understand the context and risks'], ['Measure', 'assess and track them'], ['Manage', 'act, monitor, respond']),
        TABLE(
          ['Function', 'Question it answers', 'In practice'],
          ['Govern', 'Who is accountable, and under what policy?', 'Roles, policies, training, review processes'],
          ['Map', 'What is this system, for whom, and what could go wrong?', 'Context, purpose, stakeholders, impacts, risk identification'],
          ['Measure', 'How do we know, quantitatively?', 'Evaluation, metrics, testing, monitoring'],
          ['Manage', 'What do we do about it?', 'Prioritisation, mitigation, response, decommissioning'],
        ),
      ],
      arrange(
        'q2',
        'Put the three lifecycle functions in their natural order, after governance is in place.',
        [
          [0, 'Map: establish the context, purpose, stakeholders and the risks'],
          [0, 'Measure: assess those risks with tests, metrics and monitoring'],
          [0, 'Manage: prioritise, mitigate, monitor and respond'],
        ],
        {
          solution: 'Map, Measure, Manage, with Govern across all of them',
          correct: 'Yes. You cannot measure a risk you have not identified, and you cannot manage one you have not measured. Govern is the layer that makes all three accountable.',
          wrong: 'Identification comes before measurement, and measurement before deciding what to do.',
        },
      ),
    ),
    piece(
      'Map, for an AI engineer',
      [
        P('**Map** is the function engineers most often skip and most benefit from. It is simply: write down what this system is, who it affects, and what could go wrong, **before** building. The outputs are short and they change designs.'),
        TABLE(
          ['Question', 'Example answer for a support assistant'],
          ['What is the purpose?', 'Answer staff questions from the internal handbook'],
          ['Who is affected?', 'Staff asking, and the people described in the documents'],
          ['What decisions does it influence?', 'None directly: it informs, and a person acts'],
          ['What is the worst plausible outcome?', 'Confidently wrong policy advice; leaking a restricted document'],
          ['Who is harmed, and how badly?', 'An employee acting on wrong advice; a person whose data is exposed'],
          ['What is out of scope?', 'Legal, medical and employment advice'],
        ),
        NOTE('"What is the worst plausible outcome, and who is harmed?" is the single most useful question in this framework. It is also exactly the question that drove every design rule in the agents module.'),
      ],
      mc(
        'q3',
        'Which mapping question most directly changes an engineering design?',
        ['"What is the worst plausible outcome, and who is harmed?", because it determines which capabilities need bounding or gating', 'The worst case decides the controls.'],
        [
          ['"What is the project code name?"', 'Administrative.'],
          ['"Which model version are we using?"', 'A choice, not a risk analysis.'],
          ['"How many users do we expect?"', 'Useful for capacity, not for risk identification.'],
        ],
      ),
    ),
    piece(
      'Measure, with what you already built',
      [
        P('**Measure** is where this course\'s evaluation discipline plugs straight in. The framework asks for evidence, and you have the mechanisms: evaluation sets, retrieval metrics, groundedness, regression sets, tracing, cost attribution and production monitoring. The framework contributes the expectation that these are **documented, repeatable and reviewed**, not run once before launch.'),
        TABLE(
          ['Risk you mapped', 'How you measure it'],
          ['Confidently wrong answers', 'Faithfulness and correctness on a tagged evaluation set'],
          ['Failure to refuse when the answer is absent', 'Unanswerable cases in the set'],
          ['Leaking restricted content', 'Permission test cases, and retrieval audit logs'],
          ['Harmful output', 'Content safety results, sampled review'],
          ['Uncontrolled cost', 'Cost per request, budgets, alerts'],
          ['Drift after launch', 'Sampled production scoring, rephrase and escalation rates'],
        ),
      ],
      mc(
        'q4',
        'What does the framework add to the evaluation practices you already know?',
        ['The expectation that they are documented, repeatable, reviewed and tied to identified risks, rather than run once', 'Traceability from risk to evidence is the contribution.'],
        [
          ['New metrics that replace faithfulness and recall', 'It does not prescribe metrics.'],
          ['An automated testing tool', 'It is a framework, not a tool.'],
          ['Permission to skip evaluation if risks are low', 'Lower risk means proportionate measurement, not none.'],
        ],
      ),
    ),
    piece(
      'Manage and Govern: ownership and proportionality',
      [
        P('**Manage** is prioritising and acting: mitigate, transfer, accept or avoid each risk, with monitoring and a response plan. **Govern** is what makes that stick: named accountability, a policy, a review process, and the authority to say no. Both insist on **proportionality**: a system that drafts internal summaries does not need the oversight of one that influences hiring or credit decisions.'),
        TABLE(
          ['System', 'Proportionate response'],
          ['Internal summarisation assistant', 'Evaluation set, tracing, basic safety; light review'],
          ['Customer-facing support assistant', 'Grounding, refusal testing, approval before sending, monitoring'],
          ['A system influencing a decision about a person', 'Formal impact assessment, human decision-maker, fairness testing, appeal route, documented accountability'],
        ),
        NOTE('The proportionality judgement is the one place where this framework most often prevents harm: it stops teams applying heavy process to trivial tools, which is what causes a process to be ignored when it genuinely matters.'),
      ],
      mc(
        'q5',
        'Why does proportionality matter so much in practice?',
        ['Heavy process applied to trivial systems gets ignored, which means it is also ignored when a genuinely consequential system appears', 'Credibility of the process depends on proportionality.'],
        [
          ['It reduces the cost of compliance software', 'The point is credibility, not licence cost.'],
          ['Low-risk systems need no measurement at all', 'They need proportionate measurement.'],
          ['High-risk systems can be treated the same as low-risk ones', 'They specifically cannot.'],
        ],
      ),
    ),
    piece(
      'Using it without drowning in it',
      [
        P('For an engineer, the practical use is a **one-page document per system**, revisited when capability changes. That is enough to satisfy most internal reviews and, more importantly, enough to catch the designs that should not ship.'),
        TABLE(
          ['Section', 'Content'],
          ['Purpose and scope', 'What it does, and explicitly what it does not'],
          ['Stakeholders and impacts', 'Who is affected, and how badly if it is wrong'],
          ['Risks', 'The ones that actually apply, named'],
          ['Controls', 'What bounds each risk, in the system not the prompt'],
          ['Measurement', 'The evaluation set, metrics and monitors, and the thresholds'],
          ['Accountability', 'Who owns it, who reviews it, and when'],
          ['Open risks accepted', 'What you are knowingly living with, and why'],
        ),
        P('That last row is the mark of an honest document. Every real system has accepted risks, and writing them down is what distinguishes a considered design from an optimistic one.'),
      ],
      mc(
        'q6',
        'Which section most distinguishes an honest risk document?',
        ['The explicitly accepted open risks, with the reasoning, because every real system has them', 'Naming what you live with shows the analysis was real.'],
        [
          ['A long list of controls', 'Controls without accepted risks suggest nothing was examined.'],
          ['The project timeline', 'Not a risk matter.'],
          ['The model version', 'A detail, not an analysis.'],
        ],
      ),
      { goDeeper: [OWASP, GOV] },
    ),
  ],
  summary: [
    'The NIST AI RMF is a voluntary framework for managing AI risk, widely referenced in enterprise procurement. It is not a certification or a control list.',
    'Its four functions are Govern (accountability and policy, across everything), Map (context and risks), Measure (evidence) and Manage (action and response).',
    'Map is the function engineers benefit from most, and its key question is "what is the worst plausible outcome, and who is harmed?".',
    'Measure plugs into your existing evaluation and monitoring, documented and tied to risks; apply proportionate process, and record the risks you knowingly accept.',
  ],
  goDeeper: [NIST, OWASP, GOV],
})
