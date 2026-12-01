// Cloud boss level (Builder): a secure AI platform. Simplified teaching rules, not real benchmarks.
const fmt = (n) => Number(n.toFixed(1))
const CLAMP = (n) => Math.max(0, Math.min(100, n))

const OPTIONS = {
  ident: [
    { id: 'keys_config', label: 'API keys in configuration files', desc: 'Each service holds a long-lived key, deployed with its configuration.' },
    { id: 'keys_store', label: 'API keys in a managed secret store, injected at run time', desc: 'Keys exist, and are access-controlled, audited and rotatable.' },
    { id: 'managed', label: 'Workload identity with least-privilege roles per hop', desc: 'No secret at all, and every call is attributable to an identity.' },
  ],
  net: [
    { id: 'public', label: 'Public endpoints, reachable from anywhere', desc: 'Simple, and a leaked credential works from any network.' },
    { id: 'ip_rules', label: 'Public endpoints restricted to approved networks', desc: 'Firewall rules limit who can reach the service.' },
    { id: 'private', label: 'Private endpoints, public access disabled, egress restricted', desc: 'No internet path in, and no arbitrary path out.' },
  ],
  data: [
    { id: 'all_instruct', label: 'Retrieve from the whole corpus, and instruct the model to withhold restricted content', desc: 'Everything is retrievable; the model is asked to be careful.' },
    { id: 'post_filter', label: 'Retrieve from the whole corpus, then filter the results in the application', desc: 'Restricted chunks are removed after retrieval.' },
    { id: 'metadata', label: 'Access groups on every chunk, filtered inside the search query', desc: 'Restricted chunks are never retrieved for that user.' },
  ],
  safe: [
    { id: 'none', label: 'No content safety', desc: 'Whatever the model produces is returned.' },
    { id: 'platform', label: 'Platform content filtering on input and output', desc: 'Harm categories, with configured thresholds.' },
    { id: 'layered', label: 'Platform filtering, plus your own scope and output checks and injection detection', desc: 'Harm, product policy, schema validation and attack detection.' },
  ],
  ten: [
    { id: 'shared', label: 'One shared pipeline for all customers', desc: 'Tenancy is handled wherever each feature happens to handle it.' },
    { id: 'app_filter', label: 'A tenant filter applied in the application', desc: 'Each query is scoped by the tenant in code.' },
    { id: 'central', label: 'Tenant enforced centrally, in retrieval, cache keys, logs and evaluation', desc: 'Every layer carries the tenant, applied in one place.' },
  ],
}

const find = (list, id) => list.find((o) => o.id === id)

function evaluate(c) {
  let security = 15
  let compliance = 20
  let operability = 70
  const lines = []
  const add = (slot, text, ds, dc, do_) => {
    security += ds
    compliance += dc
    operability += do_
    lines.push({ slot, text, d: { security: fmt(ds), compliance: fmt(dc), operability: fmt(do_) } })
  }

  const i = {
    keys_config: [-18, -18, -6, 'A long-lived key in configuration is readable wherever that configuration goes, cannot be attributed to a caller, and brings rotation chores and incidents.'],
    keys_store: [8, 8, 0, 'A secret store makes keys access-controlled, audited and rotatable. There is still a secret, and it can still be copied or logged.'],
    managed: [25, 22, 4, 'With workload identity there is nothing to leak or rotate, every call is attributable, and roles can be narrowed per hop. It also removes the rotation work entirely.'],
  }[c.ident]
  add('Identity', i[3], i[0], i[1], i[2])

  const n = {
    public: [-22, -26, 4, 'A public endpoint means a leaked credential is usable from anywhere, and most regulated environments will not accept it.'],
    ip_rules: [6, 4, 2, 'Network rules stop casual access and leave the endpoint publicly addressable, which many reviews treat as a finding.'],
    private: [22, 24, -6, 'Private endpoints with public access disabled remove the internet path, and restricted egress closes the exfiltration route an injection would use. It costs network plumbing and makes local development harder.'],
  }[c.net]
  add('Networking', n[3], n[0], n[1], n[2])

  const d = {
    all_instruct: [-25, -25, 2, 'Instructing the model to withhold restricted content is not an access control: the content is in the prompt and can be revealed.'],
    post_filter: [2, 0, -4, 'Filtering after retrieval keeps restricted chunks out of the answer, and they were still retrieved and placed in the context, and the user may get fewer results than asked for.'],
    metadata: [25, 25, -1, 'Access groups on every chunk, filtered inside the query, mean restricted content is never retrieved at all. What is not retrieved cannot be leaked.'],
  }[c.data]
  add('Data access', d[3], d[0], d[1], d[2])

  const s = {
    none: [-22, -25, 3, 'With no content safety, harmful output and obvious attacks reach users unfiltered.'],
    platform: [10, 10, -1, 'Platform filtering handles general harm on both sides, and it knows nothing about your product rules.'],
    layered: [22, 20, -4, 'Platform filtering for harm, your own scope and output checks for product policy, and injection detection as a layer. It brings false positives that need a review path.'],
  }[c.safe]
  add('Content safety', s[3], s[0], s[1], s[2])

  const t = {
    shared: [-20, -20, 3, 'Without central tenant enforcement, one forgotten filter or one cache key without the tenant serves another customer\'s data.'],
    app_filter: [6, 4, 0, 'An application-level filter works while every path remembers it, and the cache, the logs and the evaluation data are easy to forget.'],
    central: [20, 20, -2, 'Tenant carried and enforced in retrieval, cache keys, logs and evaluation means isolation holds in every layer rather than in most of them.'],
  }[c.ten]
  add('Multi-tenancy', t[3], t[0], t[1], t[2])

  return {
    scores: { security: Math.round(CLAMP(security)), compliance: Math.round(CLAMP(compliance)), operability: Math.round(CLAMP(operability)) },
    lines,
  }
}

