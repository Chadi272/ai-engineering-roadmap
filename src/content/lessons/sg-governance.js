import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const GOV = { label: 'azure-foundry-governance (repo in your folder)', local: '06_Cloud_and_Enterprise/repos/azure-foundry-governance' }
const PURVIEW = { label: 'Microsoft Purview DSPM for AI', url: 'https://learn.microsoft.com/en-us/purview/dspm-for-ai' }
const NIST = { label: 'NIST AI Risk Management Framework', url: 'https://www.nist.gov/itl/ai-risk-management-framework' }

export default lesson({
  id: 'sg-governance',
  title: 'Governance: policies, audit and ownership',
  module: 'cloud',
  topic: 'security-governance',
  minutes: 7,
  pieces: [
    piece(
      'The problem governance solves',
      [
        P('Without governance, an organisation accumulates AI systems the way it accumulates spreadsheets: a team spins up a resource, connects a model to a data source, ships something useful, and nobody can answer basic questions six months later. **Which systems exist? What data do they touch? Who owns them? Who approved them? What happens when one goes wrong?**'),
        TABLE(
          ['Symptom of no governance', 'Consequence'],
          ['Nobody knows how many AI applications exist', 'Risk cannot be assessed at all'],
          ['Each team invents its own safety approach', 'Inconsistent protection, duplicated work'],
          ['No named owner for a running system', 'Nobody responds when it misbehaves'],
          ['Keys and resources created ad hoc', 'Unmonitored spend and unmanaged credentials'],
          ['No record of what was approved', 'Every question becomes an investigation'],
        ),
        NOTE('Governance is not paperwork for its own sake. It is the answer to "we have 40 AI systems and no idea which ones touch customer data", which is a question most large organisations have had to ask.'),
      ],
      mc(
        'q1',
        'What is the core problem governance addresses?',
        ['That nobody can answer which AI systems exist, what data they touch, who owns them and what happens when one goes wrong', 'Visibility and accountability come first.'],
        [
          ['That engineers move too quickly', 'Speed is not the problem; invisibility is.'],
          ['That models are inaccurate', 'That is an evaluation matter.'],
          ['That cloud resources are expensive', 'Cost is one symptom among several.'],
        ],
      ),
      { goDeeper: [GOV] },
    ),
    piece(
      'An inventory is the foundation',
      [
        P('Everything else rests on a **register of AI systems**. It need not be elaborate: a table that each team keeps current, with enough fields to assess risk and reach someone. Without it, no policy can be applied and no question can be answered.'),
        TABLE(
          ['Field', 'Why'],
          ['Name and purpose', 'What it is for'],
          ['Owner, and a deputy', 'Who answers when it misbehaves'],
          ['Data it reads and writes', 'Risk and privacy assessment'],
          ['Models and deployments used', 'Dependency and cost tracking'],
          ['Who can use it', 'Exposure'],
          ['Actions it can take', 'Agency: can it send, pay, delete?'],
          ['Risk tier', 'How much oversight is proportionate'],
          ['Evaluation and monitoring in place', 'Whether anyone would notice a failure'],
          ['Last reviewed', 'Whether this record can be trusted'],
        ),
        P('The **actions it can take** field is the one that matters most for triage. A system that only answers questions is in a different category from one that sends emails or moves money, and that distinction should be visible without reading any code.'),
      ],
      mc(
        'q2',
        'Which inventory field is most useful for triaging how much oversight a system needs?',
        ['The actions it can take, because a system that can send, pay or delete is in a different risk category from one that only answers', 'Agency is the sharpest risk signal.'],
        [
          ['The model version', 'A dependency detail.'],
          ['The project code name', 'Administrative.'],
          ['The programming language', 'Irrelevant to risk.'],
        ],
      ),
    ),
    piece(
      'Policies that can actually be followed',
      [
        P('A useful AI policy is short, specific and **mostly enforceable by platform configuration** rather than by goodwill. Long documents that restate principles do not change behaviour; a handful of enforceable rules do.'),
        TABLE(
          ['Enforceable rule', 'How it is enforced'],
          ['AI resources only in approved regions', 'Cloud policy, denying creation elsewhere'],
          ['Content filtering may not be disabled without approval', 'Platform configuration and approval workflow'],
          ['No API keys: workload identity only', 'Policy, plus secret scanning in CI'],
          ['Private networking required for production', 'Policy and infrastructure templates'],
          ['Every production system has an owner and a risk tier', 'A gate in the release process'],
          ['Every production system has an evaluation set', 'A gate in the release process'],
          ['Customer data may not be used for training', 'Policy plus review of training data provenance'],
        ),
        NOTE('Prefer rules a platform can refuse to break. "Resources may only be created in approved regions" enforced by cloud policy is worth more than ten pages of guidance.'),
      ],
      mc(
        'q3',
        'What makes an AI policy effective in practice?',
        ['Few, specific rules that are enforced by platform configuration and release gates rather than relying on people remembering them', 'Enforceability is what changes outcomes.'],
        [
          ['Comprehensive coverage of every ethical principle', 'Breadth without enforcement changes nothing.'],
          ['Annual training for all staff', 'Helpful, and not a control.'],
          ['A long approval form', 'Friction is not the same as control.'],
        ],
      ),
    ),
    piece(
      'Risk tiers, and proportionate gates',
      [
        P('Rather than one process for everything, define two or three **tiers** with different requirements. This is the proportionality idea from the NIST lesson, made operational, and it is what keeps the process credible.'),
        TABLE(
          ['Tier', 'Example', 'Requirements'],
          ['Low', 'Internal summarising or drafting tool', 'Owner, inventory entry, basic safety, a small evaluation set'],
          ['Medium', 'Customer-facing assistant, read-only', 'Grounding and refusal testing, monitoring, approval for outward actions, security review'],
          ['High', 'Influences a decision about a person, or moves money', 'Impact assessment, human decision-maker, fairness testing, appeal route, named accountability, formal sign-off'],
        ),
        P('Define the tiers by **impact**, not by technology. A simple classifier that influences hiring is higher risk than a sophisticated agent that drafts internal notes.'),
      ],
      mc(
        'q4',
        'A simple model influences shortlisting for interviews. Which tier, and why?',
        ['High, because it influences a consequential decision about a person, regardless of how simple the technology is', 'Impact, not sophistication, sets the tier.'],
        [
          ['Low, because the model is simple', 'Simplicity does not reduce the impact on candidates.'],
          ['Medium, because it is internal', 'Internal use does not reduce the effect on individuals.'],
          ['It does not need a tier, as no customer sees it', 'Candidates are affected people.'],
        ],
      ),
      { goDeeper: [NIST] },
    ),
    piece(
      'Evidence, collected automatically',
      [
        P('Governance that depends on people writing documents decays. Governance that reads **evidence the system already produces** stays current. Most of what an auditor wants is something you built for your own engineering reasons.'),
        FLOW(['Infrastructure as code', 'what exists, reviewed'], ['Cloud audit logs', 'who changed what'], ['Application traces', 'what the system did'], ['Evaluation runs', 'what quality it had'], ['Cost reports', 'what it consumed']),
        TABLE(
          ['Question an auditor asks', 'Evidence you already have'],
          ['What is deployed, and who approved it?', 'Infrastructure as code, with pull request approvals'],
          ['Who can access this data?', 'Role assignments in code, plus access logs'],
          ['How do you know it works?', 'Evaluation runs with stored results'],
          ['What did it do on this date?', 'Traces'],
          ['Did access control hold?', 'Retrieval logs showing filters applied'],
          ['Who changed the configuration?', 'Cloud audit logs'],
        ),
      ],
      mc(
        'q5',
        'Why is infrastructure as code valuable for governance as well as engineering?',
        ['It makes what exists reviewable and approved through version control, so "what is deployed and who approved it" is answered automatically', 'The engineering practice produces the audit evidence.'],
        [
          ['It eliminates the need for audit logs', 'Logs record runtime actions; code records intent.'],
          ['It makes resources cheaper', 'Cost follows usage.'],
          ['Auditors require a specific tool', 'They require evidence, not a tool.'],
        ],
      ),
      { goDeeper: [PURVIEW] },
    ),
    piece(
      'Review on a trigger, not a calendar',
      [
        P('Annual reviews catch things a year late. Tie review to **events that change risk**, which an inventory makes visible. And keep a **decommissioning** step: an unowned, unmonitored system still running is a common and avoidable source of incidents.'),
        TABLE(
          ['Trigger', 'Why it changes risk'],
          ['A new tool or action is added', 'Agency increased'],
          ['A new data source is connected', 'Exposure and poisoning surface changed'],
          ['The model or version changes', 'Behaviour and cost may shift'],
          ['The audience widens', 'More people affected'],
          ['An incident occurs', 'The assumptions were wrong'],
          ['The owner leaves', 'Accountability has lapsed'],
          ['Usage falls to near zero', 'Candidate for decommissioning'],
        ),
      ],
      predict(
        'q6',
        'An organisation has 40 AI systems. Eight have no named owner and five have no evaluation set. What does this print for those shares as percentages?',
        'total, no_owner, no_eval = 40, 8, 5\nprint(round(no_owner / total * 100, 1), round(no_eval / total * 100, 1))',
        ['20.0 12.5', 'A fifth with nobody accountable and an eighth with no way to tell whether they work. Both are findable only because an inventory exists, which is the argument for keeping one.'],
        [
          ['8.0 5.0', 'Those are the counts, not percentages.'],
          ['20.0 20.0', 'Five of 40 is 12.5%.'],
          ['0.2 0.125', 'Those are fractions before multiplying by 100.'],
        ],
        { py: true },
      ),
    ),
  ],
  summary: [
    'Governance answers which AI systems exist, what data they touch, who owns them and what happens when one fails, and it rests on an inventory.',
    'Record purpose, owner, data, models, audience, the actions it can take, risk tier, evaluation and last review. Agency is the sharpest risk signal.',
    'Write few specific rules enforceable by platform policy and release gates, and define two or three risk tiers by impact rather than technology.',
    'Collect evidence automatically from infrastructure as code, audit logs, traces, evaluation runs and cost reports, and review on triggers such as new tools, new data, a changed model or a departed owner.',
  ],
  goDeeper: [GOV, PURVIEW, NIST],
})
