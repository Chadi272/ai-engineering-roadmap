// Cloud boss level (Builder): from DEV to PROD. Simplified teaching rules, not real benchmarks.
const fmt = (n) => Number(n.toFixed(1))
const CLAMP = (n) => Math.max(0, Math.min(100, n))

const OPTIONS = {
  env: [
    { id: 'shared', label: 'One shared environment for everything', desc: 'Developers, tests and users all use the same resources and quota.' },
    { id: 'dev_prod', label: 'Development and production, separated', desc: 'Two sets of resources, with production kept for users.' },
    { id: 'three', label: 'Development, test and production, each with its own resources', desc: 'Separate quota, data, identities and networking per environment.' },
  ],
  gate: [
    { id: 'none', label: 'No automated checks before release', desc: 'Someone tries it and decides it looks right.' },
    { id: 'tests', label: 'Unit tests, prompt rendering and schema checks', desc: 'Cheap deterministic checks, with no quality measurement.' },
    { id: 'tests_eval', label: 'Those checks plus an evaluation gate', desc: 'Absolute thresholds, a regression tolerance and must-pass categories.' },
  ],
  ver: [
    { id: 'code', label: 'Version the code', desc: 'Prompts, model versions and the index are whatever they happen to be.' },
    { id: 'code_prompts', label: 'Version the code and the prompts', desc: 'Prompts are files in the repository with ids.' },
    { id: 'release_id', label: 'One release id covering code, prompts, model version and index version', desc: 'Recorded in every trace, and rolled back as a unit.' },
  ],
  roll: [
    { id: 'all_at_once', label: 'Replace everything at once', desc: 'The new version serves all traffic immediately.' },
    { id: 'rolling', label: 'Rolling update behind readiness checks', desc: 'New instances must report ready before they take traffic.' },
    { id: 'canary', label: 'Rolling, with a gradual traffic shift and a retained previous revision', desc: 'A small share goes to the new version first, and rollback is a traffic shift.' },
  ],
  mon: [
    { id: 'errors', label: 'Monitor errors and latency', desc: 'The ordinary application signals.' },
    { id: 'full', label: 'Errors and latency, plus cost per request and sampled quality', desc: 'Including index freshness and sampled faithfulness.' },
  ],
}

const find = (list, id) => list.find((o) => o.id === id)

function evaluate(c) {
  let safety = 20
  let diagnosability = 15
  let velocity = 60
  const lines = []
  const add = (slot, text, ds, dd, dv) => {
    safety += ds
    diagnosability += dd
    velocity += dv
    lines.push({ slot, text, d: { safety: fmt(ds), diagnosability: fmt(dd), velocity: fmt(dv) } })
  }

  const e = {
    shared: [-10, -5, 8, 'One environment means a load test can throttle users and an experiment can reach real data. It is quick, and every mistake is a production mistake.'],
    dev_prod: [10, 0, 4, 'Separating production protects users from experiments, and there is still nowhere to run checks against realistic data before release.'],
    three: [22, 5, -4, 'Separate quota, data, identities and networking per environment, so nothing a developer does can touch production, and a test can run on realistic data.'],
  }[c.env]
  add('Environments', e[3], e[0], e[1], e[2])

  const g = {
    none: [-15, 0, 10, 'Shipping on an opinion is fast until the first regression reaches users, after which nothing can be changed with confidence.'],
    tests: [10, 3, 2, 'Deterministic checks catch broken templates, schemas and configuration, and they say nothing about whether the answers are any good.'],
    tests_eval: [30, 10, -4, 'An evaluation gate turns "is this good enough?" into the same measured decision every time, with must-pass categories for failures that are never acceptable.'],
  }[c.gate]
  add('Pre-release checks', g[3], g[0], g[1], g[2])

  const v = {
    code: [0, -5, 0, 'With only the code versioned, a behaviour change with no deployment cannot be explained at all.'],
    code_prompts: [8, 15, 2, 'Versioned prompts explain many changes, and the model version and index remain invisible.'],
    release_id: [15, 35, 6, 'One release id covering code, prompts, model version and index makes any behaviour change a lookup rather than an investigation, and makes rollback a unit.'],
  }[c.ver]
  add('Versioning', v[3], v[0], v[1], v[2])

  const r = {
    all_at_once: [-12, 0, 6, 'Replacing everything at once is the fastest release and exposes every user to a regression simultaneously.'],
    rolling: [12, 0, 0, 'Readiness checks mean traffic only reaches instances that can serve it, which matters when a model takes a minute to load.'],
    canary: [22, 5, -4, 'A gradual shift exposes a small share first, which is how a qualitative regression is caught, and a retained revision makes rollback a traffic shift.'],
  }[c.roll]
  add('Rollout', r[3], r[0], r[1], r[2])

  add(
    'Monitoring',
    c.mon === 'full'
      ? 'Cost per request, sampled quality and index freshness catch the failures that produce no errors at all: stale answers, quiet quality drift and a doubled bill.'
      : 'Errors and latency miss every AI-specific failure, because a system answering confidently wrong is healthy by those measures.',
    c.mon === 'full' ? 8 : 0,
    c.mon === 'full' ? 20 : 0,
    c.mon === 'full' ? 2 : 0,
  )

  return {
    scores: { safety: Math.round(CLAMP(safety)), diagnosability: Math.round(CLAMP(diagnosability)), velocity: Math.round(CLAMP(velocity)) },
    lines,
  }
}

