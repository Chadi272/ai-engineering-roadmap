import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const COMPOSE = { label: 'Docker documentation: Compose', url: 'https://docs.docker.com/compose/' }
const DOCKER = { label: 'Docker documentation: get started', url: 'https://docs.docker.com/get-started/' }

export default lesson({
  id: 'ct-compose',
  title: 'Docker Compose for multi-service apps',
  module: 'cloud',
  topic: 'containers',
  minutes: 7,
  pieces: [
    piece(
      'Several containers, one file',
      [
        P('A real AI application is rarely one container: an API, a vector database, a cache, perhaps a worker and a local model server. **Compose** describes them all in one file and starts them together with one command, which is why it is the standard way to run a development environment.'),
        CODE('services:\n  api:\n    build: .\n    ports: ["8000:8000"]\n    environment:\n      - QDRANT_URL=http://vectors:6333\n    depends_on:\n      vectors: { condition: service_healthy }\n\n  vectors:\n    image: qdrant/qdrant:v1.12.4\n    volumes: ["qdrant-data:/qdrant/storage"]\n    healthcheck:\n      test: ["CMD", "curl", "-f", "http://localhost:6333/readyz"]\n\nvolumes:\n  qdrant-data:'),
        TABLE(
          ['Key', 'What it does'],
          ['services', 'Each container to run'],
          ['build or image', 'Build locally, or pull a published image'],
          ['ports', 'Publish a container port to the host'],
          ['environment', 'Configuration for that service'],
          ['depends_on', 'Start ordering, optionally waiting for health'],
          ['volumes', 'Storage that outlives the containers'],
          ['healthcheck', 'How the platform knows a service is ready'],
        ),
      ],
      mc(
        'q1',
        'What is Compose primarily for?',
        ['Defining and running several containers together as one application, which makes it ideal for a development environment', 'One file, one command, several services.'],
        [
          ['Scaling containers across many machines in production', 'That is an orchestrator\'s job.'],
          ['Building a single image', 'A Dockerfile does that.'],
          ['Replacing a vector database', 'It runs one; it is not one.'],
        ],
      ),
      { goDeeper: [COMPOSE] },
    ),
    piece(
      'Service names are hostnames',
      [
        P('The detail that makes Compose click: containers on the same Compose network reach each other by **service name**. The API above talks to `http://vectors:6333`, not to localhost. This is the most common first mistake, because `localhost` inside a container means **that container**, not the host or its siblings.'),
        TABLE(
          ['From', 'To reach the vector service', 'Why'],
          ['Inside the api container', 'http://vectors:6333', 'The service name resolves on the Compose network'],
          ['From your laptop', 'http://localhost:6333', 'Only if the port is published'],
          ['Inside the api container', 'http://localhost:6333 — wrong', 'localhost is the api container itself'],
        ),
      ],
      fixbug(
        'q2',
        'The API cannot reach the vector database, with "connection refused". Find the faulty line, then pick the fix.',
        [
          [0, 'services:'],
          [1, 'api:'],
          [2, 'environment:'],
          [3, '- QDRANT_URL=http://localhost:6333'],
        ],
        4,
        '- QDRANT_URL=http://vectors:6333',
        [
          ['- QDRANT_URL=http://127.0.0.1:6333', 'The same mistake written differently: that is still the api container itself.'],
          ['- QDRANT_URL=http://host.docker.internal:6333', 'That reaches the host, which is a detour and may not be available everywhere.'],
          ['- QDRANT_URL=http://api:6333', 'That points at the api service, not the vector database.'],
        ],
        {
          lineWhy: { 1: 'The services key is correct.', 2: 'The service name is fine.', 3: 'The environment block is fine.' },
          correct: 'Inside a container, localhost is that container. Services reach each other by service name on the Compose network, so the API must use the vector service\'s name.',
        },
      ),
    ),
    piece(
      'Volumes, and what survives',
      [
        P('A container\'s own filesystem is discarded when it is replaced. A **volume** persists. In development that is what keeps your vector index and database between restarts, and it is also what you must deliberately **delete** when you want a clean state.'),
        TABLE(
          ['Mount kind', 'Use', 'Note'],
          ['A named volume', 'Database and index data', 'Managed by the runtime; persists'],
          ['A bind mount of your source', 'Live code reloading in development', 'Your files, mounted in'],
          ['A bind mount of a model cache', 'Avoid re-downloading models', 'Shared between runs'],
          ['tmpfs', 'Scratch space in memory', 'Fast, and not persisted'],
        ),
        CODE('# a model cache shared between runs, so a 6 GB download happens once\nvolumes:\n  - ./.cache/models:/root/.cache/huggingface'),
        NOTE('A mounted model cache is the single biggest quality-of-life improvement for local AI development: without it every container start re-downloads gigabytes.'),
      ],
      predict(
        'q3',
        'A model download is 6.4 GB at 40 MB a second, and you restart the stack 12 times a day. What does this print for the daily download time in minutes without a cache, and with one?',
        'size_mb, rate, restarts = 6400, 40, 12\nwithout = restarts * size_mb / rate / 60\nwith_cache = 1 * size_mb / rate / 60\nprint(round(without, 1), round(with_cache, 1))',
        ['32.0 2.7', 'Thirty-two minutes a day of waiting against under three, from one mounted volume.'],
        [
          ['2.7 32.0', 'The values are reversed.'],
          ['32.0 32.0', 'With a cache the download happens once.'],
          ['160.0 13.3', 'Those are seconds converted incorrectly.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Start order is not readiness',
      [
        P('A classic failure: the API starts before the vector database is **ready to accept connections**, fails, and restarts. Declaring a dependency controls **start order**, not readiness. The fix is a **health check** on the dependency and a condition on it, and ideally **retry logic in your application** too, since dependencies restart in production.'),
        FLOW(['Dependency container starts'], ['It is not yet ready'], ['Health check reports ready'], ['The dependent service starts'], ['The application also retries, for safety']),
      ],
      mc(
        'q4',
        'Your API still fails at startup even with a declared dependency. What is missing?',
        ['A health check on the dependency with a condition on it, plus retry logic in the application, because start order is not readiness', 'Started is not the same as ready.'],
        [
          ['A longer start-up timeout only', 'It may help by accident and does not address readiness.'],
          ['More memory for the API', 'Resources are not the problem.'],
          ['Publishing more ports', 'Ports are not the issue.'],
        ],
      ),
    ),
    piece(
      'Configuration, and keeping secrets out',
      [
        P('Compose makes it easy to put configuration in the file, which makes it easy to commit a secret. Use an **environment file that is not committed**, and reference variables rather than inlining values. The same rule as every other lesson: the file in version control contains references, never values.'),
        CODE('# compose file: references only\nservices:\n  api:\n    environment:\n      - AZURE_OPENAI_ENDPOINT=${AZURE_OPENAI_ENDPOINT}\n      - AZURE_OPENAI_API_KEY=${AZURE_OPENAI_API_KEY}\n\n# .env, listed in .gitignore and .dockerignore\nAZURE_OPENAI_ENDPOINT=https://...\nAZURE_OPENAI_API_KEY=...'),
        TABLE(
          ['Practice', 'Why'],
          ['Reference variables in the Compose file', 'The committed file holds no secrets'],
          ['Keep .env out of version control and out of images', 'Both would otherwise carry it'],
          ['Provide a committed .env.example', 'New developers know what is needed'],
          ['Prefer local identity where possible', 'No key to leak, even locally'],
        ),
      ],
      mc(
        'q5',
        'Why reference environment variables in the Compose file rather than writing the values in it?',
        ['The committed file then contains no secrets, with the values supplied by an uncommitted environment file', 'Keep values out of version control.'],
        [
          ['Variables start faster', 'Speed is irrelevant.'],
          ['Inline values are not supported', 'They are, which is the temptation.'],
          ['It encrypts the values', 'It does not: it keeps them out of the repository.'],
        ],
      ),
    ),
    piece(
      'Compose is for development',
      [
        P('Finally, the boundary. Compose runs containers on **one machine**. It has no scheduling across hosts, no rolling updates, no autoscaling and no self-healing beyond restarts. That makes it excellent for development and small single-host deployments, and the wrong tool for a production service that must scale or survive a machine failure.'),
        TABLE(
          ['Need', 'Tool'],
          ['A development environment with several services', 'Compose'],
          ['A small internal tool on one machine', 'Compose, with care'],
          ['Scaling across machines, rolling updates, self-healing', 'A container platform or orchestrator'],
          ['A managed single-container service', 'A container app or app service'],
          ['Batch or GPU jobs', 'A job service on your platform'],
        ),
        NOTE('The production path is the next lesson. Keeping the same **image** across both is what makes development and production comparable, even though the way they are run differs.'),
      ],
      mc(
        'q6',
        'What should stay the same between a Compose development environment and production, even though the orchestration differs?',
        ['The image, so what runs in production is the artefact you developed and tested against', 'The image is the shared unit.'],
        [
          ['The Compose file, used in production too', 'Compose does not provide what production needs.'],
          ['The secrets, shared across both', 'Secrets must differ per environment.'],
          ['The volume data, copied to production', 'Data belongs to each environment.'],
        ],
      ),
      { goDeeper: [DOCKER] },
    ),
  ],
  summary: [
    'Compose defines several containers in one file and runs them together, which makes it the standard development environment for a multi-service AI application.',
    'Services reach each other by service name on the Compose network: inside a container, localhost means that container.',
    'Volumes persist data and are essential for a model cache, and a declared dependency controls start order rather than readiness, so add health checks and application retries.',
    'Reference environment variables rather than inlining secrets, and remember Compose is single-host: keep the image identical between development and production, and orchestrate production differently.',
  ],
  goDeeper: [COMPOSE, DOCKER],
})
