import { FLOW, NOTE, P, arrange, lesson, mc, piece, predict, snippet } from '../kit.js'

const PRIMER = { label: 'System design primer: load balancer, reverse proxy, CDN', local: '01_Foundation/repos/system-design-primer/README.md' }

export default lesson({
  id: 'sa-load-balancing-cdn',
  title: 'Load balancers, reverse proxies and CDNs',
  module: 'foundation',
  topic: 'system-architecture',
  minutes: 6,
  pieces: [
    piece(
      'Spreading the load',
      [
        P('A **load balancer** sits in front of several identical servers and spreads incoming requests across them. It lets you add capacity by adding servers, and keeps the service up if one server fails.'),
        FLOW(['Users'], ['Load balancer', 'picks a server'], ['Server 1 · Server 2 · Server 3']),
      ],
      mc(
        'q1',
        'What are the two main benefits of putting a load balancer in front of several servers?',
        ['It spreads traffic so you can add capacity, and it keeps the service running if one server fails.', 'Traffic is shared across servers, and unhealthy servers can be taken out of rotation.'],
        [
          ['It makes each individual request faster.', 'It spreads the load, but a single request is not sped up by a balancer.'],
          ['It stores the database for the servers.', 'A balancer only forwards requests. Data lives elsewhere.'],
          ['It removes the need for any servers.', 'The balancer needs servers behind it to do the real work.'],
        ],
      ),
      { goDeeper: [PRIMER] },
    ),
    piece(
      'Round robin',
      [
        P('The simplest strategy is **round robin**: give each server a turn, in order, and start again at the beginning. Other strategies pick the server with the fewest active connections, or the fastest response.'),
      ],
      predict(
        'q2',
        'What does this print?',
        'import itertools\n\nservers = ["a", "b", "c"]\npick = itertools.cycle(servers)\nprint([next(pick) for _ in range(5)])',
        ["['a', 'b', 'c', 'a', 'b']", '`cycle` repeats the list forever. Five picks go a, b, c, then back to the start with a and b.'],
        [
          ["['a', 'b', 'c', 'c', 'c']", 'After the last server, round robin goes back to the first, not stays on the last.'],
          ["['a', 'a', 'a', 'a', 'a']", 'Each pick moves to the next server in the list.'],
          ["['a', 'b', 'c']", 'Five values are picked, so the cycle repeats after c.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Health checks',
      [
        P('A balancer that keeps sending requests to a dead server makes the problem worse. A **health check** regularly asks each server "are you alive?". Servers that fail it are removed from rotation until they recover.'),
        NOTE('For AI services, a good health check also confirms that the model has actually loaded, not just that the process is running.'),
      ],
      mc(
        'q3',
        'One of four servers crashes. With no health checks, what happens to the traffic?',
        ['About a quarter of requests keep going to the dead server and fail.', 'The balancer does not know the server is down, so it keeps giving it its share of requests.'],
        [
          ['All traffic moves to the three healthy servers automatically.', 'That only happens if the balancer knows the server is down. Health checks are how it finds out.'],
          ['The load balancer shuts down.', 'It keeps running, and keeps sending traffic where it was told.'],
          ['Nothing: the other servers cover for it.', 'Servers do not take on each other\'s requests by themselves. The balancer decides who gets each one.'],
        ],
      ),
    ),
    piece(
      'Reverse proxies',
      [
        P('A **reverse proxy** accepts requests on behalf of your servers and forwards them. It can end TLS (HTTPS) in one place, cache replies, compress responses and hide the internal servers from the outside. Many load balancers also act as reverse proxies.'),
      ],
      mc(
        'q4',
        'Which of these is a typical job of a reverse proxy?',
        ['Handling HTTPS in one place and forwarding plain requests to internal servers.', 'Terminating TLS at the proxy means individual servers do not each need to manage certificates, and they stay hidden from the public.'],
        [
          ['Storing the main database.', 'A reverse proxy forwards requests. It does not hold your primary data.'],
          ['Training machine learning models.', 'That is not a proxy\'s job.'],
          ['Running the application\'s business logic.', 'The logic runs on the application servers behind it.'],
        ],
      ),
    ),
    piece(
      'CDNs: close to the user',
      [
        P('A **content delivery network (CDN)** keeps copies of static files, such as images, scripts and videos, on servers all over the world. A user is served from the nearest one, which cuts latency and takes load off your servers.'),
        P('You tell caches how long a file may be reused with the `Cache-Control` HTTP header.'),
      ],
      snippet(
        'q5',
        'Which HTTP response header tells browsers and CDNs how long they may keep a copy of a file? Write the header name.',
        {
          placeholder: 'Header-Name',
          accept: ['Cache-Control', 'cache-control'],
          hint: 'It describes how the response may be cached, with a hyphen in the middle.',
          near: [[/^expires$/i, '`Expires` is an older header that sets a date. `Cache-Control` is the modern, more flexible one and takes priority.']],
          correct: 'Yes. For example, `Cache-Control: max-age=3600` lets the file be reused for an hour. Header names are not case-sensitive.',
          wrong: 'Not quite. The header is made of two words joined by a hyphen: one about caching and one about controlling it.',
        },
      ),
    ),
    piece(
      'The journey of a request',
      [
        P('Putting the pieces together, a typical request to a busy site passes through several layers, each shaving work off the next.'),
      ],
      arrange(
        'q6',
        'Tap the steps in the order a request for a web page usually travels.',
        [
          [0, 'The browser asks DNS for the site\'s address'],
          [0, 'The CDN serves static files if it has them'],
          [0, 'The load balancer picks a healthy application server'],
          [0, 'The application server reads the database'],
        ],
        {
          solution: 'DNS  →  CDN  →  load balancer  →  app server  →  database',
          correct: 'Right. The address is looked up, the CDN answers what it can, the balancer forwards the rest to a healthy server, and that server reads the database if needed.',
          wrong: 'Not yet. The address comes first, the CDN is closest to the user, and the database is the last stop behind the application server.',
        },
      ),
    ),
  ],
  summary: [
    'A load balancer spreads requests across servers and keeps the service up when one fails.',
    'Round robin gives each server a turn. Health checks remove dead servers from rotation.',
    'A reverse proxy handles HTTPS, caching and compression in front of your servers.',
    'A CDN serves static files from a location near the user, controlled by `Cache-Control`.',
  ],
  goDeeper: [PRIMER, { label: 'MDN: HTTP caching', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching' }],
})
