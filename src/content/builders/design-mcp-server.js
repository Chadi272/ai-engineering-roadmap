// Agents boss level (Builder): design an MCP server. Simplified teaching rules, not real benchmarks.
const fmt = (n) => Number(n.toFixed(1))
const CLAMP = (n) => Math.max(0, Math.min(100, n))

const OPTIONS = {
  surface: [
    { id: 'sql', label: 'One tool: run_query(sql)', desc: 'The model writes SQL against the orders database.' },
    { id: 'task3', label: 'Three task-level tools: search_orders, get_order_detail, get_customer_summary', desc: 'Each answers a question someone actually asks, in one call.' },
    { id: 'fine12', label: 'Twelve fine-grained tools, one per table and operation', desc: 'The model must combine several calls for most questions.' },
    { id: 'mirror30', label: 'Thirty tools mirroring every endpoint of the internal API', desc: 'Complete coverage of the underlying service.' },
  ],
  identity: [
    { id: 'svc_param', label: 'A service account, with customer_id as a tool argument', desc: 'One powerful credential; the model says whose data it wants.' },
    { id: 'svc_session', label: 'A service account, with the customer derived from the session', desc: 'One credential, but the model cannot name another customer.' },
    { id: 'delegated', label: 'The signed-in user\'s own delegated authority', desc: 'The database enforces that user\'s real permissions.' },
  ],
  transport: [
    { id: 'stdio', label: 'stdio: launched as a subprocess per user session', desc: 'Runs locally, with the local user\'s access.' },
    { id: 'http', label: 'Streamable HTTP: a deployed service', desc: 'One service, many sessions, with its own authentication.' },
  ],
  guards: [
    { id: 'none', label: 'No server-side limits', desc: 'Whatever the model asks for, it gets.' },
    { id: 'caps', label: 'Caps on page size and result length', desc: 'A result cannot be enormous.' },
    { id: 'full', label: 'Caps, plus per-session rate limits and outbound timeouts', desc: 'Volume and slow dependencies are bounded too.' },
  ],
  docs: [
    { id: 'minimal', label: 'Short names, one-line descriptions', desc: '"get_order: gets an order."' },
    { id: 'precise', label: 'Precise descriptions with formats, units, caps and when to use another tool instead', desc: 'Written for a capable stranger who cannot ask questions.' },
  ],
}

const find = (list, id) => list.find((o) => o.id === id)

function evaluate(c) {
  let usability = 25
  let safety = 25
  let operability = 30
  const lines = []
  const add = (slot, text, du, ds, do_) => {
    usability += du
    safety += ds
    operability += do_
    lines.push({ slot, text, d: { usability: fmt(du), safety: fmt(ds), operability: fmt(do_) } })
  }

  const s = {
    sql: [10, -40, 0, 'A single run_query tool is a database shell. Any confused or manipulated turn can read or alter anything the credential can reach.'],
    task3: [40, 15, 5, 'Three task-level tools each answer a real question in one call, so the model rarely chooses wrongly and never has to chain three calls correctly.'],
    fine12: [25, 10, 0, 'Twelve small tools force the model to combine calls for most questions, and each combination is a chance to get it wrong.'],
    mirror30: [-5, 5, -5, 'Thirty tools add about 2,400 tokens to every step and make the choice much harder. Mirroring an API is not designing a tool surface.'],
  }[c.surface]
  add('Tool surface', s[3], s[0], s[1], s[2])

  const i = {
    svc_param: [5, -25, 0, 'A powerful credential plus a customer_id argument means one mistake, or one injected instruction, reaches another customer\'s data.'],
    svc_session: [0, 10, 5, 'Deriving the customer from the session removes the cross-customer argument, though the server still holds one broad credential.'],
    delegated: [0, 22, 15, 'With the user\'s own authority, the database enforces their real permissions, so the blast radius is one user and the audit trail names them.'],
  }[c.identity]
  add('Identity', i[3], i[0], i[1], i[2])

  add(
    'Transport',
    c.transport === 'http'
      ? 'A deployed service is reachable by every internal application, with central authentication, logging and one place to patch.'
      : 'A per-session subprocess cannot serve several applications or many users, and every user would need their own local credentials.',
    0,
    c.transport === 'http' ? 0 : 5,
    c.transport === 'http' ? 30 : -25,
  )

  const g = {
    none: [0, -15, -15, 'With no caps, a single call can return a million rows into the agent\'s history, and a loop can hammer the database.'],
    caps: [0, 12, 10, 'Capping page size and result length protects both the agent\'s context and the database from one oversized request.'],
    full: [0, 22, 22, 'Caps, rate limits and outbound timeouts together mean neither a runaway loop nor a slow dependency can take the service down.'],
  }[c.guards]
  add('Server-side guards', g[3], g[0], g[1], g[2])

  add(
    'Descriptions',
    c.docs === 'precise'
      ? 'Formats, units, caps and "use search_orders if you do not have the id" are what the model actually chooses from, so precision here is the difference between right and wrong calls.'
      : 'One-line descriptions leave the model guessing about formats and boundaries, which is where wrong calls and invented ids come from.',
    c.docs === 'precise' ? 22 : -15,
    0,
    0,
  )

  return {
    scores: { usability: Math.round(CLAMP(usability)), safety: Math.round(CLAMP(safety)), operability: Math.round(CLAMP(operability)) },
    lines,
  }
}

