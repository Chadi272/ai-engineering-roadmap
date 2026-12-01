// Foundation boss level (Builder): scale a chat app. Scores use simplified teaching rules, not real benchmarks.
const fmt = (n) => Number(n.toFixed(1))
const CLAMP = (n) => Math.max(0, Math.min(100, n))

const OPTIONS = {
  servers: [
    { id: '1', label: '1 web server', desc: 'Simple and cheap. One machine does all the work, and if it fails the app is down.' },
    { id: '3', label: '3 web servers', desc: 'Work is shared, and one can fail without taking the app down. Costs more.' },
    { id: '6', label: '6 web servers', desc: 'Lots of capacity, with diminishing returns for this load, and a high bill.' },
  ],
  balancer: [
    { id: 'none', label: 'No load balancer', desc: 'Traffic goes to one address. Extra servers cannot share it.' },
    { id: 'single', label: 'One load balancer', desc: 'Spreads requests and removes dead servers from rotation. It is itself a single point of failure.' },
    { id: 'pair', label: 'A redundant pair of load balancers', desc: 'No single point of failure at the front door, at a higher cost.' },
  ],
  sessions: [
    { id: 'memory', label: 'Sessions in each server\'s memory', desc: 'Simple, but a user\'s session exists only on the server that created it.' },
    { id: 'shared', label: 'Sessions in a shared store', desc: 'Every server can read every session, so users can be sent anywhere.' },
  ],
  database: [
    { id: 'single', label: 'One database', desc: 'Simple. Every read and write goes to the same machine.' },
    { id: 'replicas', label: 'A primary plus read replicas', desc: 'Reads are spread over copies, and a copy can take over if the primary fails. Costs more, and replicas can lag.' },
  ],
  cache: [
    { id: 'none', label: 'No cache', desc: 'Every read goes to the database.' },
    { id: 'cache', label: 'A cache for hot data', desc: 'Recent messages and profiles are served from fast memory.' },
  ],
  queue: [
    { id: 'none', label: 'No queue', desc: 'Notifications and emails are sent while the user waits.' },
    { id: 'queue', label: 'A queue with workers for slow jobs', desc: 'The app replies at once, and workers send notifications in the background.' },
  ],
  cdn: [
    { id: 'none', label: 'No CDN', desc: 'Images and scripts come from your own servers.' },
    { id: 'cdn', label: 'A CDN for static files', desc: 'Static files are served from locations near each user.' },
  ],
}

const find = (list, id) => list.find((o) => o.id === id)

function evaluate(c) {
  let perf = 30
  let avail = 40
  let cost = 90
  const lines = []
  const add = (slot, text, dp, da, dc) => {
    perf += dp
    avail += da
    cost += dc
    lines.push({ slot, text, d: { performance: fmt(dp), availability: fmt(da), cost: fmt(dc) } })
  }
  const multi = c.servers !== '1'
  const spread = c.balancer !== 'none'

  const sv = { 1: [0, 0, 0], 3: [18, 20, -12], 6: [24, 24, -25] }[c.servers]
  const idle = multi && !spread
  add(
    `Web servers (${c.servers})`,
    idle
      ? 'Extra servers sit idle: without a load balancer, all traffic still arrives at one machine.'
      : multi
        ? 'More servers share the work, and one can fail without stopping the app.'
        : 'One server does everything. It is cheap, but it is the only thing between users and an outage.',
    idle ? sv[0] * 0.25 : sv[0],
    idle ? sv[1] * 0.25 : sv[1],
    sv[2],
  )

  const lb = { none: [0, 0, 0], single: [6, 6, -5], pair: [6, 16, -10] }[c.balancer]
  const eff = multi ? 1 : 0.2
  add(
    'Load balancer',
    c.balancer === 'none'
      ? 'Nothing spreads the traffic or checks that servers are healthy.'
      : c.balancer === 'single'
        ? 'Spreads traffic and drops dead servers, but if the balancer itself fails, everything is down.'
        : 'A redundant pair removes the single point of failure at the front door.',
    lb[0] * eff,
    lb[1] * eff,
    lb[2],
  )

  if (c.sessions === 'shared') {
    add('Sessions', 'Any server can read any session, so users are never logged out by a switch of server.', 4, 6, -6)
  } else if (multi && spread) {
    add('Sessions', 'A session lives in one server\'s memory. When the balancer sends the user elsewhere, they are logged out.', -5, -8, 0)
  } else {
    add('Sessions', 'In-memory sessions are fine while every request reaches the same server.', 0, 0, 0)
  }

  if (c.database === 'replicas') {
    add('Database', 'Reads are spread across copies, and a replica can be promoted if the primary fails.', 14, 10, -14)
  } else {
    add('Database', 'One database handles every read and write, and is a single point of failure.', 0, 0, 0)
  }

  if (c.cache === 'cache') {
    add('Cache', 'Hot reads come from memory instead of the database, which is faster and takes load off it.', 16, 4, -8)
  } else {
    add('Cache', 'Every read, including the same popular ones, goes to the database.', 0, 0, 0)
  }

  if (c.queue === 'queue') {
    add('Queue', 'Slow work such as notifications happens in the background, so requests finish quickly and bursts are absorbed.', 8, 4, -5)
  } else {
    add('Queue', 'Users wait while the server sends notifications and emails.', 0, 0, 0)
  }

  if (c.cdn === 'cdn') {
    add('CDN', 'Static files come from a location near the user, so pages load faster and servers do less.', 8, 0, -6)
  } else {
    add('CDN', 'Your own servers also deliver every image and script.', 0, 0, 0)
  }

  return {
    scores: { performance: Math.round(CLAMP(perf)), availability: Math.round(CLAMP(avail)), cost: Math.round(CLAMP(cost)) },
    lines,
  }
}

