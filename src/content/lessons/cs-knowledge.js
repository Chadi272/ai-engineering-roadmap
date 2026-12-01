import { FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const COPILOT = { label: 'Microsoft Copilot Studio documentation', url: 'https://learn.microsoft.com/en-us/microsoft-copilot-studio/' }
const SEARCH = { label: 'Azure AI Search documentation', url: 'https://learn.microsoft.com/en-us/azure/search/' }
const PURVIEW = { label: 'Microsoft Purview DSPM for AI', url: 'https://learn.microsoft.com/en-us/purview/dspm-for-ai' }

export default lesson({
  id: 'cs-knowledge',
  title: 'Knowledge sources',
  module: 'cloud',
  topic: 'copilot-studio',
  minutes: 7,
  pieces: [
    piece(
      'What you can point it at',
      [
        P('A low-code agent answers from **knowledge sources** you configure. The platform handles ingestion, chunking, embedding and retrieval, so your decisions are about **which sources, and what they contain**. Those decisions carry all the weight.'),
        TABLE(
          ['Source kind', 'Typical use', 'Watch out for'],
          ['Uploaded files', 'A fixed set of policy documents', 'They go stale unless you re-upload'],
          ['A document library or site', 'Living internal documentation', 'Permissions, and who can edit it'],
          ['A public website', 'Product documentation', 'Freshness, and content you do not control'],
          ['Business data through a connector', 'Records and tables', 'Row-level access, and query cost'],
          ['A search index you already run', 'An existing well-tuned retrieval system', 'The best option when it exists'],
        ),
        NOTE('That last row is the engineer\'s insight: if your organisation already has a well-tuned search index, pointing a low-code agent at **it** gives the business team speed and keeps your control over chunking and filtering.'),
      ],
      mc(
        'q1',
        'Your organisation already runs a well-tuned search index. What is the best knowledge configuration for a low-code agent?',
        ['Point it at the existing index, so the business team gets speed while retrieval quality and filtering stay under engineering control', 'It combines the strengths of both approaches.'],
        [
          ['Upload copies of the documents into the agent', 'Two copies, two chunking strategies, two freshness problems.'],
          ['Point it at the public website instead', 'Less content and less control.'],
          ['Rebuild the index inside the tool', 'Duplicated work and divergent quality.'],
        ],
      ),
      { goDeeper: [COPILOT, SEARCH] },
    ),
    piece(
      'Permissions: the question to ask first',
      [
        P('When an agent answers from a document library, **whose** permissions apply? There are two possible models, and the difference decides whether the agent can leak. Either the agent reads with its **own** identity (so everything it can read, every user can effectively see) or it respects the **user\'s** permissions. Establish which, before any content is added.'),
        TABLE(
          ['Model', 'Consequence'],
          ['The agent reads with its own identity', 'Every user can reach everything the agent can read'],
          ['The agent respects the user\'s permissions', 'Each user sees only what they could see directly'],
        ),
        P('If only the first is available, the rule is simple and strict: **only give the agent content that everyone who can use the agent is allowed to see**. That is a content decision, not a configuration one.'),
      ],
      mc(
        'q2',
        'An agent reads a library with its own identity, and all staff can use the agent. What follows?',
        ['Only content that all staff are allowed to see may be added to that library, because the agent effectively grants everyone its own access', 'The agent\'s access becomes everyone\'s access.'],
        [
          ['Nothing: users will only ask about their own area', 'Nothing restricts what they can ask.'],
          ['Add a prompt instruction about confidentiality', 'An instruction is not an access control.'],
          ['Restrict the agent to one channel', 'That does not restrict who may use it.'],
        ],
      ),
    ),
    piece(
      'Freshness, and uploaded files',
      [
        P('Uploaded files are a **snapshot**. They do not change when the document changes, and nobody is reminded. A connected library or site is re-crawled on a schedule, with the familiar lag. Decide which you are using, and tell users what "as of" means.'),
        FLOW(['Uploaded file', 'frozen at upload'], ['Connected source', 're-crawled on a schedule'], ['Lag between a change and the answer'], ['Users must be told']),
        TABLE(
          ['Risk', 'Mitigation'],
          ['An uploaded policy is superseded', 'Use a connected source, or an owner and a review date'],
          ['A connected source lags', 'Set expectations, and show the last refresh'],
          ['A document is deleted but still answered', 'Confirm deletions propagate, and test it'],
          ['Two versions of the same document', 'Deduplicate the sources'],
        ),
        NOTE('Two versions of the same policy in the knowledge is a specific and common failure: the agent cites whichever it retrieves, and both look authoritative.'),
      ],
      predict(
        'q3',
        'A source is re-crawled every 12 hours. What does this print for the maximum and average staleness in hours?',
        'interval = 12\nprint(interval, interval / 2)',
        ['12 6.0', 'Up to twelve hours stale, six on average. If a policy changes in the morning and someone asks that afternoon, they may get yesterday\'s answer.'],
        [
          ['12 12', 'The average wait for a uniformly timed change is half the interval.'],
          ['6 12', 'The values are reversed.'],
          ['0 0', 'A scheduled crawl always has lag.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Content quality decides answer quality',
      [
        P('With chunking and retrieval configured for you, the **content** is the main lever you have left. That makes it the place to spend effort, and it is work a business team can do well. The guidance is the same as the chunking lesson, expressed as writing advice.'),
        TABLE(
          ['Content practice', 'Why it helps retrieval'],
          ['Clear headings and short sections', 'Chunks align with topics'],
          ['One topic per page or section', 'Chunks are not mixtures'],
          ['Tables with headers, kept small', 'Rows keep their meaning'],
          ['Explicit subjects rather than pronouns', 'Chunks are self-contained'],
          ['The question words users actually use', 'Matches how people ask'],
          ['One authoritative page per topic', 'No conflicting answers'],
          ['Remove obsolete pages', 'They cannot be retrieved if deleted'],
        ),
        P('A practical approach that works: collect the real questions users ask, and make sure each has a clearly titled section that answers it in its own words.'),
      ],
      mc(
        'q4',
        'With chunking and retrieval handled by the platform, where should effort go to improve answers?',
        ['Into the content: clear headings, one topic per section, self-contained wording, and one authoritative page per topic', 'Content is the lever you still control.'],
        [
          ['Into the persona and tone settings', 'Style does not fix retrieval.'],
          ['Into adding more example phrases to topics', 'That affects triggers, not generative answers.'],
          ['Into a larger model', 'A model cannot retrieve what the content does not say clearly.'],
        ],
      ),
    ),
    piece(
      'Scope the knowledge deliberately',
      [
        P('More knowledge is not better. Adding every document in the organisation makes retrieval less precise and raises the chance of a wrong or restricted answer. Scope it to the agent\'s **declared purpose**, and give it an explicit boundary for everything else.'),
        TABLE(
          ['Agent purpose', 'In scope', 'Out of scope, and declined'],
          ['HR policy assistant', 'The HR handbook and policy pages', 'Pay for individuals, legal advice, IT questions'],
          ['IT helpdesk', 'IT documentation and known issues', 'HR matters, procurement'],
          ['Product support', 'Product documentation and FAQs', 'Pricing negotiations, roadmap'],
        ),
        NOTE('State the out-of-scope list in the agent\'s instructions **and** keep that content out of its knowledge. Instructions handle the user experience; excluded content provides the guarantee.'),
      ],
      mc(
        'q5',
        'Why both state a topic as out of scope and keep its content out of the knowledge?',
        ['The instruction gives a graceful decline, and excluding the content is the part that actually guarantees it cannot be answered', 'One is experience, the other is enforcement.'],
        [
          ['The instruction alone is sufficient', 'It can be worked around.'],
          ['Excluding content alone is sufficient', 'Then the decline is abrupt and unexplained.'],
          ['Neither matters if the persona is friendly', 'Tone is not scope.'],
        ],
      ),
    ),
    piece(
      'Govern what has been connected',
      [
        P('Finally, a low-code agent connecting to a business data source is a **data flow** that your organisation should know about. Governance tooling can report which AI applications touch which sensitive data, which is how an organisation discovers the agent somebody connected to a finance system last quarter.'),
        FLOW(['Someone builds an agent'], ['Connects a knowledge source'], ['Governance reporting sees the data flow'], ['It is reviewed and inventoried']),
        TABLE(
          ['Governance question', 'Why it matters here'],
          ['Which agents exist?', 'They can be created by many people'],
          ['What data does each touch?', 'Sensitive sources may have been connected'],
          ['Whose permissions apply?', 'The leak question from earlier'],
          ['Who owns each agent?', 'Someone must answer for it'],
          ['Is each published, and to whom?', 'Audience equals exposure'],
        ),
      ],
      mc(
        'q6',
        'Why does a low-code platform make AI governance more urgent rather than less?',
        ['Many people can create agents and connect data sources, so without reporting and an inventory nobody knows what exists or what it touches', 'Ease of creation multiplies the governance surface.'],
        [
          ['Because low-code agents are less secure by nature', 'They are not inherently insecure: they are numerous.'],
          ['Because they cannot be inventoried', 'They can, which is the recommendation.'],
          ['Because they do not use models', 'They do.'],
        ],
      ),
      { goDeeper: [PURVIEW] },
    ),
  ],
  summary: [
    'Knowledge sources can be uploaded files, document libraries, websites, business data or an existing search index, and pointing it at a well-tuned index you already run is often best.',
    'Establish whose permissions apply before adding content: if the agent reads with its own identity, only content everyone may see can be added.',
    'Uploaded files are frozen snapshots and connected sources lag, so set expectations, test deletions and avoid duplicate versions of a document.',
    'With chunking handled for you, content quality is the main lever: clear headings, one topic per section, self-contained wording. Scope knowledge to the declared purpose, and inventory every agent and the data it touches.',
  ],
  goDeeper: [COPILOT, SEARCH, PURVIEW],
})
