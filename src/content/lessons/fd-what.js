import { FLOW, NOTE, P, TABLE, lesson, mc, piece } from '../kit.js'

const FOUNDRY = { label: 'Microsoft Foundry documentation', url: 'https://learn.microsoft.com/en-us/azure/foundry/' }
const BASIC = { label: 'microsoft-foundry-basic (repo in your folder)', local: '06_Cloud_and_Enterprise/repos/microsoft-foundry-basic' }
const ARCH = { label: 'Azure AI and machine learning architecture centre', url: 'https://learn.microsoft.com/en-us/azure/architecture/ai-ml/ai-overview' }

export default lesson({
  id: 'fd-what',
  title: 'What Foundry is',
  module: 'cloud',
  topic: 'foundry',
  minutes: 6,
  pieces: [
    piece(
      'The name, first',
      [
        P('**Microsoft Foundry** is Microsoft\'s platform for building, deploying and operating AI applications and agents on Azure. It was previously called **Azure AI Foundry**, and before that **Azure AI Studio**, and it absorbed what people used to call the Azure OpenAI Service. If you read documentation or a blog post from a different year, expect a different name for the same thing.'),
        NOTE('This renaming matters practically: searching for "Azure AI Studio" or "Azure OpenAI Service" will find genuine material that describes the same platform under an older name, with older portal paths. Check the date on anything you read.'),
        TABLE(
          ['You may see', 'It means'],
          ['Azure AI Studio', 'An earlier name for this platform'],
          ['Azure AI Foundry', 'The previous name'],
          ['Microsoft Foundry', 'The current name'],
          ['Azure OpenAI Service', 'Model serving, now within Foundry'],
        ),
      ],
      mc(
        'q1',
        'You find a well-written tutorial about "Azure AI Studio". How should you treat it?',
        ['As genuine material about the same platform under an earlier name, checking its date and verifying the current portal paths and APIs', 'The concepts usually survive a rename; the specifics may not.'],
        [
          ['As a different product that is irrelevant', 'It is the same platform, renamed.'],
          ['As current and authoritative without checking', 'Paths, names and APIs may have changed.'],
          ['As a competitor\'s documentation', 'It is Microsoft\'s own, under an earlier name.'],
        ],
      ),
      { goDeeper: [FOUNDRY] },
    ),
    piece(
      'What problem it solves',
      [
        P('Everything in this course so far has been a **separate piece**: a model endpoint, a search index, prompts, evaluation, tracing, agents, content safety. Foundry\'s purpose is to put those pieces in **one place with one governance story**, so that a team can build an application without assembling five services by hand and without each team doing it differently.'),
        TABLE(
          ['Capability', 'What it corresponds to in this course'],
          ['A catalogue of models from several providers', 'Model choice, the Bedrock lesson\'s multi-provider idea'],
          ['Deployments and endpoints', 'The Azure OpenAI resources and deployments lesson'],
          ['Prompt and playground tooling', 'Prompt engineering'],
          ['A hosted agent service', 'The agents module'],
          ['Retrieval integration with Azure AI Search', 'RAG'],
          ['Evaluation', 'The RAG evaluation topic'],
          ['Tracing and monitoring', 'Observability'],
          ['Content safety and guardrails', 'Content filtering'],
        ),
      ],
      mc(
        'q2',
        'What is Foundry\'s central purpose?',
        ['To bring the separate pieces of an AI application together in one platform with consistent governance, rather than assembling several services by hand', 'Integration and governance are the point.'],
        [
          ['To provide a single proprietary model', 'It offers a catalogue from several providers.'],
          ['To replace writing application code', 'You still build the application.'],
          ['To host your databases', 'It is not a database platform.'],
        ],
      ),
    ),
    piece(
      'Where it fits in your architecture',
      [
        P('Foundry sits **between your application and the capabilities it needs**. Your application code still exists, still holds the business logic, and still owns its prompts and its policy. What changes is that the model endpoints, the agents, the evaluation and the monitoring come from one platform rather than from several.'),
        FLOW(['Your application'], ['Foundry', 'models, agents, evaluation, tracing'], ['Azure services', 'search, storage, identity, networking'], ['Your data']),
        TABLE(
          ['Foundry provides', 'You still own'],
          ['Model deployments and endpoints', 'The application and its logic'],
          ['Agent hosting, if you use it', 'The prompts and the policy'],
          ['Evaluation and tracing tooling', 'The evaluation set and what "good" means'],
          ['Content safety integration', 'Your product-specific rules'],
          ['A governance surface for administrators', 'The decisions being governed'],
        ),
      ],
      mc(
        'q3',
        'Adopting Foundry does not relieve you of which responsibility?',
        ['Owning the application logic, the prompts, the evaluation set and what counts as a good answer', 'A platform supplies capability, not judgement.'],
        [
          ['Running model infrastructure', 'That is managed for you.'],
          ['Building tracing infrastructure from scratch', 'Tracing tooling is provided.'],
          ['Integrating content safety yourself from first principles', 'It is integrated.'],
        ],
      ),
    ),
    piece(
      'Who uses it, and for what',
      [
        P('It helps to see that the platform serves several audiences at once, which explains why it has more surfaces than any one person needs.'),
        TABLE(
          ['Audience', 'What they use it for'],
          ['An AI engineer', 'Deploying models, building and tracing an application, running evaluations'],
          ['A data scientist', 'Comparing models, fine-tuning, experimenting in a playground'],
          ['A platform team', 'Project structure, quotas, networking, access control'],
          ['A security or compliance team', 'Content safety, audit, data residency, policy'],
          ['A business stakeholder', 'Evaluation results and cost reporting'],
        ),
        NOTE('As an engineer you will mostly use a small part of it: deployments, the SDK, evaluation and tracing. The rest exists so your organisation can govern what you build.'),
      ],
      mc(
        'q4',
        'Why does the platform have many surfaces an individual engineer rarely touches?',
        ['It serves several audiences at once, including platform, security and compliance teams who need to govern what engineers build', 'Governance surfaces exist for the organisation, not for the single developer.'],
        [
          ['It is poorly designed', 'The breadth reflects multiple audiences.'],
          ['Every engineer must use all of it', 'Most use a small part.'],
          ['The extra surfaces are deprecated', 'They are for other roles.'],
        ],
      ),
    ),
    piece(
      'When to use it, and when not to',
      [
        P('The honest assessment. Foundry is compelling when your organisation is **already on Azure** and values integration and governance. It is less compelling if you need provider portability above all, if your workload is tiny, or if your team is deliberately staying close to the raw APIs.'),
        TABLE(
          ['Situation', 'Fit'],
          ['An enterprise already on Azure, with compliance requirements', 'Strong: the governance story is the product'],
          ['A team needing agents, retrieval and evaluation together', 'Strong: that is the integration it offers'],
          ['A small project calling one model a few thousand times a day', 'A plain endpoint is simpler'],
          ['A product that must run on several clouds', 'Keep an abstraction layer, and expect to do work'],
          ['A team that wants full control of every stage', 'Use the parts that help, and own the rest'],
        ),
        P('The sensible posture is the one recommended throughout this course: **use the managed pieces that genuinely save you work, keep your prompts, evaluation and policy explicit and owned**, and stay able to move.'),
      ],
      mc(
        'q5',
        'Your company is on Azure, has compliance requirements, and needs retrieval, agents and evaluation together. Is Foundry a good fit?',
        ['Yes: integration and governance on a platform you already use is exactly what it is for', 'The requirements match its strengths.'],
        [
          ['No, because managed services are always worse', 'That is not a reasoned position.'],
          ['No, unless you abandon your own prompts', 'You keep your prompts and policy.'],
          ['Only if you also adopt a second cloud', 'Multi-cloud is a separate decision.'],
        ],
      ),
      { goDeeper: [BASIC, ARCH] },
    ),
    piece(
      'What the rest of this topic covers',
      [
        P('Five lessons follow, each taking one part of the platform that an AI engineer actually works with. They assume everything from the earlier modules, because the platform is an implementation of those ideas rather than a replacement for them.'),
        TABLE(
          ['Lesson', 'Question it answers'],
          ['The Foundry resource and projects', 'How is work organised and isolated?'],
          ['Foundry Agent Service', 'How do agents run on the platform?'],
          ['The model catalogue and deployments', 'How do I choose and serve a model?'],
          ['A reference architecture', 'What does a complete production system look like?'],
          ['Evaluation and observability', 'How do I know it works, and keep knowing?'],
        ),
      ],
      mc(
        'q6',
        'Why does this topic assume the earlier modules rather than teaching the concepts again?',
        ['The platform implements those concepts, so the useful knowledge is how retrieval, agents and evaluation map onto its features', 'Understanding the ideas is what makes the features usable.'],
        [
          ['The concepts do not apply on a cloud platform', 'They apply directly.'],
          ['Platform features replace the need to understand them', 'They expose settings that only make sense if you understand them.'],
          ['The earlier modules were optional', 'They are the foundation for this one.'],
        ],
      ),
    ),
  ],
  summary: [
    'Microsoft Foundry is Microsoft\'s AI platform on Azure, previously Azure AI Foundry and Azure AI Studio, and it absorbed the Azure OpenAI Service. Check the date on anything you read.',
    'Its purpose is to bring models, agents, retrieval, evaluation, tracing and content safety together with one governance story.',
    'It provides capability; you still own the application logic, prompts, evaluation set and definition of a good answer.',
    'It fits organisations already on Azure that value integration and governance, and matters less for tiny workloads or strict provider portability.',
  ],
  goDeeper: [FOUNDRY, BASIC, ARCH],
})
