import { CODE, FLOW, NOTE, P, TABLE, arrange, fixbug, lesson, mc, piece } from '../kit.js'

const DOCKER = { label: 'Docker documentation: Dockerfile reference', url: 'https://docs.docker.com/reference/dockerfile/' }
const BEST = { label: 'Docker documentation: building best practices', url: 'https://docs.docker.com/build/building/best-practices/' }

export default lesson({
  id: 'ct-dockerfile',
  title: 'Writing a Dockerfile',
  module: 'cloud',
  topic: 'containers',
  minutes: 7,
  pieces: [
    piece(
      'A recipe, read top to bottom',
      [
        P('A **Dockerfile** is a list of instructions that build an image. It starts from a **base image**, adds what your application needs, and declares how to run it. Here is a complete, reasonable one for a Python service.'),
        CODE('FROM python:3.12-slim\n\nWORKDIR /app\n\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\n\nCOPY . .\n\nENV PORT=8000\nEXPOSE 8000\n\nUSER 1000\nCMD ["uvicorn", "app:api", "--host", "0.0.0.0", "--port", "8000"]'),
        TABLE(
          ['Instruction', 'What it does'],
          ['FROM', 'The base image to start from'],
          ['WORKDIR', 'The directory later commands run in'],
          ['COPY', 'Copy files from your project into the image'],
          ['RUN', 'Execute a command at build time'],
          ['ENV', 'Set an environment variable'],
          ['EXPOSE', 'Document the port the service listens on'],
          ['USER', 'Run as a non-root user'],
          ['CMD', 'The default command when a container starts'],
        ),
      ],
      arrange(
        'q1',
        'Put these Dockerfile instructions in a sensible order.',
        [
          [0, 'FROM a base image'],
          [0, 'WORKDIR to set the working directory'],
          [0, 'COPY the dependency file'],
          [0, 'RUN the dependency install'],
          [0, 'COPY the rest of the application'],
          [0, 'USER a non-root user, then CMD the start command'],
        ],
        {
          solution: 'FROM, WORKDIR, COPY dependencies, RUN install, COPY the application, USER and CMD',
          correct: 'Yes. Copying the dependency file and installing **before** copying the application is the ordering that makes the layer cache work, which the next lesson explains.',
          wrong: 'The base image comes first, and the dependency file must be copied and installed before the application code so the cached install is reused.',
        },
      ),
      { goDeeper: [DOCKER] },
    ),
    piece(
      'Choose the base image deliberately',
      [
        P('The base image decides the image size, the libraries available and much of your vulnerability surface. For Python services the common choices trade size against convenience.'),
        TABLE(
          ['Base', 'Size', 'Notes'],
          ['python:3.12', 'Largest', 'Includes build tools; convenient, with more to patch'],
          ['python:3.12-slim', 'Moderate', 'A good default for most services'],
          ['Alpine-based', 'Smallest', 'Different C library; some wheels need compiling'],
          ['A distroless or minimal runtime', 'Very small', 'No shell: harder to debug, smaller surface'],
          ['A vendor CUDA base', 'Very large', 'Necessary for GPU work: pins the driver stack'],
        ),
        NOTE('Alpine is tempting for size and frequently costs more than it saves in Python: common numerical packages have no prebuilt wheels for its C library, so builds become slow compilations.'),
      ],
      mc(
        'q2',
        'Why can an Alpine base be a poor choice for a Python AI service?',
        ['Its different C library means some numerical packages have no prebuilt wheels, so they must be compiled, making builds slow and fragile', 'The size saving is paid for in build pain.'],
        [
          ['Alpine cannot run Python', 'It can.'],
          ['Alpine images are larger', 'They are smaller, which is the attraction.'],
          ['Alpine forbids pip', 'It does not.'],
        ],
      ),
    ),
    piece(
      'The ordering rule that saves the most time',
      [
        P('Each instruction creates a **layer**, and layers are cached. If a layer\'s inputs have not changed, the cached layer is reused. So the rule is: **put what changes rarely before what changes often**. Dependencies change rarely, your code changes constantly.'),
        FLOW(['Base image', 'rarely changes'], ['Dependency file + install', 'changes when dependencies do'], ['Application code', 'changes every commit'], ['Cache reused up to the first change']),
      ],
      fixbug(
        'q3',
        'This Dockerfile reinstalls every dependency on every code change. Find the faulty line, then pick the fix.',
        [
          [0, 'FROM python:3.12-slim'],
          [0, 'WORKDIR /app'],
          [0, 'COPY . .'],
          [0, 'RUN pip install --no-cache-dir -r requirements.txt'],
        ],
        3,
        'COPY requirements.txt .   (then RUN pip install, then COPY . . afterwards)',
        [
          ['RUN pip install --no-cache-dir --upgrade -r requirements.txt', 'Upgrading does not fix the cache invalidation.'],
          ['FROM python:3.12', 'A larger base does not change the cache behaviour.'],
          ['WORKDIR /srv', 'The directory is irrelevant to caching.'],
        ],
        {
          lineWhy: { 1: 'The base image is fine.', 2: 'The working directory is fine.', 4: 'The install command is fine: the problem is what was copied before it.' },
          correct: 'Copying the whole project before installing means any code change invalidates the layer, so the install runs again. Copy only the dependency file, install, and copy the code afterwards: then a code change reuses the cached install.',
        },
      ),
      { goDeeper: [BEST] },
    ),
    piece(
      'Do not run as root',
      [
        P('By default a container runs as **root** inside itself, which is an unnecessary risk: a compromise inside the container starts with root privileges, and some platforms refuse such images outright. Create or select a non-root user and switch to it before the final command.'),
        CODE('# create a user, own the application directory, then switch\nRUN useradd --create-home --uid 1000 appuser\nCOPY --chown=appuser:appuser . .\nUSER appuser'),
        TABLE(
          ['Practice', 'Why'],
          ['Run as non-root', 'Reduces the damage of a compromise'],
          ['Do not install build tools in the final image', 'Fewer tools for an attacker, smaller image'],
          ['Pin the base image version', 'Reproducible builds; "latest" moves'],
          ['Keep secrets out of the image', 'An image layer is readable by anyone who pulls it'],
          ['Add a .dockerignore file', 'Stops .git, .env and local files being copied in'],
        ),
        NOTE('The **.dockerignore** file is the most commonly missing one, and the most dangerous: without it `COPY . .` can pull your `.env`, your `.git` history and local credentials into the image.'),
      ],
      mc(
        'q4',
        'Why is a .dockerignore file a security control, not just a size optimisation?',
        ['Without it, COPY can include files such as .env and .git, putting credentials and history into an image anyone who pulls it can read', 'Image layers are readable.'],
        [
          ['It encrypts the copied files', 'It excludes them.'],
          ['It prevents the container running as root', 'That is the USER instruction.'],
          ['It pins the base image', 'That is the FROM tag.'],
        ],
      ),
    ),
    piece(
      'Multi-stage builds',
      [
        P('When a build needs tools the runtime does not (compilers, build dependencies, even a model download step), use a **multi-stage build**: do the work in one stage, then copy only the result into a clean final stage. The tools never reach the shipped image.'),
        CODE('FROM python:3.12 AS build\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install --no-cache-dir --target=/deps -r requirements.txt\n\nFROM python:3.12-slim\nWORKDIR /app\nCOPY --from=build /deps /usr/local/lib/python3.12/site-packages\nCOPY . .\nUSER 1000\nCMD ["python", "-m", "app"]'),
        TABLE(
          ['Benefit', 'Why'],
          ['A smaller final image', 'Build tools are left behind'],
          ['A smaller attack surface', 'No compilers or package managers in production'],
          ['Build secrets do not persist', 'They stay in the discarded stage'],
          ['Faster deployment', 'Less to pull on each node'],
        ),
      ],
      mc(
        'q5',
        'What is the main benefit of a multi-stage build?',
        ['Build-time tools and intermediate files stay in the discarded stage, so the final image is smaller and has a smaller attack surface', 'Only the result is copied forward.'],
        [
          ['The build runs faster', 'It may not: the gain is in the final image.'],
          ['Dependencies are pinned automatically', 'Pinning is a separate practice.'],
          ['It removes the need for a .dockerignore', 'That is still needed.'],
        ],
      ),
    ),
    piece(
      'What makes a Dockerfile good',
      [
        P('A final checklist. Each line prevents a specific, common problem, and all of them together take ten minutes to apply.'),
        TABLE(
          ['Check', 'Prevents'],
          ['A pinned base image version', 'An image that changes under you'],
          ['Dependencies copied and installed before the code', 'Slow rebuilds on every commit'],
          ['A .dockerignore file', 'Secrets and history in the image'],
          ['Non-root USER', 'Unnecessary privilege'],
          ['No secrets in ENV or layers', 'A credential readable in the image'],
          ['A health check or readiness route', 'Traffic sent to a container that is not ready'],
          ['Multi-stage, if the build needs tools', 'A bloated production image'],
          ['An explicit CMD, in list form', 'Surprising shell behaviour and signal handling'],
        ),
        NOTE('Use the list form for CMD (`["python", "-m", "app"]`). The string form runs through a shell, which changes how signals reach your process, so a container may ignore a request to stop.'),
      ],
      mc(
        'q6',
        'Why prefer the list form of CMD over the string form?',
        ['The string form runs through a shell, which changes how stop signals reach the process, so the container may not shut down cleanly', 'Signal handling is the practical difference.'],
        [
          ['The list form is faster to parse', 'Parsing time is irrelevant.'],
          ['The string form cannot take arguments', 'It can: the issue is the shell.'],
          ['The list form allows secrets', 'Neither should carry secrets.'],
        ],
      ),
    ),
  ],
  summary: [
    'A Dockerfile builds an image: FROM a base, WORKDIR, COPY, RUN, ENV, EXPOSE, USER and CMD.',
    'Choose the base deliberately (slim is a good Python default, Alpine often costs more than it saves, a vendor CUDA base for GPUs) and pin its version.',
    'Copy and install dependencies before copying code so the layer cache is reused, and use multi-stage builds to keep build tools out of the final image.',
    'Add a .dockerignore, run as a non-root user, keep secrets out of layers and environment defaults, and use the list form of CMD so signals reach your process.',
  ],
  goDeeper: [DOCKER, BEST],
})
