import { FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const COPILOT = { label: 'Microsoft Copilot Studio documentation', url: 'https://learn.microsoft.com/en-us/microsoft-copilot-studio/' }
const PURVIEW = { label: 'Microsoft Purview DSPM for AI', url: 'https://learn.microsoft.com/en-us/purview/dspm-for-ai' }
const NIST = { label: 'NIST AI Risk Management Framework', url: 'https://www.nist.gov/itl/ai-risk-management-framework' }

export default lesson({
  id: 'cs-publishing-governance',
  title: 'Publishing channels and governance',
  module: 'cloud',
  topic: 'copilot-studio',
  minutes: 7,
  pieces: [
    piece(
      'Publishing is where exposure is decided',
      [
        P('An agent does nothing until it is **published to a channel**. That step is the one that matters most for risk, because the channel decides **who can reach it** and, often, **whether they are authenticated**. A change of channel can take an internal assistant and make it a public one.'),
        TABLE(
          ['Channel', 'Audience', 'Authentication'],
          ['Teams or an internal collaboration tool', 'Employees', 'Usually the organisation\'s identity'],
          ['An internal web page', 'Employees, if the page is protected', 'Whatever the page requires'],
          ['A public website', 'Anyone', 'Often none'],
          ['Voice or telephony', 'Anyone who can call', 'Weak or none'],
          ['A messaging platform', 'Anyone with the link', 'Usually none'],
        ),
        NOTE('The decisive question at publishing time: **is the user authenticated, and does the agent know who they are?** If not, the agent cannot personalise safely and must be restricted to content everyone may see.'),
      ],
      mc(
        'q1',
        'Why is the choice of channel the most risk-relevant configuration decision?',
        ['It decides who can reach the agent and whether they are authenticated, which determines what content and actions can safely be available', 'Audience and identity are set by the channel.'],
        [
          ['It changes the model used', 'The model is configured separately.'],
          ['It affects retrieval quality', 'Retrieval is unaffected.'],
          ['It determines the pricing tier only', 'Cost matters, and exposure matters more.'],
        ],
      ),
      { goDeeper: [COPILOT] },
    ),
    piece(
      'Authenticated and anonymous are different products',
      [
        P('Treat an anonymous channel as a **different agent**, with its own knowledge and no actions, rather than the same agent published more widely. The temptation to reuse one configuration is how internal content reaches the public.'),
        TABLE(
          ['', 'Authenticated internal', 'Anonymous public'],
          ['Knowledge', 'Internal documents, scoped', 'Public content only'],
          ['Personalisation', 'Possible, from the identity', 'None'],
          ['Actions', 'Lookups and gated actions', 'Few or none'],
          ['Rate limiting', 'Per user', 'Per session and per address, strictly'],
          ['Abuse exposure', 'Low', 'High: expect probing and injection'],
        ),
        P('A public agent should also expect **deliberate abuse**: attempts to extract its instructions, to make it say something embarrassing, and to use it as a free model endpoint. Rate limits and strict content configuration are not optional there.'),
      ],
      mc(
        'q2',
        'What is the safest way to serve both internal staff and the public?',
        ['Two separate agents with different knowledge and actions, rather than one agent published to both', 'Separation prevents internal content reaching an anonymous audience.'],
        [
          ['One agent with an instruction to be careful with public users', 'It cannot reliably tell who is asking, and an instruction is not a control.'],
          ['One agent, with the public channel rate limited', 'Rate limits do not restrict content.'],
          ['One agent, with internal content marked confidential', 'Marking does not prevent retrieval.'],
        ],
      ),
    ),
    piece(
      'Environments and the release path',
      [
        P('These platforms have **environments** in the same sense as the deployment lesson: a place to build, a place to test, and a production environment where the published agent lives. Use them. The common failure is building directly in production, where every edit is immediately live to users.'),
        FLOW(['Development environment', 'build and iterate'], ['Test environment', 'run the question set'], ['Production environment', 'published to the channel'], ['Solutions move between them']),
        TABLE(
          ['Practice', 'Why'],
          ['Build in a development environment', 'Edits do not reach users immediately'],
          ['Move the agent as a solution', 'A reviewable, repeatable promotion'],
          ['Run a question set before publishing', 'A regression is caught before users find it'],
          ['Keep production edit rights narrow', 'Few people can change live behaviour'],
          ['Record what was published and when', 'A behaviour change becomes explicable'],
        ),
      ],
      mc(
        'q3',
        'What is the main risk of building an agent directly in the production environment?',
        ['Every edit is immediately live to users, so there is no point at which it can be tested before they see it', 'No gap between editing and exposure.'],
        [
          ['Production environments are slower', 'Speed is not the issue.'],
          ['Knowledge sources cannot be added there', 'They can.'],
          ['It costs more', 'Cost is similar.'],
        ],
      ),
    ),
    piece(
      'Who may create and publish',
      [
        P('The governance decision that matters most on a low-code platform: **who may create agents, and who may publish them**. Open creation gives you dozens of useful agents and no idea what exists. Closed creation gives you governance and a queue. Most organisations settle on a middle path.'),
        TABLE(
          ['Policy', 'Effect'],
          ['Anyone may create, nobody may publish without review', 'Experimentation is free, exposure is controlled'],
          ['Creation limited to trained makers', 'Fewer, better agents; a smaller queue'],
          ['Connectors restricted by policy', 'Sensitive systems cannot be connected casually'],
          ['Publishing to public channels requires sign-off', 'The highest-risk step is reviewed'],
          ['Every agent needs an owner before publishing', 'Someone answers for it'],
        ),
        NOTE('"Create freely, publish by review" is the policy that usually works: it keeps the speed that justifies the platform while putting the control at the step that creates exposure.'),
      ],
      mc(
        'q4',
        'Which governance policy best preserves the platform\'s value while controlling risk?',
        ['Allow anyone to create and experiment, and require review before publishing, especially to public channels', 'Control the step that creates exposure, not the experimentation.'],
        [
          ['Allow everything, review nothing', 'Ungoverned public agents are the result.'],
          ['Allow nothing without a project approval', 'That removes the speed the platform exists for.'],
          ['Review creation but not publishing', 'The exposure step would be unreviewed.'],
        ],
      ),
    ),
    piece(
      'Count the sprawl',
      [
        P('The sprawl is real and worth quantifying. Without an inventory, an organisation discovers its agent count during an audit, which is the worst moment to discover it.'),
      ],
      predict(
        'q5',
        'Twelve business teams each create 4 agents a year, and about 60% remain in use. What does this print for the agents created in two years, and the number still live?',
        'teams, per_team, years, kept = 12, 4, 2, 0.6\ncreated = teams * per_team * years\nprint(created, round(created * kept))',
        ['96 58', 'Ninety-six agents created and nearly sixty still running. Each one has knowledge sources, connections and an audience, and without an inventory nobody can say which.'],
        [
          ['48 29', 'Two years at four per team per year is eight per team.'],
          ['96 96', 'About 40% fall out of use, and the remainder still run.'],
          ['12 7', 'Those are team counts.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Monitor and review what is live',
      [
        P('Finally, a published low-code agent needs the same operational attention as anything else, with the platform\'s own analytics as the starting point. The specific thing to watch for is the one the quality dashboard lesson named: an agent that looks busy and is not helping.'),
        FLOW(['Platform analytics', 'sessions, resolution, escalation'], ['Your question set', 'run on a schedule'], ['Review a sample of transcripts'], ['Retire what is unused']),
        TABLE(
          ['Signal', 'What it tells you'],
          ['Escalation rate rising', 'The agent is not resolving questions'],
          ['Abandonment rate', 'Users giving up'],
          ['Repeated questions in transcripts', 'A content gap to fill'],
          ['Sessions near zero', 'A candidate for retirement'],
          ['Knowledge last refreshed', 'Stale answers'],
          ['Unreviewed owner changes', 'Accountability has lapsed'],
        ),
        NOTE('Reading twenty real transcripts a month is the single most informative thing a maker can do, and it is the step that gets skipped once the agent is published.'),
      ],
      mc(
        'q6',
        'Which signal most directly says a published agent is not helping users?',
        ['A rising escalation or abandonment rate, which means people are not getting their answers', 'Those measure outcome rather than activity.'],
        [
          ['A high number of sessions', 'Activity is not success.'],
          ['A large knowledge source', 'Size says nothing about helpfulness.'],
          ['A low token count per answer', 'Brevity is not a quality measure.'],
        ],
      ),
      { goDeeper: [PURVIEW, NIST] },
    ),
  ],
  summary: [
    'Publishing to a channel decides who can reach the agent and whether they are authenticated, which makes it the most risk-relevant configuration step.',
    'Treat authenticated internal and anonymous public as different agents with different knowledge, actions and rate limits.',
    'Use development, test and production environments, promote as a reviewable solution, run a question set before publishing and keep production edit rights narrow.',
    'Settle on "create freely, publish by review", inventory every agent with an owner, and watch escalation, abandonment, knowledge freshness and transcripts, retiring what is unused.',
  ],
  goDeeper: [COPILOT, PURVIEW, NIST],
})
