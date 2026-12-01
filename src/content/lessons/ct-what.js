import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const DOCKER = { label: 'Docker documentation: get started', url: 'https://docs.docker.com/get-started/' }
const ARCH = { label: 'Azure AI and machine learning architecture centre', url: 'https://learn.microsoft.com/en-us/azure/architecture/ai-ml/ai-overview' }

export default lesson({
  id: 'ct-what',
  title: 'Containers versus virtual machines',
  module: 'cloud',
  topic: 'containers',
  minutes: 6,
  pieces: [
    piece(
      'The problem containers solve',
      [
        P('"It works on my machine" is the oldest complaint in software, and for AI applications it is worse than usual: the behaviour depends on Python version, library versions, system libraries, CUDA drivers, model files and environment variables. A **container** packages the application **together with its dependencies** into an image that runs the same way everywhere.'),
        TABLE(
          ['Without containers', 'With containers'],
          ['Each machine has its own library versions', 'The image fixes them'],
          ['Setup is a document people follow differently', 'Setup is a file that is executed'],
          ['A developer\'s machine differs from production', 'The same image runs in both'],
          ['Upgrading a system library breaks one service', 'Each container has its own'],
          ['Rollback means reinstalling things', 'Rollback means running the previous image'],
        ),
        NOTE('For AI work the dependency problem is acute: a change in a numerical library version can silently change results, which is exactly the kind of invisible behaviour change the versioning lesson warned about.'),
      ],
      mc(
        'q1',
        'Why is reproducible dependency packaging especially important for AI applications?',
        ['Behaviour depends on many library and driver versions, and a change in one can silently alter results', 'Invisible behaviour changes are the risk.'],
        [
          ['AI code is larger than other code', 'Size is not the issue.'],
          ['Models cannot be installed with a package manager', 'Many can: the issue is the whole environment.'],
          ['Containers make models more accurate', 'They do not affect accuracy, only reproducibility.'],
        ],
      ),
      { goDeeper: [DOCKER] },
    ),
    piece(
      'How a container differs from a virtual machine',
      [
        P('Both isolate an application, at different levels. A **virtual machine** virtualises hardware and runs a **whole operating system**, with its own kernel. A **container** shares the host\'s kernel and isolates only the **process and its filesystem**. That is why containers start in milliseconds and a virtual machine takes a minute.'),
        FLOW(['Hardware'], ['Host operating system'], ['Container runtime'], ['Container: your process + its files', 'shares the host kernel']),
        TABLE(
          ['', 'Virtual machine', 'Container'],
          ['Includes', 'A full operating system and kernel', 'Your process and its dependencies'],
          ['Start time', 'Tens of seconds to minutes', 'Milliseconds to seconds'],
          ['Size', 'Gigabytes', 'Tens of megabytes to a few gigabytes'],
          ['Isolation', 'Stronger: separate kernel', 'Weaker: shared kernel'],
          ['Density on one host', 'A handful', 'Dozens or hundreds'],
          ['Suits', 'Different operating systems, strong isolation', 'Packaging and scaling services'],
        ),
      ],
      mc(
        'q2',
        'What is the fundamental difference between a container and a virtual machine?',
        ['A virtual machine runs its own operating system kernel, while a container shares the host\'s kernel and isolates only the process and its filesystem', 'The kernel boundary is the difference.'],
        [
          ['Containers cannot run Linux software', 'They typically run Linux software.'],
          ['Virtual machines cannot be automated', 'They can.'],
          ['Containers include a full operating system', 'They include only what the process needs.'],
        ],
      ),
    ),
    piece(
      'Images and containers are not the same word',
      [
        P('Two terms that people use interchangeably and should not. An **image** is the built, immutable package: a stack of filesystem layers plus metadata. A **container** is a **running instance** of an image. One image can run as many containers, and a container\'s changes to its own filesystem are lost when it is removed.'),
        TABLE(
          ['Term', 'What it is', 'Analogy'],
          ['Image', 'The built, immutable artefact', 'A class, or an installer'],
          ['Container', 'A running instance of an image', 'An object, or an installed running program'],
          ['Registry', 'Where images are stored and shared', 'A package repository'],
          ['Tag', 'A label on an image version', 'A version number'],
        ),
        P('The consequence that catches people: **a container is disposable**. Anything written inside it disappears when it is replaced, which is why data goes in a volume or an external service, never in the container.'),
      ],
      predict(
        'q3',
        'One image runs as 6 containers behind a load balancer. The image is 1.2 GB. What does this print for the image storage, and roughly how much disk the 6 containers add for their own writable layers at about 40 MB each?',
        'image_gb, containers, layer_mb = 1.2, 6, 40\nprint(image_gb, round(containers * layer_mb / 1024, 2))',
        ['1.2 0.23', 'The image is stored once, and the six containers add about a quarter of a gigabyte between them. That sharing is why containers are dense.'],
        [
          ['7.2 0.23', 'The image layers are shared, not copied per container.'],
          ['1.2 240.0', 'The second figure is in gigabytes.'],
          ['1.2 1.2', 'The containers add only their own writable layers.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Why AI teams end up using them',
      [
        P('Beyond reproducibility, there are specific reasons AI workloads reach for containers, and each maps to something you have already met.'),
        TABLE(
          ['Reason', 'What it enables'],
          ['Reproducible environments', 'The same results in dev, test and production'],
          ['GPU dependencies pinned', 'A working CUDA and driver combination, captured'],
          ['Horizontal scaling', 'Run more instances behind a load balancer'],
          ['Isolation of one service\'s dependencies', 'Two services can need different versions'],
          ['A clean deployment artefact', 'A tagged image is what you promote and roll back'],
          ['Local development that matches production', 'Fewer environment-only bugs'],
        ),
        NOTE('The deployment artefact point matters most operationally: an image tag is the "release" from the versioning lesson, made concrete and immutable.'),
      ],
      mc(
        'q4',
        'How does a container image relate to the release concept from the deployment lessons?',
        ['A tagged image is an immutable deployment artefact, so promoting and rolling back become running a specific tag', 'The image tag makes the release concrete.'],
        [
          ['It replaces the need for prompt and model versioning', 'Those still need recording: the image is one part.'],
          ['It is unrelated to releases', 'It is the artefact a release ships.'],
          ['It guarantees the model version too', 'Only if the model is in the image or pinned in configuration.'],
        ],
      ),
    ),
    piece(
      'When not to bother',
      [
        P('Containers are not free: an image to build, a registry to run, and a platform to run them on. For some AI work they add nothing.'),
        TABLE(
          ['Situation', 'Containers?'],
          ['A service you deploy and scale', 'Yes'],
          ['A GPU workload with fussy drivers', 'Yes: pin the whole stack'],
          ['A notebook for exploration', 'Usually not: use an environment manager'],
          ['A function or serverless handler', 'Often not needed: the platform packages it'],
          ['A one-off script on your laptop', 'No'],
          ['Calling a hosted model API from a managed app service', 'Optional: the platform may handle packaging'],
        ),
      ],
      mc(
        'q5',
        'Which of these is the weakest case for containerising?',
        ['An exploratory notebook on your own machine', 'An environment manager is simpler for exploration.'],
        [
          ['A service that must scale horizontally', 'A strong case.'],
          ['A GPU training job with specific driver requirements', 'A strong case.'],
          ['A service whose dependencies conflict with another service', 'A strong case.'],
        ],
      ),
    ),
    piece(
      'The vocabulary you need',
      [
        P('Finally, the words that appear in every discussion, so the remaining lessons read easily.'),
        TABLE(
          ['Term', 'Meaning'],
          ['Dockerfile', 'The recipe that builds an image'],
          ['Build', 'Running that recipe to produce an image'],
          ['Layer', 'One step\'s filesystem changes, cached and shared'],
          ['Registry', 'Where images are pushed and pulled'],
          ['Tag', 'A label identifying an image version'],
          ['Volume', 'Storage that outlives the container'],
          ['Compose', 'Running several containers together, defined in a file'],
          ['Orchestrator', 'A system that schedules and scales containers across machines'],
        ),
        NOTE('One thing to internalise now: containers are for **stateless** services. Anything that must persist belongs in a volume or, better, in a managed service outside the container.'),
      ],
      mc(
        'q6',
        'Where should data that must persist live?',
        ['In a volume or an external managed service, never in the container\'s own filesystem', 'Containers are disposable by design.'],
        [
          ['In the container, which is simplest', 'It is lost when the container is replaced.'],
          ['In the image, rebuilt when the data changes', 'An image is immutable and rebuilt for code, not data.'],
          ['In environment variables', 'They hold configuration, not data.'],
        ],
      ),
      { goDeeper: [ARCH] },
    ),
  ],
  summary: [
    'A container packages an application with its dependencies so it runs the same everywhere, which matters especially for AI because library and driver versions silently change results.',
    'A virtual machine runs its own kernel; a container shares the host kernel and isolates the process and filesystem, which makes it far smaller and faster to start.',
    'An image is the immutable built artefact and a container is a running instance of it. Containers are disposable, so data belongs in a volume or an external service.',
    'Containers suit scalable services and GPU workloads with fussy dependencies, and add little for notebooks or one-off scripts. A tagged image is a concrete, immutable release artefact.',
  ],
  goDeeper: [DOCKER, ARCH],
})