export default {
  id: 'secure-ai-platform',
  title: 'Build: a secure AI platform',
  module: 'cloud',
  minutes: 10,
  brief:
    'A regulated company is launching an AI assistant over internal documents, serving several business units from one platform. Security review will ask how credentials, networks, data access, content safety and tenant isolation are handled, and the team still has to be able to operate and develop it. Design the platform.',
  note: 'Scores come from simplified rules written for learning, not from real benchmarks. They follow the lessons on identity, networking, privacy, content safety, retrieval filtering and governance.',
  baseNote: 'Every score starts from a base (security 15, compliance readiness 20, operability 70), and each choice adds or removes points.',
  metrics: [
    { id: 'security', label: 'Security posture', goal: 88, short: 'Security' },
    { id: 'compliance', label: 'Compliance readiness', goal: 86, short: 'Compliance' },
    { id: 'operability', label: 'Operability for the team', goal: 60, short: 'Operability' },
  ],
  defaults: { ident: 'keys_config', net: 'public', data: 'all_instruct', safe: 'none', ten: 'shared' },
  slots: [
    { id: 'ident', label: 'Identity and credentials', options: OPTIONS.ident },
    { id: 'net', label: 'Networking', options: OPTIONS.net },
    { id: 'data', label: 'Data access', options: OPTIONS.data },
    { id: 'safe', label: 'Content safety', options: OPTIONS.safe },
    { id: 'ten', label: 'Multi-tenancy', options: OPTIONS.ten },
  ],
  evaluate,
  slotText(id, c) {
    return find(OPTIONS[id], c[id]).label
  },
  hints: {
    security: 'Security is below the goal. Which choice leaves a long-lived secret somewhere, which lets restricted content into the prompt at all, and which relies on the model behaving well?',
    compliance: 'Compliance readiness is below the goal. A reviewer will ask three questions: can a credential leak, can one customer reach another\'s data, and can the endpoint be reached from the internet?',
    operability: 'Operability is below the goal. Which choices add real work for the team, and which give work back? Remember that some strong controls remove chores rather than adding them.',
  },
  reflections: [
    {
      when: (c) => c.data === 'metadata',
      prompt: 'Why is filtering inside the search query stronger than removing restricted results afterwards?',
      options: [
        { id: 'a', text: 'Restricted chunks are never retrieved, so they never enter the prompt, the trace or the cache, and cannot be leaked by any later mistake.' },
        { id: 'b', text: 'It returns more results to the user.' },
        { id: 'c', text: 'It makes the embedding model more accurate.' },
        { id: 'd', text: 'Post-filtering is not technically possible.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Post-filtering protects the answer and still places restricted content in the prompt, the trace and possibly a cache entry. Filtering in the query means the data never leaves the index, which is the only version that survives a later bug.',
        wrong: {
          b: 'It usually returns fewer, because fewer candidates qualify.',
          c: 'The embedding model is unaffected.',
          d: 'It is possible, and weaker.',
        },
      },
    },
    {
      when: (c) => c.ident === 'managed',
      prompt: 'Why does workload identity improve operability as well as security?',
      options: [
        { id: 'a', text: 'There is no secret to store, rotate, distribute or recover, so a recurring operational chore and a class of incident both disappear.' },
        { id: 'b', text: 'It makes model calls faster.' },
        { id: 'c', text: 'It removes the need for role assignments.' },
        { id: 'd', text: 'It allows local development without any authentication.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Key rotation is work, rotation under pressure is an incident, and a leaked key is an emergency. Removing the secret removes all three, which is why this is one of the few controls that makes life easier as well as safer.',
        wrong: {
          b: 'Token acquisition adds a little work, not less.',
          c: 'Roles become more important, and more precise.',
          d: 'Local development uses the developer\'s own identity, which is still authentication.',
        },
      },
    },
    {
      when: () => true,
      prompt: 'A reviewer asks how you stop one business unit seeing another\'s documents. What is the complete answer?',
      options: [
        { id: 'a', text: 'Access groups on every chunk, filtered inside the query by the signed-in user, with the tenant also carried in cache keys, logs and evaluation data, enforced in one place.' },
        { id: 'b', text: 'The system prompt tells the model to respect confidentiality.' },
        { id: 'c', text: 'Each business unit has its own persona and tone.' },
        { id: 'd', text: 'Documents are given confusing file names.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Isolation has to hold in every layer. The query filter is the main control, and a cache keyed without the tenant, or an evaluation set mixing tenants, will defeat it just as effectively as a missing filter.',
        wrong: {
          b: 'An instruction is a preference, not an access control.',
          c: 'Tone has nothing to do with access.',
          d: 'Obscurity is not a control.',
        },
      },
    },
  ],
  points: { pass: 50, reflection: 20 },
  goDeeper: [
    { label: 'Azure security baseline for Microsoft Foundry', url: 'https://learn.microsoft.com/en-us/security/benchmark/azure/baselines/azure-ai-foundry-security-baseline' },
    { label: 'OWASP Top 10 for LLM Applications', url: 'https://genai.owasp.org/llm-top-10/' },
  ],
}
