import { FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const COPILOT = { label: 'Microsoft Copilot Studio documentation', url: 'https://learn.microsoft.com/en-us/microsoft-copilot-studio/' }
const FOUNDRY = { label: 'Microsoft Foundry documentation', url: 'https://learn.microsoft.com/en-us/azure/foundry/' }
const ANTHROPIC = { label: 'Anthropic: Building Effective Agents', url: 'https://www.anthropic.com/research/building-effective-agents' }

export default lesson({
  id: 'cs-vs-code',
  title: 'Copilot Studio versus code-first agents',
  module: 'cloud',
  topic: 'copilot-studio',
  minutes: 7,
  pieces: [
    piece(
      'Decide on requirements, not preference',
      [
        P('This is a decision you will be asked to make, often by someone who has already decided. The useful contribution is a **short list of requirements that settle it**, applied honestly. Six questions do most of the work.'),
        TABLE(
          ['Question', 'Low-code if', 'Code-first if'],
          ['Must quality be measured per stage and gated?', 'No', 'Yes'],
          ['Must retrieval be filtered by user permissions?', 'The platform can enforce it', 'It cannot, or it must be precise'],
          ['How complex is the logic?', 'Simple branching', 'Real business rules'],
          ['Who will maintain it?', 'A business team', 'Engineers'],
          ['How many systems does it touch?', 'Many, with existing connectors', 'Few, or unusual ones'],
          ['Is it customer-facing or consequential?', 'Internal and low stakes', 'External or consequential'],
        ),
        NOTE('Two of these are usually decisive on their own: **per-stage evaluation** and **permission-filtered retrieval**. If either is a hard requirement, the decision is made.'),
      ],
      mc(
        'q1',
        'Which two requirements most often settle the decision on their own?',
        ['Systematic per-stage evaluation, and permission-filtered retrieval', 'Both are hard ceilings for a low-code tool.'],
        [
          ['The choice of channel and the persona', 'Both are configurable either way.'],
          ['The model name and the token budget', 'Neither decides the platform.'],
          ['The number of example phrases and the tone', 'Minor configuration details.'],
        ],
      ),
      { goDeeper: [COPILOT] },
    ),
    piece(
      'The migration trap',
      [
        P('The expensive mistake is starting low-code on something that will clearly need code, then rebuilding under pressure once it is in production and depended upon. Migration is not a port: the prompts, retrieval and flows have no direct equivalents, so it is a **rebuild**, with the original still running.'),
        FLOW(['Built low-code, quickly'], ['Adopted and depended upon'], ['A requirement arrives that it cannot meet'], ['Rebuild in code, in parallel'], ['Migrate users, retire the original']),
        TABLE(
          ['Cost of a late migration', 'Why'],
          ['A full rebuild, not a port', 'Configuration does not translate to code'],
          ['Running both for a period', 'Users cannot be switched instantly'],
          ['Re-establishing trust', 'Behaviour will differ in small visible ways'],
          ['Lost content work', 'Some of it transfers; the structure may not'],
        ),
        P('So ask the six questions **at the start**, including about requirements that are likely rather than certain. A requirement that is probable within a year should be treated as present.'),
      ],
      mc(
        'q2',
        'Why is moving from low-code to code a rebuild rather than a migration?',
        ['The configuration, flows and generative settings have no direct code equivalents, so the behaviour must be built again', 'There is nothing to port.'],
        [
          ['Because the platform forbids export', 'The deeper issue is that configuration is not code.'],
          ['Because the model must change', 'The model can be the same.'],
          ['Because knowledge sources cannot be reused', 'The content often can be reused: the structure may not.'],
        ],
      ),
    ),
    piece(
      'Count the rebuild honestly',
      [
        P('It helps to put a number on the trap, because "we can always rebuild later" is said freely and costed rarely.'),
      ],
      predict(
        'q3',
        'A low-code build takes 3 days. A code build takes 25 days now, or 32 days later as a rebuild with parallel running, at £600 a day. What does this print for the two paths: code now, versus low-code then rebuild?',
        'rate = 600\ncode_now = 25 * rate\nlow_then_rebuild = (3 + 32) * rate\nprint(code_now, low_then_rebuild, low_then_rebuild - code_now)',
        ['15000 21000 6000', 'Six thousand pounds more to take the low-code route first, if a rebuild was always going to be needed. If it was never going to be needed, the low-code route saves thirteen thousand. The whole decision is which of those is true.'],
        [
          ['15000 1800 -13200', 'The rebuild cost is part of that path.'],
          ['15000 19200 4200', 'The low-code build itself costs 3 days too.'],
          ['25 35 10', 'Those are day counts, not costs.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'The hybrid that usually wins',
      [
        P('In practice the strongest architecture is often **both, deliberately connected**: engineers build and own the hard parts as a service (retrieval with permission filtering, a validated action API), and business teams build the conversational agents on top of them. Each side does what it is good at, and the sensitive parts stay under engineering control.'),
        FLOW(['Engineering owns', 'retrieval with filtering, validated action APIs, evaluation'], ['Exposed as', 'a search index, a custom connector, or an MCP server'], ['Business teams build', 'conversational agents on top'], ['One governance model', 'both inventoried']),
        TABLE(
          ['Engineering provides', 'Why it belongs there'],
          ['A tuned search index with access metadata', 'Chunking, filtering and quality'],
          ['A validated action API behind a custom connector', 'Input validation, limits, idempotency'],
          ['An evaluation set and a way to run it', 'Quality measurement'],
          ['Monitoring and cost reporting', 'Operations'],
          ['Guidance and review', 'Keeping the many agents sound'],
        ),
        NOTE('This is the highest-leverage thing an AI engineer can do in an organisation that has adopted a low-code platform: make the safe thing the easy thing by providing good building blocks.'),
      ],
      mc(
        'q4',
        'What is the highest-leverage contribution an engineer can make where a low-code platform is widely used?',
        ['Provide good building blocks (a filtered search index, a validated action API, an evaluation harness) so the safe route is also the easy one', 'Enabling many makers beats building each agent.'],
        [
          ['Build every agent personally', 'That does not scale and removes the platform\'s value.'],
          ['Block the platform from being used', 'The simple cases then go unbuilt or go underground.'],
          ['Review each agent only after launch', 'Too late to shape the design.'],
        ],
      ),
      { goDeeper: [FOUNDRY] },
    ),
    piece(
      'What transfers either way',
      [
        P('Reassuringly, almost everything this course taught applies on both routes. The techniques are **not** platform features, and recognising that is what lets you advise well on a tool you do not personally use.'),
        TABLE(
          ['Idea', 'Low-code expression'],
          ['Grounding and honest refusal', 'Restrict to knowledge sources; configure the fallback'],
          ['Content quality for retrieval', 'Headings, one topic per section, self-contained wording'],
          ['Tool descriptions decide selection', 'Action names and descriptions'],
          ['Least privilege', 'Narrow connection scope, few actions'],
          ['Human in the loop', 'Confirmation steps and approvals'],
          ['Untrusted content', 'Prefer non-redirectable actions'],
          ['Evaluation', 'A maintained question set, run before publishing'],
          ['Environments and release', 'Development, test and production, promoted as solutions'],
        ),
      ],
      mc(
        'q5',
        'What does it mean that these techniques are not platform features?',
        ['They are engineering ideas that can be applied in either route, so you can advise on a low-code build without having built one', 'The ideas transfer; only their expression changes.'],
        [
          ['They only work in custom code', 'They have low-code expressions.'],
          ['They are unnecessary on a managed platform', 'They matter more where control is limited.'],
          ['They are specific to one vendor', 'They are general.'],
        ],
      ),
    ),
    piece(
      'How to give the advice',
      [
        P('Finally, the posture that makes the advice land. Teams asking this question are usually under time pressure and have heard dogma from both directions. Be concrete, name the two decisive requirements, offer the hybrid, and write the decision down with its reasoning so it can be revisited rather than re-argued.'),
        TABLE(
          ['Instead of', 'Say'],
          ['"Low-code is not real engineering"', '"It fits this case: internal, simple, no permission filtering needed"'],
          ['"Just build it properly in code"', '"Code-first here, because quality must be gated and retrieval filtered"'],
          ['"It depends"', '"Two questions decide it: per-stage evaluation, and permission filtering"'],
          ['An opinion', 'A recorded decision with its reasoning and a review trigger'],
        ),
        NOTE('Record the decision alongside the system in the inventory, with the trigger that would change it. Then when the requirement arrives, the conversation is short and the rebuild is planned rather than forced.'),
      ],
      mc(
        'q6',
        'What should accompany the platform decision for a new agent?',
        ['A recorded reasoning and the trigger that would change it, kept with the system in the inventory', 'A decision with a review trigger beats an opinion.'],
        [
          ['A commitment never to revisit it', 'Requirements change.'],
          ['Nothing: the choice is obvious in hindsight', 'It rarely is, which is why it is recorded.'],
          ['A ban on the other approach', 'Both have their place.'],
        ],
      ),
      { goDeeper: [ANTHROPIC] },
    ),
  ],
  summary: [
    'Decide with six requirement questions, of which per-stage evaluation and permission-filtered retrieval are usually decisive on their own.',
    'Moving from low-code to code is a rebuild rather than a port, so treat a probable future requirement as a present one.',
    'The strongest architecture is often hybrid: engineering owns filtered retrieval, validated action APIs and evaluation, and business teams build agents on top.',
    'Almost every technique in this course applies to both routes in a different expression, and the decision should be recorded with the trigger that would change it.',
  ],
  goDeeper: [COPILOT, FOUNDRY, ANTHROPIC],
})
