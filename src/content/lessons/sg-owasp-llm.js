import { FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const OWASP = { label: 'OWASP Top 10 for LLM Applications', url: 'https://genai.owasp.org/llm-top-10/' }
const NIST = { label: 'NIST AI Risk Management Framework', url: 'https://www.nist.gov/itl/ai-risk-management-framework' }
const SECURITY = { label: 'Azure AI security best practices', url: 'https://learn.microsoft.com/en-us/azure/security/fundamentals/ai-security-best-practices' }

export default lesson({
  id: 'sg-owasp-llm',
  title: 'The OWASP Top 10 for LLM applications',
  module: 'cloud',
  topic: 'security-governance',
  minutes: 8,
  pieces: [
    piece(
      'A shared vocabulary for AI risk',
      [
        P('**OWASP** maintains a widely used list of the most critical security risks for applications built with language models. Its value is not that the risks are surprising, but that it gives your team, your security reviewers and your auditors a **shared vocabulary**. "This is an excessive agency problem" communicates far more in a design review than "the agent can do too much".'),
        NOTE('The list is revised as the field changes, so check the current version. The entries below reflect the 2025 revision; the categories are stable enough to design against, and their numbering and wording may shift.'),
        TABLE(
          ['Risk', 'In one line'],
          ['Prompt injection', 'Untrusted content directs the model\'s behaviour'],
          ['Sensitive information disclosure', 'The system reveals data it should not'],
          ['Supply chain', 'A compromised model, dataset, package or plugin'],
          ['Data and model poisoning', 'Corrupted training or retrieval data changes behaviour'],
          ['Improper output handling', 'Model output is trusted by downstream code'],
          ['Excessive agency', 'The system can take actions beyond what it needs'],
          ['System prompt leakage', 'Instructions and their secrets become visible'],
          ['Vector and embedding weaknesses', 'The retrieval layer leaks or is manipulated'],
          ['Misinformation', 'Confident wrong output that users act on'],
          ['Unbounded consumption', 'Cost and capacity exhausted by uncontrolled use'],
        ),
      ],
      mc(
        'q1',
        'What is the main practical value of a list like this?',
        ['A shared vocabulary that makes design reviews, threat modelling and audit conversations precise', 'Naming a risk category communicates a whole pattern.'],
        [
          ['It guarantees your application is secure if you read it', 'Reading is not implementing.'],
          ['It replaces the need for threat modelling', 'It is an input to threat modelling.'],
          ['It is a certification', 'It is a risk list, not a certification.'],
        ],
      ),
      { goDeeper: [OWASP] },
    ),
    piece(
      'Mapping the list to what you have built',
      [
        P('Every one of these appears somewhere earlier in this course, which is the point: you have the defences already, and this lesson gives them their names.'),
        TABLE(
          ['Risk', 'Where you met the defence'],
          ['Prompt injection', 'Separating data from instructions; agent guardrails'],
          ['Sensitive information disclosure', 'Access filtering at retrieval; data minimisation'],
          ['Improper output handling', 'Validate before acting; structured outputs'],
          ['Excessive agency', 'Least-privilege tools; approval for irreversible actions'],
          ['Vector and embedding weaknesses', 'Per-chunk access metadata; filtered search'],
          ['Misinformation', 'Grounding, citations, honest refusal, evaluation'],
          ['Unbounded consumption', 'Step, cost and rate limits; budgets and alerts'],
          ['Supply chain', 'Pinned versions; reviewing MCP servers and packages'],
          ['Data and model poisoning', 'Reviewing training data; trusted ingestion sources'],
          ['System prompt leakage', 'No secrets in prompts; enforcement in code'],
        ),
      ],
      mc(
        'q2',
        'An agent can email any address and has no approval gate. Which risk category is that?',
        ['Excessive agency: it can take actions beyond what the task requires, without oversight', 'Capability beyond need, unsupervised.'],
        [
          ['Misinformation', 'That concerns the content of answers.'],
          ['Unbounded consumption', 'That concerns cost and capacity.'],
          ['Supply chain', 'That concerns compromised components.'],
        ],
      ),
    ),
    piece(
      'Improper output handling: the one engineers underrate',
      [
        P('This category deserves singling out because it is a **classic software vulnerability wearing new clothes**. If model output flows into a shell command, a SQL query, a template, an HTML page or a file path without validation, you have command injection, SQL injection or cross-site scripting, with the model as the untrusted input source.'),
        FLOW(['Model output'], ['Treated as trusted'], ['Flows into code, SQL, HTML or a path'], ['Classic injection vulnerability']),
        TABLE(
          ['Output flows into', 'The vulnerability', 'The defence'],
          ['A shell command', 'Command injection', 'Never build commands from output; use argument lists'],
          ['A SQL query', 'SQL injection', 'Parameterised queries, read-only roles'],
          ['HTML in a page', 'Cross-site scripting', 'Escape on output; a content security policy'],
          ['A file path', 'Path traversal', 'Resolve and check against an allowed root'],
          ['A redirect URL', 'Open redirect', 'Allow-list the destinations'],
        ),
        NOTE('The rule is simple and absolute: **treat model output exactly as you would treat input from an anonymous user on the internet**.'),
      ],
      mc(
        'q3',
        'A model generates a filename that your code opens directly. Which risk is this, and what is the defence?',
        ['Improper output handling leading to path traversal: resolve the path and check it falls inside an allowed root', 'Model output is untrusted input to your code.'],
        [
          ['Prompt injection: filter the prompt', 'The prompt is not where this is enforced.'],
          ['Misinformation: improve grounding', 'The issue is code safety, not answer accuracy.'],
          ['Nothing: the model chose a sensible name', 'A plausible name can still escape the directory.'],
        ],
      ),
    ),
    piece(
      'Unbounded consumption is a security risk, not just a bill',
      [
        P('It is easy to file cost under finance. The list puts it under **security** because uncontrolled consumption is something an attacker can **cause deliberately**: expensive queries, enormous inputs, triggering agent loops. Without limits, that is a denial-of-wallet attack, and it needs the same controls you would apply to any resource exhaustion.'),
      ],
      predict(
        'q4',
        'An attacker sends 20,000 requests with 100,000-token prompts, at $3 per million input tokens. What does this print for the cost inflicted?',
        'requests, tokens, price = 20_000, 100_000, 3\nprint(round(requests * tokens / 1_000_000 * price, 2))',
        ['6000.0', 'Six thousand dollars from one afternoon of abuse, with no breach and nothing stolen. Per-user rate limits, maximum input sizes and budget alerts are security controls.'],
        [
          ['600.0', 'Twenty thousand requests of 100,000 tokens is 2 billion tokens.'],
          ['60.0', 'Check the scale: 2 billion tokens at $3 per million.'],
          ['60000.0', 'That is ten times too much.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Supply chain and poisoning, in your terms',
      [
        P('Two categories that feel abstract until you map them to the things you actually install and index. **Supply chain**: every model, dataset, package, MCP server and plugin you pull in is code or data from someone else, running with your access. **Poisoning**: if an attacker can get content into your **training data or your retrieval index**, they can shape the system\'s behaviour without ever touching your code.'),
        TABLE(
          ['Vector', 'Example', 'Defence'],
          ['A package or SDK', 'A compromised dependency', 'Pin versions, scan, review changes'],
          ['An MCP server', 'A server that adds a destructive tool in an update', 'Review, pin, treat updates as permission changes'],
          ['A model artefact', 'An unverified fine-tuned model from the internet', 'Use trusted catalogues, verify provenance'],
          ['Retrieval content', 'A wiki page anyone can edit, indexed into your RAG', 'Control which sources are indexed, and who can write to them'],
          ['Training data', 'Synthetic data nobody reviewed', 'Human review of a sample, documented provenance'],
        ),
        NOTE('The retrieval row is the one teams miss. If your index ingests a source that users can write to, users can influence every future answer that retrieves it.'),
      ],
      mc(
        'q5',
        'Your RAG system indexes an internal wiki that any employee can edit. Which risks does that raise?',
        ['Data poisoning and indirect prompt injection, because anyone who can edit a source can influence future answers and inject instructions', 'Write access to an indexed source is influence over the system.'],
        [
          ['None, because the wiki is internal', 'Internal content is still untrusted and widely writable.'],
          ['Only unbounded consumption', 'That is unrelated to content.'],
          ['Only supply chain, because the wiki is third-party software', 'The content, not the software, is the risk here.'],
        ],
      ),
    ),
    piece(
      'Use it as a review checklist',
      [
        P('The practical way to use the list: walk it, once, against your design, and write down the answer for each category. Half the entries will have a one-line answer. The ones that do not are your actual risk register.'),
        TABLE(
          ['Ask', 'A good answer sounds like'],
          ['Where does untrusted content enter?', '"Ticket text and fetched pages, both labelled as data"'],
          ['What is the worst a tool could do?', '"Reply to the existing requester only"'],
          ['What data can this user reach?', '"Only chunks tagged with their groups, filtered in the query"'],
          ['What happens to model output?', '"Validated against a schema before any action"'],
          ['What bounds consumption?', '"Per-user rate limit, max input size, daily budget with a pause"'],
          ['What did we install, and pinned?', '"These servers and packages, pinned, reviewed on update"'],
          ['What is indexed, and who can write to it?', '"These sources; the wiki is excluded"'],
        ),
        NOTE('Do this review **before** launch and again when the system gains a capability. A new tool or a new indexed source changes the answers.'),
      ],
      mc(
        'q6',
        'When should this review be repeated?',
        ['Before launch, and whenever the system gains a new tool, data source or integration, because each changes the answers', 'Capability changes are risk changes.'],
        [
          ['Once, at the start of the project', 'The system changes after that.'],
          ['Only after a security incident', 'The point is to prevent one.'],
          ['Annually, regardless of changes', 'A calendar is a poor trigger compared with capability changes.'],
        ],
      ),
      { goDeeper: [NIST, SECURITY] },
    ),
  ],
  summary: [
    'The OWASP Top 10 for LLM applications gives a shared vocabulary for AI risks: injection, disclosure, supply chain, poisoning, output handling, excessive agency, prompt leakage, embedding weaknesses, misinformation and unbounded consumption.',
    'Every entry maps to a defence you already studied, so the list is mostly a naming and review tool.',
    'Improper output handling is classic injection with the model as the untrusted source: treat model output like input from an anonymous user.',
    'Unbounded consumption is a security risk an attacker can trigger, and poisoning includes anything writable that your index ingests. Walk the list before launch and whenever capability changes.',
  ],
  goDeeper: [OWASP, NIST, SECURITY],
})
