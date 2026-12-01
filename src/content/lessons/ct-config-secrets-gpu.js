import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const DOCKER = { label: 'Docker documentation: get started', url: 'https://docs.docker.com/get-started/' }
const SECURITY = { label: 'Azure AI security best practices', url: 'https://learn.microsoft.com/en-us/azure/security/fundamentals/ai-security-best-practices' }
const PYTORCH = { label: 'PyTorch documentation', url: 'https://docs.pytorch.org/' }

export default lesson({
  id: 'ct-config-secrets-gpu',
  title: 'Configuration, secrets and GPUs',
  module: 'cloud',
  topic: 'containers',
  minutes: 7,
  pieces: [
    piece(
      'One image, many environments',
      [
        P('The rule that makes containers work: **the image is identical across environments, and configuration is injected at run time**. If an image is built per environment, you are testing something other than what you ship, and the whole benefit evaporates.'),
        FLOW(['One built image', 'tagged by commit'], ['Dev config injected'], ['Test config injected'], ['Prod config injected'], ['The same artefact everywhere']),
        TABLE(
          ['In the image', 'Injected at run time'],
          ['Code and dependencies', 'Endpoints and connection strings'],
          ['The default command', 'Deployment names and model versions'],
          ['Safe defaults', 'Feature flags and log level'],
          ['Nothing environment-specific', 'Credentials, or better, an injected identity'],
        ),
      ],
      mc(
        'q1',
        'Why must the same image run in every environment?',
        ['Otherwise you test one artefact and ship another, which removes the reproducibility containers exist for', 'One artefact, many configurations.'],
        [
          ['Because building twice is slow', 'Speed is a minor consideration.'],
          ['Because registries only store one image', 'They store many.'],
          ['Because configuration cannot be injected', 'It can, which is how this works.'],
        ],
      ),
      { goDeeper: [DOCKER] },
    ),
    piece(
      'Secrets do not belong in images or environment variables',
      [
        P('Two mistakes, in increasing order of commonness. **In the image**: a credential in a layer is readable by anyone who can pull it, permanently. **In a plain environment variable**: better, and still visible to anything that can inspect the container\'s configuration, and easily printed into a log.'),
        TABLE(
          ['Approach', 'Verdict'],
          ['Baked into the image', 'Never: permanently readable in the layer'],
          ['A plain environment variable', 'Common, and weak: visible in inspection and easily logged'],
          ['A file mounted from a secret store', 'Better: not in the process environment'],
          ['The platform\'s secret injection', 'Good: managed, rotatable, audited'],
          ['A workload identity with no secret at all', 'Best: nothing to leak'],
        ),
        CODE('# a mounted secret file, read at startup\nwith open("/run/secrets/db_password") as f:\n    password = f.read().strip()'),
        NOTE('As in the identity lesson, the target state is **no secret**: a workload identity issued by the platform, so there is nothing to mount, rotate or leak.'),
      ],
      fixbug(
        'q2',
        'This Dockerfile ships a credential. Find the faulty line, then pick the fix.',
        [
          [0, 'FROM python:3.12-slim'],
          [0, 'WORKDIR /app'],
          [0, 'ENV OPENAI_API_KEY=sk-live-9f2c1ab4d5e6f7a8'],
          [0, 'COPY . .'],
        ],
        3,
        'Remove it: inject the credential at run time from the platform\'s secret store, or use a workload identity',
        [
          ['ENV OPENAI_API_KEY=${OPENAI_API_KEY}', 'A build argument would still be baked into the image layer.'],
          ['ARG OPENAI_API_KEY', 'Build arguments can also persist in the image history.'],
          ['ENV OPENAI_API_KEY=changeme', 'A placeholder is harmless and does not provide the credential either.'],
        ],
        {
          lineWhy: { 1: 'The base image is fine.', 2: 'The working directory is fine.', 4: 'Copying the code is fine, given a .dockerignore.' },
          correct: 'A credential in an ENV instruction is stored in the image layer and its history, readable by anyone who pulls it. Credentials must be injected at run time, and best of all replaced by a workload identity.',
        },
      ),
    ),
    piece(
      'Resource limits, and why they matter here',
      [
        P('Containers share a host, so set **limits**. For AI services this is more important than usual: a model library can allocate a great deal of memory, and an unlimited container can starve its neighbours or be killed abruptly by the kernel.'),
        TABLE(
          ['Limit', 'Why'],
          ['Memory limit', 'Prevents one container exhausting the host'],
          ['Memory request or reservation', 'The scheduler places it on a host with room'],
          ['CPU limit', 'Prevents one container monopolising cores'],
          ['Thread limits for numerical libraries', 'Libraries often default to all cores, which oversubscribes'],
          ['A graceful shutdown handler', 'Finish in-flight requests when asked to stop'],
        ),
        CODE('# numerical libraries default to all visible cores: cap them\nENV OMP_NUM_THREADS=2\nENV MKL_NUM_THREADS=2'),
        NOTE('That thread setting is a real and frequent problem: eight containers each starting threads for all 32 cores produce 256 threads competing, and everything slows down.'),
      ],
      predict(
        'q3',
        'A host has 32 cores. Eight containers each start threads for all visible cores. What does this print for the total threads, and with a cap of 2 each?',
        'cores, containers, cap = 32, 8, 2\nprint(containers * cores, containers * cap)',
        ['256 16', 'Two hundred and fifty-six threads competing for 32 cores, against sixteen with a sensible cap. The capped version is usually faster as well as better behaved.'],
        [
          ['32 8', 'Each container starts threads for all visible cores.'],
          ['256 256', 'The cap limits each container to 2 threads.'],
          ['40 10', 'The counts multiply, not add.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'GPUs in containers',
      [
        P('Running a GPU workload in a container needs three things to line up: a **host driver**, a **container runtime** that exposes the device, and an **image** whose libraries match. Get the versions wrong and the symptom is usually an unhelpful "no CUDA-capable device" or a library mismatch at import.'),
        FLOW(['Host GPU driver'], ['Container runtime with GPU support'], ['Image with matching CUDA libraries'], ['The container requests the device'], ['The framework sees the GPU']),
        TABLE(
          ['Layer', 'What must be right'],
          ['Host driver', 'Installed, and new enough for the image\'s CUDA version'],
          ['Container runtime', 'Configured to expose GPU devices'],
          ['Base image', 'A vendor CUDA image, or a framework image built on one'],
          ['Framework build', 'The framework must be the GPU build, not the CPU one'],
          ['The run command', 'The container must actually request a GPU'],
        ),
        NOTE('The driver is **not** inside the image. The image carries the CUDA libraries; the driver stays on the host, which is why a working image can fail on a different machine.'),
      ],
      mc(
        'q4',
        'A GPU image works on one machine and reports no CUDA device on another. What is the most likely cause?',
        ['The host driver is missing or too old for the image\'s CUDA version, since the driver lives on the host rather than in the image', 'The host half of the pairing is wrong.'],
        [
          ['The image is missing the GPU', 'An image cannot contain hardware.'],
          ['The container needs more memory', 'Memory would not report a missing device.'],
          ['The framework must be reinstalled inside the container', 'It is already in the image; the host driver is the issue.'],
        ],
      ),
      { goDeeper: [PYTORCH] },
    ),
    piece(
      'Check the GPU at startup, loudly',
      [
        P('A GPU service that silently falls back to the CPU is a slow service that looks healthy, and it is a very common failure. Assert the expectation **at startup** and fail fast, rather than discovering it from a latency graph.'),
        CODE('import torch, os\n\nif os.environ.get("REQUIRE_GPU") == "1" and not torch.cuda.is_available():\n    raise SystemExit("GPU required but not available: refusing to start")\n\nprint("device:", "cuda" if torch.cuda.is_available() else "cpu",\n      torch.cuda.get_device_name(0) if torch.cuda.is_available() else "")'),
        TABLE(
          ['Startup check', 'Catches'],
          ['GPU availability, when required', 'A silent CPU fallback'],
          ['The device name and count', 'The wrong machine type'],
          ['Model files present or reachable', 'A broken mount or cache'],
          ['Required configuration keys set', 'A missing environment variable'],
          ['A dependency reachable', 'A misconfigured endpoint'],
        ),
      ],
      mc(
        'q5',
        'Why fail fast on a missing GPU rather than falling back to the CPU?',
        ['A silent CPU fallback looks healthy while being far too slow, so it is better to refuse to start and be noticed immediately', 'Fail loudly rather than degrade invisibly.'],
        [
          ['CPU inference never works', 'It works: it is much slower.'],
          ['It saves memory', 'Memory is not the concern.'],
          ['The platform requires it', 'It is your own operational choice.'],
        ],
      ),
    ),
    piece(
      'Image size and start-up for GPU work',
      [
        P('Finally, GPU images are **large** (CUDA libraries alone are gigabytes), and a model on top makes them larger. The result is slow scaling: a new instance may take minutes to become useful, which changes how you handle traffic spikes.'),
      ],
      predict(
        'q6',
        'A GPU image is 9 GB, pulled at 100 MB a second, and the model loads in 45 seconds. What does this print for the cold start in seconds and minutes?',
        'image_mb, rate, load = 9_000, 100, 45\ncold = image_mb / rate + load\nprint(round(cold, 1), round(cold / 60, 2))',
        ['135.0 2.25', 'Over two minutes before a new instance serves a request. With cold starts like that, you keep warm capacity rather than relying on scaling up during a spike.'],
        [
          ['90.0 1.5', 'The model load time counts too.'],
          ['45.0 0.75', 'The image pull counts too.'],
          ['135.0 135.0', 'The second figure is in minutes.'],
        ],
        { py: true },
      ),
      { goDeeper: [SECURITY] },
    ),
  ],
  summary: [
    'Build one image and inject configuration at run time, so what you test is what you ship.',
    'Never bake credentials into an image, prefer mounted secrets or platform injection over plain environment variables, and best of all use a workload identity with no secret.',
    'Set memory and CPU limits, cap numerical library threads, and handle graceful shutdown.',
    'GPUs need the host driver, a GPU-aware runtime and matching image libraries; assert GPU availability at startup rather than falling back silently, and plan for minutes-long cold starts.',
  ],
  goDeeper: [DOCKER, PYTORCH, SECURITY],
})
