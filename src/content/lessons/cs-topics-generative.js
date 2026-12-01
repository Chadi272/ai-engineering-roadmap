import { FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const COPILOT = { label: 'Microsoft Copilot Studio documentation', url: 'https://learn.microsoft.com/en-us/microsoft-copilot-studio/' }
const ANTHROPIC = { label: 'Anthropic: Building Effective Agents', url: 'https://www.anthropic.com/research/building-effective-agents' }

export default lesson({
  id: 'cs-topics-generative',
  title: 'Topics, triggers and generative answers',
  module: 'cloud',
  topic: 'copilot-studio',
  minutes: 7,
  pieces: [
    piece(
      'Two ways the agent can respond',
      [
        P('A low-code agent answers in one of two ways, and knowing the difference is most of understanding the tool. A **topic** is a scripted conversation you authored: a trigger, then a defined sequence of questions, conditions and actions. **Generative answers** is the RAG path: the agent retrieves from knowledge sources and composes a reply.'),
        TABLE(
          ['', 'Topic', 'Generative answers'],
          ['Authored by', 'You, as a flow', 'Configured once, over knowledge sources'],
          ['Behaviour', 'Deterministic: the same path every time', 'Varies: a composed answer'],
          ['Suits', 'Processes with required steps and data collection', 'Questions whose answers are in documents'],
          ['Control', 'Complete', 'Limited to configuration'],
          ['Coverage', 'Only what you authored', 'Anything in the knowledge'],
        ),
        NOTE('This is the workflow-versus-agent distinction from the agents module, in product form. A topic is a workflow; generative answers is the model deciding.'),
      ],
      mc(
        'q1',
        'A process must always collect an order number, then a reason, then create a ticket. Topic or generative answers?',
        ['A topic, because the steps are required, ordered and must happen every time', 'Deterministic processes belong in an authored flow.'],
        [
          ['Generative answers, which is more modern', 'It would not reliably collect the required data in order.'],
          ['Either: they are equivalent', 'One is deterministic and one is not.'],
          ['Neither: this needs custom code', 'A topic handles it well.'],
        ],
      ),
      { goDeeper: [COPILOT] },
    ),
    piece(
      'Triggers: how a topic is chosen',
      [
        P('A topic fires on a **trigger**, most often a set of example phrases that the platform matches against what the user said. That is a classifier, with all the properties you know: it needs varied examples, it can confuse similar topics, and it needs measuring.'),
        TABLE(
          ['Trigger design', 'Effect'],
          ['Many varied example phrases', 'More reliable matching'],
          ['Two topics with overlapping phrases', 'Unpredictable which one fires'],
          ['Too few examples', 'The topic rarely fires'],
          ['Very broad phrases', 'The topic fires when it should not'],
        ),
        P('The engineering advice is the routing advice from earlier: **test the trigger** against a list of real phrasings, including ones that should **not** match, and fix overlaps by making the boundary explicit rather than adding more examples.'),
      ],
      mc(
        'q2',
        'Two topics keep firing for each other\'s questions. What is the right fix?',
        ['Make the boundary explicit by separating their example phrases and clarifying their distinct purposes, then test against real phrasings', 'Overlap is resolved by distinction, not by volume.'],
        [
          ['Add twenty more example phrases to each', 'That can increase the overlap.'],
          ['Delete one of the topics', 'You lose the capability.'],
          ['Rely on generative answers for both', 'That removes the deterministic behaviour the topics provided.'],
        ],
      ),
    ),
    piece(
      'Generative answers, and the settings that matter',
      [
        P('When a question is not matched by a topic, the generative path handles it. The settings you can control map directly onto decisions you studied, and two of them matter far more than the rest.'),
        TABLE(
          ['Setting', 'The lesson it corresponds to'],
          ['Which knowledge sources are in scope', 'Retrieval coverage and permissions'],
          ['Whether it may answer from general model knowledge', 'Grounding: the single most important switch'],
          ['Instructions or a persona', 'System prompt and tone'],
          ['Content moderation level', 'Content filtering thresholds'],
          ['Citations shown to the user', 'Transparency and verifiability'],
          ['Fallback when nothing is found', 'Honest refusal and escalation'],
        ),
        NOTE('The "may answer from its own knowledge" switch is the one to get right first. Left on, the agent will confidently answer questions your documents do not cover, which is exactly the failure the invented-policy case described.'),
      ],
      mc(
        'q3',
        'Which generative setting most affects whether the agent invents answers?',
        ['Whether it is allowed to answer from general model knowledge rather than only from the configured knowledge sources', 'Allowing it invites confident answers your documents do not support.'],
        [
          ['The persona and tone', 'Style, not grounding.'],
          ['Whether citations are displayed', 'Helpful for users, and it does not prevent invention.'],
          ['The number of example phrases', 'That affects topic triggers.'],
        ],
      ),
    ),
    piece(
      'Combine them: a topic that uses generative answers',
      [
        P('The strongest pattern in this tool mirrors the one from the workflows lesson: an **authored flow with a generative step inside it**. The topic collects what is needed and performs the required actions deterministically, and the generative step handles the part that needs language.'),
        FLOW(['Trigger: "I have a problem with my order"'], ['Topic asks for the order number', 'required, validated'], ['Action: look up the order', 'deterministic'], ['Generative step: explain the situation', 'from the knowledge'], ['Action: create a ticket if unresolved', 'deterministic']),
        TABLE(
          ['Step in the topic', 'Why it is authored, not generative'],
          ['Collecting the order number', 'It is required, and must be validated'],
          ['Looking up the order', 'A deterministic call'],
          ['Explaining the policy', 'Generative: it needs language and the documents'],
          ['Creating the ticket', 'An action with a side effect'],
          ['Escalating to a person', 'A rule, not a judgement'],
        ),
      ],
      mc(
        'q4',
        'Why keep data collection and actions in the authored flow rather than letting the generative step handle them?',
        ['They are required, ordered and have side effects, so they must happen reliably and identically every time', 'Deterministic requirements belong in the flow.'],
        [
          ['Generative steps cannot call actions', 'The point is reliability of required steps.'],
          ['Authored flows are faster', 'Speed is not the reason.'],
          ['Users prefer forms', 'The reason is correctness, not preference.'],
        ],
      ),
      { goDeeper: [ANTHROPIC] },
    ),
    piece(
      'Measure it, even here',
      [
        P('The tool makes systematic evaluation harder and not impossible, and the discipline still pays. Keep a list of **real questions with expected outcomes**, run them after every change, and record the results. Even a manual spreadsheet of fifty questions catches regressions that would otherwise reach users.'),
      ],
      predict(
        'q5',
        'A manual test of 50 questions takes 25 seconds each. What does this print for the time in minutes, and across 12 changes a quarter?',
        'questions, seconds, changes = 50, 25, 12\nper_run = questions * seconds / 60\nprint(round(per_run, 1), round(per_run * changes / 60, 1))',
        ['20.8 4.2', 'Twenty-one minutes per run and about four hours a quarter: unglamorous, cheap, and the only thing standing between a configuration change and a silent regression.'],
        [
          ['1250.0 250.0', 'Those are seconds, not minutes.'],
          ['20.8 250.0', 'The second figure is in hours.'],
          ['50.0 12.0', 'Those are the counts.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'When the configuration runs out',
      [
        P('Finally, the signs that a requirement has outgrown the generative configuration. Each one is a technique you know that the tool does not expose, and recognising them early saves a frustrating month.'),
        TABLE(
          ['Requirement', 'Technique it needs'],
          ['Follow-up questions retrieve badly', 'Query rewriting from conversation context'],
          ['Answers need a specific citation format', 'Prompt and output control'],
          ['Retrieval must be filtered by user permissions', 'Per-chunk access metadata and a filtered query'],
          ['Quality must be measured per stage', 'Separate retrieval and generation metrics'],
          ['Chunking must suit unusual documents', 'Custom parsing and chunking'],
          ['Complex conditional business rules', 'Code'],
        ),
        NOTE('Permission-filtered retrieval is the one to watch for most carefully. If the requirement is "different users must see different answers from the same corpus", establish early whether the platform can enforce that at retrieval, because a prompt instruction is not a control.'),
      ],
      mc(
        'q6',
        'A requirement says different user groups must get different answers from one corpus. What should you establish first?',
        ['Whether the platform can enforce per-user filtering at retrieval, because an instruction in the configuration is not an access control', 'Access control must be enforced, not requested.'],
        [
          ['Whether the persona can be adjusted per group', 'Tone is not access control.'],
          ['Whether citations can be hidden', 'Hiding a citation does not hide the content.'],
          ['Whether topics can be duplicated per group', 'Duplicating flows does not filter the knowledge.'],
        ],
      ),
    ),
  ],
  summary: [
    'A topic is an authored deterministic flow fired by a trigger; generative answers is the RAG path over knowledge sources. It is the workflow-versus-agent distinction in product form.',
    'Triggers are classifiers: use varied examples, resolve overlaps by making boundaries explicit, and test against real phrasings including ones that should not match.',
    'The most important generative setting is whether the agent may answer from general model knowledge, because leaving it on invites invented answers.',
    'Combine them: an authored flow for required steps and actions with a generative step for language. Keep a manual test set, and recognise when permission filtering, query rewriting or per-stage measurement means the requirement has outgrown the tool.',
  ],
  goDeeper: [COPILOT, ANTHROPIC],
})
