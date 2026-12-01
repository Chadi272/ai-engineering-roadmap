import { CODE, FLOW, NOTE, P, TABLE, arrange, lesson, mc, piece, predict } from '../kit.js'

const DOCKER = { label: 'Docker documentation: get started', url: 'https://docs.docker.com/get-started/' }
const ARCH = { label: 'Azure AI and machine learning architecture centre', url: 'https://learn.microsoft.com/en-us/azure/architecture/ai-ml/ai-overview' }
const AZD = { label: 'Azure Developer CLI (azd) documentation', url: 'https://learn.microsoft.com/en-us/azure/developer/azure-developer-cli/' }

export default lesson({
  id: 'ct-deploy',
  title: 'Deploying containers to the cloud',
  module: 'cloud',
  topic: 'containers',
  minutes: 7,
  pieces: [
    piece(
      'From a registry to running',
      [
        P('Deployment has three steps, whatever the platform. **Push** the image to a registry, **configure** the service to run that image with its environment and identity, and let the platform **pull and run** it. Your pipeline does the first two; the platform does the third.'),
        FLOW(['Build, tagged by commit'], ['Push to a registry'], ['Configure the service', 'image tag, env, identity, scale'], ['Platform pulls and runs'], ['Health checks, then traffic']),
        TABLE(
          ['Step', 'Who does it', 'Watch out for'],
          ['Build and tag', 'The pipeline', 'Never tag "latest" for deployment'],
          ['Push to a registry', 'The pipeline', 'Authentication, and image scanning'],
          ['Configure the service', 'Infrastructure as code', 'Configuration values differ per environment'],
          ['Pull and run', 'The platform', 'Registry access from the platform\'s identity'],
          ['Health check and traffic', 'The platform', 'Readiness, not just liveness'],
        ),
      ],
      arrange(
        'q1',
        'Put the deployment steps in order.',
        [
          [0, 'Build the image and tag it with the commit'],
          [0, 'Scan it, and push it to the registry'],
          [0, 'Update the service configuration to that tag'],
          [0, 'The platform pulls and starts the new containers'],
          [0, 'Health checks pass, then traffic is shifted'],
        ],
        {
          solution: 'Build and tag, scan and push, update the configuration, platform pulls and starts, health checks then traffic',
          correct: 'Yes. Note the last step: traffic should only shift once the new containers report ready, which is what makes a rolling update safe.',
          wrong: 'The image must exist in the registry before the service can be pointed at it, and traffic should shift only after health checks pass.',
        },
      ),
      { goDeeper: [DOCKER] },
    ),
    piece(
      'Choosing where to run it',
      [
        P('Platforms differ in how much they manage. The honest advice is to take the **most managed option that meets the requirement**, because every step towards more control is also a step towards more operational work.'),
        TABLE(
          ['Option', 'Suits', 'You operate'],
          ['A managed container service (such as a container app or app service)', 'Most web services and APIs', 'Very little'],
          ['A serverless container platform', 'Spiky traffic, scale to zero', 'Very little; watch cold starts'],
          ['A batch or job service', 'Scheduled or queued processing, GPU jobs', 'Little'],
          ['A managed Kubernetes cluster', 'Many services, complex networking, specific control', 'A great deal'],
          ['Virtual machines with a runtime', 'Unusual requirements, specific hardware', 'Everything'],
        ),
        NOTE('Kubernetes is a reasonable answer when you have many services and a team to run it, and an expensive answer for one AI API. The question to ask is "what does this give us that a managed container service does not?".'),
      ],
      mc(
        'q2',
        'You have one containerised AI API with moderate traffic. Which option is the sensible default?',
        ['A managed container service, because it meets the requirement with the least operational work', 'Take the most managed option that fits.'],
        [
          ['A managed Kubernetes cluster, for flexibility', 'Flexibility you do not need, at a real operational cost.'],
          ['Virtual machines you configure yourself', 'Maximum work for no benefit here.'],
          ['A batch job service', 'That suits queued processing, not a request-serving API.'],
        ],
      ),
    ),
    piece(
      'Health checks: liveness and readiness',
      [
        P('Two different questions, and conflating them causes outages. **Liveness**: is the process alive, and should it be restarted if not? **Readiness**: can it serve traffic **right now**? An AI service often starts a long way from ready, because it has a model to load.'),
        CODE('@api.get("/health/live")     # cheap: the process responds\ndef live():\n    return {"ok": True}\n\n@api.get("/health/ready")    # is it actually able to serve?\ndef ready():\n    if not model_loaded:\n        raise HTTPException(503, "model loading")\n    return {"ok": True}'),
        TABLE(
          ['If you get it wrong', 'Symptom'],
          ['Readiness returns ready during model loading', 'Traffic arrives and fails'],
          ['Liveness depends on a dependency', 'A dependency blip restarts your container'],
          ['No readiness check', 'Rolling updates send traffic to a cold container'],
          ['Liveness too aggressive for a slow start', 'The container is killed before it finishes loading'],
        ),
        NOTE('That last row is the specific AI failure: a model takes 90 seconds to load, the liveness probe gives up after 30, and the platform restarts it forever. Set the start-up grace period to match reality.'),
      ],
      mc(
        'q3',
        'A container with a 90-second model load restarts in a loop and never serves. What is the likely cause?',
        ['The liveness probe or start-up grace period is shorter than the load time, so the platform kills it before it finishes', 'The probe must allow for the real start-up time.'],
        [
          ['The image is too large', 'Size affects the pull, not the probe timeout.'],
          ['The readiness check is missing', 'That causes failed requests, not a restart loop.'],
          ['The model file is corrupt', 'Then it would fail with an error rather than loop on timing.'],
        ],
      ),
    ),
    piece(
      'Rolling updates and rollback',
      [
        P('A managed platform will update by **rolling**: start new containers, wait for readiness, shift traffic, remove the old ones. That gives you a safe deployment and a cheap rollback, provided you deploy by **immutable tag** so the previous version is still there to roll back to.'),
        FLOW(['New revision created', 'new image tag'], ['New containers start'], ['Readiness passes'], ['Traffic shifted gradually'], ['Old containers removed', 'previous revision retained']),
        TABLE(
          ['Capability', 'Why it matters for AI services'],
          ['Rolling updates', 'No downtime during a model or prompt change'],
          ['A retained previous revision', 'Rollback is a traffic shift, not a rebuild'],
          ['Gradual traffic shifting', 'A regression affects a fraction of users first'],
          ['Revision labels', 'A canary can be addressed directly for testing'],
        ),
        NOTE('Gradual traffic shifting is particularly valuable here, because an AI regression is often **qualitative**: sending 5% of traffic to a new revision and watching sampled quality is far safer than switching everything at once.'),
      ],
      mc(
        'q4',
        'Why is gradual traffic shifting especially useful for an AI service?',
        ['Regressions are often qualitative rather than errors, so exposing a small share of traffic lets sampled quality reveal them before everyone is affected', 'Quality problems need observation, not just error rates.'],
        [
          ['It reduces the image size', 'Unrelated.'],
          ['It avoids the need for health checks', 'They are still required.'],
          ['It makes the model load faster', 'Loading is unaffected.'],
        ],
      ),
    ),
    piece(
      'Scaling, and the cold start problem',
      [
        P('Platforms scale on a signal: requests, concurrency, queue length or CPU. For AI services the complication is **cold start**: a new instance must pull a large image and load a model, so it is not useful for a minute or more. Scaling on demand therefore arrives **late**.'),
      ],
      predict(
        'q5',
        'Traffic triples in 30 seconds. A new instance takes 135 seconds to become ready. What does this print for the seconds of overload before the first new instance helps, and how many 30-second spikes fit in that window?',
        'spike, cold = 30, 135\nprint(cold - spike, round(cold / spike, 1))',
        ['105 4.5', 'Nearly two minutes of overload after the spike has already arrived. The answer is warm capacity and a queue, not faster scaling.'],
        [
          ['135 1.0', 'The overload continues after the spike until a new instance is ready.'],
          ['105 105', 'The second figure is a ratio.'],
          ['30 4.5', 'The first figure is the gap after the spike.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Practical patterns for AI containers',
      [
        P('Finally, the patterns that make containerised AI services behave well in production. Each one addresses something in this lesson.'),
        TABLE(
          ['Pattern', 'Addresses'],
          ['Keep a warm minimum of instances', 'Cold starts during spikes'],
          ['Queue requests rather than dropping them', 'Spikes beyond current capacity'],
          ['Keep models out of the image, on a shared cache', 'Slow pulls and slow scaling'],
          ['Separate the model server from the API', 'Different scaling needs and cold starts'],
          ['Set readiness to include model load', 'Traffic arriving too early'],
          ['Generous start-up grace, strict liveness after', 'Restart loops during loading'],
          ['Deploy by digest, with gradual traffic shifting', 'Reproducible, observable releases'],
          ['Run GPU work as jobs where it is not interactive', 'Expensive idle GPUs'],
        ),
        NOTE('Separating the model server from the API is the structural improvement most teams eventually make: the API scales quickly and cheaply, and the model server scales slowly and expensively, so they should not be the same container.'),
      ],
      mc(
        'q6',
        'Why separate a self-hosted model server from the API container?',
        ['They have very different scaling characteristics and cold starts, so coupling them forces the cheap fast part to inherit the slow expensive part\'s behaviour', 'Different scaling needs deserve different containers.'],
        [
          ['Containers cannot host two processes', 'They can: the reason is scaling behaviour.'],
          ['It reduces the number of images to maintain', 'It increases it, which is the cost.'],
          ['APIs cannot call model servers', 'They can, over the network.'],
        ],
      ),
      { goDeeper: [ARCH, AZD] },
    ),
  ],
  summary: [
    'Deployment is push to a registry, configure the service to a specific immutable tag, and let the platform pull and run it behind health checks.',
    'Take the most managed platform that meets the requirement: a managed container service for most APIs, jobs for batch and GPU work, Kubernetes only when its control is genuinely needed.',
    'Separate liveness from readiness, include model loading in readiness, and set a start-up grace period longer than the real load time to avoid restart loops.',
    'Use rolling updates with a retained previous revision and gradual traffic shifting, keep warm capacity and a queue because cold starts arrive late, and separate the model server from the API.',
  ],
  goDeeper: [DOCKER, ARCH, AZD],
})