export default {
  id: 'scale-chat-app',
  title: 'Build: scale a chat app',
  module: 'foundation',
  minutes: 8,
  brief:
    'A chat app is about to be launched at a big event. Expect tens of thousands of users at once, mostly reading messages, with a steady stream of notifications. Design the architecture so it is fast, stays up when something fails, and does not cost more than it needs to.',
  note: 'Scores come from simplified rules written for learning, not from real benchmarks. They follow the trade-offs from the architecture lessons.',
  baseNote: 'Every score starts from a base (speed 30, availability 40, cost savings 90), and each choice adds or removes points.',
  metrics: [
    { id: 'performance', label: 'Speed', goal: 75, short: 'Speed' },
    { id: 'availability', label: 'Availability', goal: 80, short: 'Uptime' },
    { id: 'cost', label: 'Cost savings', goal: 50, short: 'Cost' },
  ],
  defaults: { servers: '1', balancer: 'none', sessions: 'memory', database: 'single', cache: 'none', queue: 'none', cdn: 'none' },
  slots: [
    { id: 'servers', label: 'Web servers', options: OPTIONS.servers },
    { id: 'balancer', label: 'Load balancer', options: OPTIONS.balancer },
    { id: 'sessions', label: 'User sessions', options: OPTIONS.sessions },
    { id: 'database', label: 'Database', options: OPTIONS.database },
    { id: 'cache', label: 'Cache', options: OPTIONS.cache },
    { id: 'queue', label: 'Queue for slow work', options: OPTIONS.queue },
    { id: 'cdn', label: 'Static files', options: OPTIONS.cdn },
  ],
  evaluate,
  slotText(id, c) {
    return find(OPTIONS[id], c[id]).label
  },
  hints: {
    performance: 'Speed is below the goal. Which parts take work off the database and the web servers, or spread it?',
    availability: 'Availability is below the goal. Look for single points of failure, and for anything that logs users out when a server changes.',
    cost: 'The cost score is below the goal. Which components give you the least benefit for what they cost?',
  },
  reflections: [
    {
      when: (c) => c.sessions === 'shared' && c.servers !== '1',
      prompt: 'Why was shared session storage needed once you had more than one web server?',
      options: [
        { id: 'a', text: 'Each server has its own memory, so a session created on one is unknown to the others.' },
        { id: 'b', text: 'Shared storage makes each server faster.' },
        { id: 'c', text: 'Servers cannot start without it.' },
        { id: 'd', text: 'It stops users from using more than one browser.' },
      ],
      answer: 'a',
      explain: {
        correct: 'With several servers behind a balancer, a user\'s next request may land on a different machine. Unless sessions live in a shared place, that machine has never heard of them.',
        wrong: {
          b: 'The benefit is correctness when requests move between servers, not raw speed.',
          c: 'Servers start fine without it. The problem appears when users are moved between servers.',
          d: 'Sessions are about remembering a logged-in user across requests, not about limiting browsers.',
        },
      },
    },
    {
      when: (c) => c.cache === 'cache',
      prompt: 'Why does adding a cache raise the speed score?',
      options: [
        { id: 'a', text: 'Repeated reads are served from fast memory instead of hitting the database each time.' },
        { id: 'b', text: 'It makes the database store less data.' },
        { id: 'c', text: 'It adds more web servers automatically.' },
        { id: 'd', text: 'It changes how messages are written.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Popular messages and profiles are requested again and again. After the first read, the cache answers instantly and the database does far less work.',
        wrong: {
          b: 'The database stores the same data. The cache just keeps hot copies in memory.',
          c: 'A cache adds no servers. It reduces the work each request needs.',
          d: 'A cache speeds up reading. Writing messages works as before.',
        },
      },
    },
    {
      when: () => true,
      prompt: 'Why can a single load balancer still limit your availability?',
      options: [
        { id: 'a', text: 'It is a single point of failure: if it goes down, nobody can reach any of the servers behind it.' },
        { id: 'b', text: 'Load balancers always make every request slower.' },
        { id: 'c', text: 'A balancer can only send traffic to one server.' },
        { id: 'd', text: 'It deletes sessions after one minute.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Redundancy behind the balancer does not help if the balancer is the one thing that fails. A redundant pair removes that weak spot.',
        wrong: {
          b: 'A well-configured balancer adds very little delay. The concern is failure, not speed.',
          c: 'Its whole job is to spread traffic across several servers.',
          d: 'Balancers do not manage sessions by themselves.',
        },
      },
    },
  ],
  points: { pass: 40, reflection: 20 },
  goDeeper: [
    { label: 'System design primer: scaling, load balancers and caches', local: '01_Foundation/repos/system-design-primer/README.md' },
  ],
}