export default {
  id: 'design-mcp-server',
  title: 'Build: design an MCP server',
  module: 'agents',
  minutes: 10,
  brief:
    'Three internal AI applications need access to the orders database. You are designing one MCP server for all of them. It must be easy for a model to use correctly, safe enough that a confused or manipulated agent cannot reach another customer\'s data, and operable as a shared service. Decide the tool surface, the identity model, the transport, the server-side guards and how the tools are described.',
  note: 'Scores come from simplified rules written for learning, not from real benchmarks. They follow the lessons on MCP architecture, primitives, transports, building servers and security.',
  baseNote: 'Every score starts from a base (usability 25, safety 25, operability 30), and each choice adds or removes points.',
  metrics: [
    { id: 'usability', label: 'Usability: the model calls it correctly', goal: 75, short: 'Usability' },
    { id: 'safety', label: 'Safety: a confused agent cannot do harm', goal: 82, short: 'Safety' },
    { id: 'operability', label: 'Operability as a shared service', goal: 70, short: 'Operability' },
  ],
  defaults: { surface: 'sql', identity: 'svc_param', transport: 'stdio', guards: 'none', docs: 'minimal' },
  slots: [
    { id: 'surface', label: 'Tool surface', options: OPTIONS.surface },
    { id: 'identity', label: 'Identity model', options: OPTIONS.identity },
    { id: 'transport', label: 'Transport', options: OPTIONS.transport },
    { id: 'guards', label: 'Server-side guards', options: OPTIONS.guards },
    { id: 'docs', label: 'Tool descriptions', options: OPTIONS.docs },
  ],
  evaluate,
  slotText(id, c) {
    return find(OPTIONS[id], c[id]).label
  },
  hints: {
    usability: 'Usability is below the goal. How many calls must the model chain for a typical question, how many tools is it choosing between, and does it know the formats and the alternatives?',
    safety: 'Safety is below the goal. What is the worst thing a manipulated agent could do with this surface, and whose authority decides which rows come back?',
    operability: 'Operability is below the goal. Can three applications and many users share this, and what stops one runaway loop from affecting everyone?',
  },
  reflections: [
    {
      when: (c) => c.surface === 'task3',
      prompt: 'Why do three task-level tools beat twelve fine-grained ones here?',
      options: [
        { id: 'a', text: 'Each question is answered in one call, so there is no multi-call sequence to get right, and the model chooses from a much shorter list.' },
        { id: 'b', text: 'Three tools use less database capacity.' },
        { id: 'c', text: 'Fine-grained tools cannot be described precisely.' },
        { id: 'd', text: 'MCP servers are limited to a few tools.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Chained calls multiply the chance of failure and the token cost of intermediate results. If a sequence of calls is always made in the same order, it should have been one tool.',
        wrong: {
          b: 'A task-level tool may query just as much data: it simply does it in one call.',
          c: 'They can be described well, and still require correct chaining.',
          d: 'There is no such limit. This is a design judgement.',
        },
      },
    },
    {
      when: (c) => c.identity === 'delegated',
      prompt: 'With delegated user authority, what happens if an injected instruction asks the agent for another customer\'s orders?',
      options: [
        { id: 'a', text: 'The database refuses, because the request carries only that user\'s permissions, so the server never had the access to grant.' },
        { id: 'b', text: 'The model notices the attack and refuses.' },
        { id: 'c', text: 'The server returns the data but logs a warning.' },
        { id: 'd', text: 'Nothing: delegated identity only affects the audit trail.' },
      ],
      answer: 'a',
      explain: {
        correct: 'This is the value of pushing enforcement down to the system that owns the data. The protection does not depend on your code being perfect, or on the model behaving well: the access simply does not exist.',
        wrong: {
          b: 'Never rely on that. Design so the capability is absent.',
          c: 'A warning after the fact is not a control.',
          d: 'It improves the audit trail and enforces real permissions.',
        },
      },
    },
    {
      when: () => true,
      prompt: 'Why is `run_query(sql)` such a dangerous tool surface, even behind a read-only credential?',
      options: [
        { id: 'a', text: 'It grants the whole expressive power of the database, so the worst plausible call is "read everything", which a narrower tool could never express.' },
        { id: 'b', text: 'Models cannot write valid SQL.' },
        { id: 'c', text: 'SQL strings are too long for a prompt.' },
        { id: 'd', text: 'It is slower than a purpose-built tool.' },
      ],
      answer: 'a',
      explain: {
        correct: 'The test to apply to any tool is: if this were called with the worst plausible arguments, would the result be acceptable? For an arbitrary query tool the answer is no, which is why a narrow task-level surface is a security decision as much as a usability one.',
        wrong: {
          b: 'Models write SQL quite well, which is part of the problem.',
          c: 'Length is not the issue.',
          d: 'Speed is not the concern: the scope of access is.',
        },
      },
    },
  ],
  points: { pass: 50, reflection: 20 },
  goDeeper: [
    { label: 'Model Context Protocol: documentation', url: 'https://modelcontextprotocol.io/' },
    { label: 'MCP reference servers (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/servers' },
  ],
}
