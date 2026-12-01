import { FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const COPILOT = { label: 'Microsoft Copilot Studio documentation', url: 'https://learn.microsoft.com/en-us/microsoft-copilot-studio/' }
const FOUNDRY = { label: 'Microsoft Foundry documentation', url: 'https://learn.microsoft.com/en-us/azure/foundry/' }

export default lesson({
  id: 'cs-what',
  title: 'What Copilot Studio is',
  module: 'cloud',
  topic: 'copilot-studio',
  minutes: 6,
  pieces: [
    piece(
      'A low-code route to the same thing',
      [
        P('**Microsoft Copilot Studio** is a low-code environment for building conversational agents: you configure them in a graphical designer rather than writing an application. Under the surface it does what you have been building by hand all course: retrieval over knowledge sources, a model to generate answers, actions that call business systems, and publishing to a channel.'),
        FLOW(['A graphical designer'], ['Knowledge sources', 'documents, sites, data'], ['Actions', 'connectors and flows'], ['A model generating answers'], ['Published to a channel', 'Teams, a web chat, a phone line']),
        TABLE(
          ['What you configure', 'The equivalent you built by hand'],
          ['Knowledge sources', 'Ingestion, chunking and a retrieval index'],
          ['Generative answers', 'A RAG prompt with grounding and citations'],
          ['Topics', 'Routing and a scripted conversation flow'],
          ['Actions', 'Tool calling, implemented through connectors'],
          ['Channels', 'Your application\'s front end'],
          ['Publishing and environments', 'Your deployment pipeline'],
        ),
      ],
      mc(
        'q1',
        'What is Copilot Studio, in terms of what you have already learned?',
        ['A low-code environment that configures retrieval, a generative answer step, actions and publishing, rather than coding them', 'The same architecture, configured instead of written.'],
        [
          ['A different kind of language model', 'It uses models; it is not one.'],
          ['A replacement for Azure', 'It runs on Microsoft\'s platform.'],
          ['A code editor for prompts only', 'It covers the whole agent, not just prompts.'],
        ],
      ),
      { goDeeper: [COPILOT] },
    ),
    piece(
      'Who it is for',
      [
        P('Its real audience is **not** you. It is built for people who understand a business process and cannot write and operate an application: support leads, HR teams, operations managers, and the IT generalists who support them. Understanding that explains every design choice in the product, and when it is the right answer.'),
        TABLE(
          ['Audience', 'What they bring', 'What they lack'],
          ['A business team', 'Process knowledge, content, the real questions', 'Code, pipelines, operations'],
          ['An IT generalist', 'Systems access, governance awareness', 'Time to build a bespoke application'],
          ['An AI engineer', 'Everything in this course', 'Not the target user, though often the reviewer'],
        ),
        NOTE('Your likely role is **advisor and reviewer**: helping a business team build something sound, and knowing when their requirement has outgrown the tool.'),
      ],
      mc(
        'q2',
        'What is an AI engineer\'s most common role with a low-code agent platform?',
        ['Advising and reviewing what business teams build, and recognising when a requirement has outgrown the tool', 'You are the reviewer rather than the builder.'],
        [
          ['Building all low-code agents personally', 'That defeats the purpose of the tool.'],
          ['Blocking its use entirely', 'It is the right answer for many cases.'],
          ['Ignoring it: it is not engineering', 'Ungoverned agents on it become your problem.'],
        ],
      ),
    ),
    piece(
      'What it is genuinely good at',
      [
        P('Be fair to the tool, because its strengths are real and expensive to reproduce. It is excellent at **reach and speed**: hundreds of pre-built connectors to business systems, channels such as Teams already wired up, an approvals experience, and governance that enterprises already understand.'),
        TABLE(
          ['Strength', 'What it would cost you to build'],
          ['Hundreds of connectors to business systems', 'Weeks per integration, with auth and limits'],
          ['Channels: Teams, web, voice, others', 'A front end per channel'],
          ['Authentication with the organisation\'s identity', 'Significant work, done once per application'],
          ['An approvals and publishing workflow', 'Pipeline and process work'],
          ['Platform governance and tenant policies', 'Organisation-level process'],
        ),
        P('If a requirement is "answer HR questions from these documents in Teams, and raise a ticket when it cannot", that is an afternoon in this tool and a sprint in code.'),
      ],
      mc(
        'q3',
        'Which strength is most expensive to reproduce in a custom application?',
        ['The breadth of pre-built connectors and channel integrations, each of which is real integration work', 'Integration breadth is the hardest part to match.'],
        [
          ['The graphical designer', 'Pleasant, and not the expensive part.'],
          ['The use of a language model', 'Any application can call one.'],
          ['The ability to answer questions', 'That is the easy part.'],
        ],
      ),
    ),
    piece(
      'What you give up',
      [
        P('And be equally honest about the costs. Everything this course has insisted on (control of the prompt, the retrieval pipeline, measured evaluation, per-stage tracing) is **limited or absent**, because the tool is designed to hide those details from its intended audience.'),
        TABLE(
          ['You give up', 'Consequence'],
          ['Full control of the prompt', 'Hard to tune grounding and refusal behaviour precisely'],
          ['Chunking and retrieval configuration', 'Limited remedies when retrieval is poor'],
          ['Stage-by-stage evaluation', 'You measure the whole thing, not the parts'],
          ['Code-level testing and version control', 'Change management is weaker'],
          ['Arbitrary logic', 'Complex rules become awkward or impossible'],
        ),
        NOTE('The decisive question is usually **evaluation**. If the agent must be measured systematically and improved against a test set, a low-code tool will frustrate you. If it must answer FAQ questions in Teams by next week, it will not.'),
      ],
      mc(
        'q4',
        'Which limitation most often decides against a low-code agent for a serious product?',
        ['The difficulty of systematic, stage-by-stage evaluation and improvement against a test set', 'Measurement is where the ceiling is lowest.'],
        [
          ['The graphical designer is slow to use', 'It is usually fast.'],
          ['It cannot connect to business systems', 'Connectivity is its strength.'],
          ['It cannot be published to Teams', 'That is built in.'],
        ],
      ),
    ),
    piece(
      'Count the comparison honestly',
      [
        P('The decision is usually made with a vague sense of effort. Make it concrete: estimate the build time and the ongoing maintenance both ways, and include the licensing and consumption cost of the platform, which is a real line that custom builds do not have.'),
      ],
      predict(
        'q5',
        'A low-code build takes 3 days and a custom build 25 days, at £600 a day. What does this print for the two build costs, and the saving?',
        'low, custom, rate = 3, 25, 600\nprint(low * rate, custom * rate, (custom - low) * rate)',
        ['1800 15000 13200', 'A saving of over £13,000 in build effort, before counting maintenance. That is why the tool exists, and why dismissing it on principle is poor engineering judgement.'],
        [
          ['1800 15000 1800', 'The saving is the difference between the two.'],
          ['3 25 22', 'Those are the day counts.'],
          ['600 600 0', 'Those are day rates.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Both, usually',
      [
        P('In most organisations the answer is not one or the other. Low-code agents handle the **many simple internal assistants**, and code-first systems handle the **few that are complex, customer-facing or strictly measured**. Your job is to make that split deliberate, with a clear rule, rather than letting it happen by whoever builds first.'),
        FLOW(['Many simple internal assistants', 'low-code'], ['A few complex or customer-facing systems', 'code-first'], ['One governance model', 'both inventoried and owned']),
        TABLE(
          ['Agent', 'Build it'],
          ['HR policy questions in Teams', 'Low-code'],
          ['IT helpdesk triage with ticket creation', 'Low-code'],
          ['Customer-facing support with strict grounding and evaluation', 'Code-first'],
          ['An agent that moves money or changes records irreversibly', 'Code-first, with gates'],
          ['A system whose quality must be measured per stage', 'Code-first'],
        ),
      ],
      mc(
        'q6',
        'What is the right organisational posture towards a low-code agent platform?',
        ['Use it deliberately for the many simple internal cases, keep code-first for the complex or strictly measured ones, and govern both with one inventory', 'A deliberate split, not a default either way.'],
        [
          ['Ban it, so everything is built properly', 'The simple cases would then not get built at all.'],
          ['Use it for everything, to save engineering time', 'Complex and measured systems would hit its ceiling.'],
          ['Leave the choice to whoever starts first', 'That is how ungoverned agents accumulate.'],
        ],
      ),
      { goDeeper: [FOUNDRY] },
    ),
  ],
  summary: [
    'Copilot Studio is a low-code environment that configures the same architecture you have been coding: knowledge sources, generative answers, actions and channels.',
    'Its audience is business teams and IT generalists, and your likely role is advisor and reviewer.',
    'Its strengths are connector and channel breadth, identity integration and governance, which are expensive to reproduce.',
    'It limits prompt and retrieval control and systematic evaluation, so use it for the many simple internal assistants and keep code-first builds for complex, customer-facing or strictly measured systems.',
  ],
  goDeeper: [COPILOT, FOUNDRY],
})
