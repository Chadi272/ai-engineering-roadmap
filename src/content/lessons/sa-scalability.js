import { NOTE, P, TABLE, arrange, lesson, mc, piece, snippet } from '../kit.js'

const PRIMER = { label: 'System design primer: performance vs scalability, latency vs throughput', local: '01_Foundation/repos/system-design-primer/README.md' }

export default lesson({
  id: 'sa-scalability',
  title: 'Performance, scalability, latency and throughput',
  module: 'foundation',
  topic: 'system-architecture',
  minutes: 6,
  pieces: [
    piece(
      'Slow, or not scalable?',
      [
        P('These two problems sound alike but need different fixes. A **performance** problem means the system is slow even for a single user. A **scalability** problem means it is fine for one user but gets slower as load grows.'),
        P('Telling them apart tells you where to look: a slow query for one user needs tuning, while a system that melts under crowds needs a design that can spread the work.'),
      ],
      mc(
        'q1',
        'A page loads in 200 ms when one person uses it, but takes 8 seconds when 5,000 people use it at the same time. What kind of problem is this?',
        ['A scalability problem: it is fine alone but degrades as load grows.', 'One user is fast, so the code itself is not slow. The system struggles as more load arrives.'],
        [
          ['A performance problem: the code is slow for everybody.', 'It is fast for a single user, so the code is not slow on its own.'],
          ['A latency problem only, and nothing to fix.', 'Latency has risen because of load. That is exactly what a scalable design is meant to prevent.'],
          ['A security problem.', 'Nothing here suggests an attack. The pattern is slowdown under load.'],
        ],
      ),
      { goDeeper: [PRIMER] },
    ),
    piece(
      'Latency and throughput',
      [
        TABLE(
          ['Term', 'Meaning', 'Unit'],
          ['**Latency**', 'How long one request takes, start to finish', 'milliseconds'],
          ['**Throughput**', 'How many requests are handled in a period', 'requests per second'],
        ),
        P('They are not the same. A highway with more lanes lets more cars through per hour (throughput), but each car still takes the same time to drive the road (latency).'),
      ],
      mc(
        'q2',
        'You add three more servers behind a load balancer. Each request still takes 120 ms. What improved?',
        ['Throughput: the system can serve more requests per second.', 'Each request is as slow as before, so latency is unchanged. But more servers means more requests handled at the same time.'],
        [
          ['Latency: every request is now faster.', 'The time for one request did not change. Extra servers add capacity, not speed per request.'],
          ['Both latency and throughput.', 'Only throughput improved. A single request still takes the same time.'],
          ['Neither, since the work is the same.', 'The total work done per second rose, which is throughput.'],
        ],
      ),
    ),
    piece(
      'A worked calculation',
      [
        P('Throughput follows from latency when a worker handles one request at a time: requests per second = 1,000 ms ÷ time per request in ms.'),
      ],
      snippet(
        'q3',
        'One worker handles one request at a time, and each request takes 50 ms. How many requests per second can this worker serve? Write just the number.',
        {
          placeholder: 'number',
          accept: ['20'],
          hint: 'There are 1,000 ms in a second. How many 50 ms slots fit?',
          near: [[/^50$/, '50 is the time per request in milliseconds. To get requests per second, divide 1,000 ms by 50 ms.']],
          correct: '1,000 ÷ 50 = 20 requests per second. To serve 200 per second you would need about 10 such workers.',
          wrong: 'Not quite. Divide the 1,000 milliseconds in a second by the 50 milliseconds each request takes.',
        },
      ),
    ),
    piece(
      'Scaling up or scaling out',
      [
        P('There are two ways to add capacity. **Vertical scaling** (scale up) means a bigger machine. It is simple, but there is a ceiling and one machine is a single point of failure. **Horizontal scaling** (scale out) means more machines sharing the work. It scales further and survives a machine failing, but the software must be designed for it.'),
      ],
      mc(
        'q4',
        'An app keeps its user sessions in memory on one server. You add a second server behind a load balancer, and users are randomly logged out. What is the cause?',
        ['Each server has its own memory, so a session created on one server is unknown to the other.', 'Horizontal scaling needs shared state to live outside the web servers, for example in a database or cache.'],
        [
          ['The load balancer is broken.', 'It is doing its job by spreading requests. The state held inside each server is the problem.'],
          ['The second server is slower.', 'Speed does not log anyone out. Missing shared session data does.'],
          ['Browsers cannot use two servers.', 'The browser is not involved. The servers do not share their sessions.'],
        ],
      ),
    ),
    piece(
      'Averages hide the slow tail',
      [
        P('An average latency can look fine while some users have a terrible time. Engineers watch percentiles instead: **p50** is the typical request, **p99** is the time that 99% of requests beat. The slowest 1% can be ten times slower.'),
        NOTE('This matters for AI apps too. Language models have long tails: most replies come fast and a few take far longer.'),
      ],
      mc(
        'q5',
        'Your average response time is 300 ms, but p99 is 6 seconds. What does that tell you?',
        ['Most requests are fast, but about 1 in 100 users waits around 6 seconds or more.', 'p99 describes the slow tail, which the average hides.'],
        [
          ['Every user waits about 6 seconds.', 'The average is 300 ms, so most requests are fast. Only the slowest 1% are near 6 seconds.'],
          ['The average is wrong.', 'Both numbers can be right. They measure different things.'],
          ['Nothing: only averages matter.', 'Users in the tail feel the slowness, and many requests per page means more people hit it.'],
        ],
      ),
    ),
    piece(
      'A sensible order of work',
      [
        P('Scaling is easy to over-engineer. A good rule is to **measure first**, and to try the cheapest fix before the most complex one.'),
      ],
      arrange(
        'q6',
        'Tap the steps in a sensible order for dealing with a slow app.',
        [
          [0, 'Measure to find the real bottleneck'],
          [0, 'Fix the cheapest cause (a slow query, a missing cache)'],
          [0, 'Scale up the machine if that is enough'],
          [0, 'Scale out and redesign only if still needed'],
        ],
        {
          solution: 'measure  →  cheapest fix  →  scale up  →  scale out',
          correct: 'Right. Measure first so you fix the real problem, take the cheap wins, and keep the complex redesign for when it is genuinely needed.',
          wrong: 'Not yet. Start by measuring. Cheap fixes come before big machines, and a full redesign comes last.',
        },
      ),
    ),
  ],
  summary: [
    'A performance problem is slow for one user; a scalability problem gets worse as load grows.',
    'Latency is how long one request takes. Throughput is how many are handled per second.',
    'Scale up with a bigger machine, or scale out with more machines, which needs shared state outside the servers.',
    'Watch percentiles such as p99, not just the average, and measure before you redesign.',
  ],
  goDeeper: [PRIMER],
})