export default {
  id: 'dev-to-prod',
  title: 'Build: from DEV to PROD',
  module: 'cloud',
  minutes: 10,
  brief:
    'A team has a working RAG assistant on one laptop and a deadline. They need a release path: a way to change prompts, models and code without breaking users, to explain any change in behaviour, and to keep shipping quickly. Design the environments, the pre-release checks, the versioning, the rollout and the monitoring.',
  note: 'Scores come from simplified rules written for learning, not from real benchmarks. They follow the lessons on environments, infrastructure as code, pipelines, versioning, evaluation gates and observability.',
  baseNote: 'Every score starts from a base (release safety 20, diagnosability 15, velocity 60), and each choice adds or removes points.',
  metrics: [
    { id: 'safety', label: 'Release safety', goal: 85, short: 'Safety' },
    { id: 'diagnosability', label: 'Ability to explain a change', goal: 75, short: 'Diagnosis' },
    { id: 'velocity', label: 'Shipping velocity', goal: 55, short: 'Velocity' },
  ],
  defaults: { env: 'shared', gate: 'none', ver: 'code', roll: 'all_at_once', mon: 'errors' },
  slots: [
    { id: 'env', label: 'Environments', options: OPTIONS.env },
    { id: 'gate', label: 'Pre-release checks', options: OPTIONS.gate },
    { id: 'ver', label: 'Versioning', options: OPTIONS.ver },
    { id: 'roll', label: 'Rollout', options: OPTIONS.roll },
    { id: 'mon', label: 'Monitoring', options: OPTIONS.mon },
  ],
  evaluate,
  slotText(id, c) {
    return find(OPTIONS[id], c[id]).label
  },
  hints: {
    safety: 'Release safety is below the goal. What measures quality before a release, what protects users from an experiment, and what limits how many people see a regression first?',
    diagnosability: 'Diagnosability is below the goal. Behaviour can change without a code deployment: what records the prompt, model and index that actually answered, and what would notice a quiet quality drift?',
    velocity: 'Velocity is below the goal. Which choices add waiting to every release, and which ones give back time by making failures quick to find?',
  },
  reflections: [
    {
      when: (c) => c.ver === 'release_id',
      prompt: 'Behaviour changes overnight with no code deployment. How does a single release id covering code, prompts, model version and index help?',
      options: [
        { id: 'a', text: 'Every trace names the release, so the question becomes a lookup and a diff of two release records rather than an investigation.' },
        { id: 'b', text: 'It prevents the model version from ever changing.' },
        { id: 'c', text: 'It makes the model deterministic.' },
        { id: 'd', text: 'It removes the need for monitoring.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Three of the four things that change behaviour are invisible in a normal deployment history. Recording them together, and in every trace, is what turns "nobody knows why" into a two-minute diff.',
        wrong: {
          b: 'A deployment can still be repointed: the record is how you find out that it was.',
          c: 'Outputs still vary. What becomes certain is what produced them.',
          d: 'Monitoring is what tells you something changed at all.',
        },
      },
    },
    {
      when: (c) => c.mon === 'full',
      prompt: 'Why add cost per request, sampled quality and index freshness to error and latency monitoring?',
      options: [
        { id: 'a', text: 'The worst AI failures produce no errors: stale answers, quality drift and a doubled bill all look perfectly healthy to error and latency monitoring.' },
        { id: 'b', text: 'Because errors are impossible in AI systems.' },
        { id: 'c', text: 'Because quality cannot be measured in production.' },
        { id: 'd', text: 'To reduce the number of dashboards.' },
      ],
      answer: 'a',
      explain: {
        correct: 'An ingestion pipeline that stopped three weeks ago produces no errors and perfect latency. Only freshness catches it, just as only sampled quality catches drift and only cost per request catches a prompt that quietly tripled the context.',
        wrong: {
          b: 'Errors happen too: they are simply not the dangerous failures here.',
          c: 'It can, by sampling and judging live traffic.',
          d: 'It adds signals, and each one answers a real question.',
        },
      },
    },
    {
      when: () => true,
      prompt: 'Your evaluation gate blocks a release for a two-point drop that turns out to be within run-to-run noise. What is the right response?',
      options: [
        { id: 'a', text: 'Measure the noise by running the set twice unchanged, reduce it (temperature 0, more cases, a pinned judge), and set the tolerance just above what remains.' },
        { id: 'b', text: 'Remove the gate, since it blocks good releases.' },
        { id: 'c', text: 'Widen the tolerance to twenty points so it never blocks.' },
        { id: 'd', text: 'Ignore the gate result and release anyway, without recording it.' },
      ],
      answer: 'a',
      explain: {
        correct: 'A gate that blocks on noise gets disabled within a month, and a tolerance wider than real regressions is no gate at all. Measure the noise, reduce it, then set the threshold with evidence, and keep a recorded override for genuine trade-offs.',
        wrong: {
          b: 'Then nothing measures quality before release.',
          c: 'A twenty-point tolerance would let a severe regression through.',
          d: 'An unrecorded override is how a gate quietly stops mattering.',
        },
      },
    },
  ],
  points: { pass: 50, reflection: 20 },
  goDeeper: [
    { label: 'Azure Developer CLI (azd) documentation', url: 'https://learn.microsoft.com/en-us/azure/developer/azure-developer-cli/' },
    { label: 'Observability in Generative AI (Microsoft Foundry)', url: 'https://learn.microsoft.com/en-us/azure/foundry/concepts/observability' },
  ],
}
