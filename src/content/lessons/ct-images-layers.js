import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const DOCKER = { label: 'Docker documentation: build cache', url: 'https://docs.docker.com/build/cache/' }
const BEST = { label: 'Docker documentation: building best practices', url: 'https://docs.docker.com/build/building/best-practices/' }

export default lesson({
  id: 'ct-images-layers',
  title: 'Images, layers and caching',
  module: 'cloud',
  topic: 'containers',
  minutes: 7,
  pieces: [
    piece(
      'An image is a stack of layers',
      [
        P('Each instruction in a Dockerfile that changes the filesystem produces a **layer**: a record of what changed. An image is that stack, and a running container adds a thin **writable layer** on top. Two consequences follow, and both matter in practice.'),
        FLOW(['Base image layers'], ['Dependency layer'], ['Application code layer'], ['Container writable layer', 'discarded on removal']),
        TABLE(
          ['Consequence', 'Why it matters'],
          ['Layers are cached and reused', 'A build can skip unchanged steps entirely'],
          ['Layers are shared between images', 'Ten images on one base store it once'],
          ['Layers are immutable and additive', 'Deleting a file in a later layer does not remove it from the image'],
          ['Only the writable layer is per-container', 'Containers are cheap to run in numbers'],
        ),
      ],
      mc(
        'q1',
        'You add a 500 MB file in one layer and delete it in the next. What is the effect on the image size?',
        ['It stays larger, because layers are additive and the file still exists in the earlier layer', 'A later deletion hides a file without removing it from the image.'],
        [
          ['The image shrinks back to its original size', 'Layers are immutable.'],
          ['The build fails', 'It succeeds.'],
          ['The file is removed from all layers', 'Earlier layers are not rewritten.'],
        ],
      ),
      { goDeeper: [DOCKER] },
    ),
    piece(
      'The cache, and what invalidates it',
      [
        P('A layer is reused if its instruction and its inputs are unchanged. The crucial rule: **once a layer is invalidated, every layer after it is rebuilt**. That is why instruction order decides build time, and why a one-character code change can trigger a full dependency install if the order is wrong.'),
        TABLE(
          ['Change', 'Invalidates'],
          ['The base image tag', 'Everything'],
          ['The dependency file contents', 'The install layer and everything after'],
          ['A line in the Dockerfile', 'That layer and everything after'],
          ['One source file', 'The code copy layer and everything after'],
          ['Nothing', 'Nothing: the whole build is cache hits'],
        ),
      ],
      predict(
        'q2',
        'Installing dependencies takes 150 seconds and copying code 2 seconds. With the wrong order, every code change pays both. What does this print for 30 builds a day with the wrong order and the right one, in minutes?',
        'install, copy, builds = 150, 2, 30\nwrong = builds * (install + copy) / 60\nright = builds * copy / 60\nprint(round(wrong, 1), round(right, 1))',
        ['76.0 1.0', 'Seventy-six minutes a day of waiting against one. Correct layer ordering is the cheapest performance work available in a container build.'],
        [
          ['76.0 76.0', 'With the right order the install layer is cached.'],
          ['152.0 2.0', 'Those are seconds for a single build.'],
          ['1.0 76.0', 'The values are reversed.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Keeping images small, and why it matters',
      [
        P('Image size is not vanity. Every node that runs your container **pulls** the image, so size costs deployment time, registry storage and bandwidth, and a large image usually means more installed software to patch.'),
        TABLE(
          ['Technique', 'Effect'],
          ['A slim or minimal base', 'Often the largest single saving'],
          ['Multi-stage build', 'Build tools never ship'],
          ['Combine related RUN commands', 'Fewer layers, and temporary files can be cleaned in the same layer'],
          ['Clean caches in the same RUN', 'pip and apt caches do not persist'],
          ['A .dockerignore file', 'Local junk is not copied in'],
          ['Do not bake large models into the image', 'Mount or download them instead'],
        ),
        CODE('# clean in the same layer, or the cache persists in it\nRUN apt-get update \\\n && apt-get install -y --no-install-recommends libgomp1 \\\n && rm -rf /var/lib/apt/lists/*'),
        NOTE('The last row is specific to AI work: a multi-gigabyte model file inside the image makes every deployment slow and every version a new copy. Prefer a volume, object storage or a model cache mounted at run time.'),
      ],
      mc(
        'q3',
        'Why clean a package manager cache in the same RUN instruction that created it?',
        ['A separate later RUN cannot remove it from the earlier layer, so the cache would stay in the image', 'Layers are additive, so cleanup must happen in the same layer.'],
        [
          ['It runs faster that way', 'Speed is not the reason.'],
          ['Separate RUN commands are forbidden', 'They are allowed, and ineffective for this.'],
          ['It prevents the cache being used during the build', 'It is used, then removed in the same layer.'],
        ],
      ),
    ),
    piece(
      'The model file question',
      [
        P('For AI services this is the decision that most affects image size and deployment speed. Three options, with different trade-offs.'),
        TABLE(
          ['Approach', 'Pros', 'Cons'],
          ['Model baked into the image', 'Fully self-contained; no run-time fetch', 'Huge images; a new copy per version; slow pulls'],
          ['Model downloaded at startup', 'Small image; the version is configuration', 'Slower start; a dependency at start-up; needs a cache'],
          ['Model on a mounted volume or shared cache', 'Small image; fast start; shared between containers', 'Needs the volume to exist and be managed'],
        ),
        P('The usual production answer for a self-hosted model is a **mounted cache**: the image stays small, start-up is fast after the first pull, and the model version is configuration rather than a rebuild.'),
      ],
      predict(
        'q4',
        'An image is 800 MB without a model and 7.2 GB with a 6.4 GB model baked in. Pulling runs at 80 MB a second. What does this print for the two pull times in seconds?',
        'small_mb, big_mb, rate = 800, 7200, 80\nprint(round(small_mb / rate, 1), round(big_mb / rate, 1))',
        ['10.0 90.0', 'Ten seconds against ninety, on every node, on every deployment. Multiply by the number of nodes and the number of deployments to see why baking a model in is usually the wrong default.'],
        [
          ['90.0 10.0', 'The values are reversed.'],
          ['10.0 10.0', 'The larger image takes proportionally longer.'],
          ['800.0 7200.0', 'Those are the sizes in megabytes.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Tags, and never using "latest"',
      [
        P('A **tag** labels an image version. The dangerous habit is deploying `latest`, which is a moving pointer: two nodes can pull different images under the same name, and a rollback has nothing to roll back to. Tag with something **immutable and traceable**.'),
        TABLE(
          ['Tag', 'Verdict'],
          ['latest', 'Never for deployment: it moves'],
          ['A commit hash, such as app:9f2c1ab', 'Good: immutable and traceable'],
          ['A semantic version, such as app:1.4.2', 'Good for released artefacts'],
          ['A date and build, such as app:2026-05-14.3', 'Good, and matches the release record'],
          ['A digest, such as app@sha256:...', 'Strongest: content-addressed'],
        ),
        NOTE('Deploy by **digest** where your platform supports it. Then what runs is provably the image you tested, even if someone retags.'),
      ],
      mc(
        'q5',
        'Why is deploying the "latest" tag dangerous?',
        ['It is a moving pointer, so different nodes can run different images and a rollback has no fixed target', 'Immutability is what makes a release reproducible.'],
        [
          ['It is always the largest image', 'Size is unrelated.'],
          ['It cannot be pulled from a registry', 'It can.'],
          ['It disables the layer cache', 'The cache is a build concern.'],
        ],
      ),
    ),
    piece(
      'Scan, and rebuild for patches',
      [
        P('An image freezes its dependencies, which is the point and also a liability: it freezes **known vulnerabilities** too. So scan images in your pipeline, and **rebuild regularly** even when your code has not changed, so base image and library patches are picked up.'),
        FLOW(['Build'], ['Scan for vulnerabilities'], ['Fail or warn on severity'], ['Rebuild on a schedule for patches'], ['Redeploy']),
        TABLE(
          ['Practice', 'Why'],
          ['Scan on every build', 'Known vulnerabilities are caught before deployment'],
          ['Scheduled rebuilds', 'Patches reach you without a code change'],
          ['A minimal base', 'Less installed software to be vulnerable'],
          ['Pinned dependency versions', 'Reproducible, with deliberate upgrades'],
          ['Tracking the base image\'s updates', 'You know when a rebuild is worth doing'],
        ),
      ],
      mc(
        'q6',
        'Why rebuild an image on a schedule even when your code has not changed?',
        ['So base image and library security patches are picked up, since an image otherwise freezes the versions it was built with', 'An unchanged image accumulates known vulnerabilities.'],
        [
          ['To refresh the layer cache', 'The cache is not the concern.'],
          ['Because images expire', 'They do not expire on their own.'],
          ['To reduce the image size over time', 'Size does not change by rebuilding alone.'],
        ],
      ),
      { goDeeper: [BEST] },
    ),
  ],
  summary: [
    'An image is a stack of immutable layers, and layers are additive, so deleting a file in a later layer does not shrink the image.',
    'A cache miss invalidates every later layer, so order instructions from rarely changing to frequently changing.',
    'Keep images small with a slim base, multi-stage builds, cleanup within the same RUN and a .dockerignore, and keep large model files out of the image, preferring a mounted cache.',
    'Never deploy the "latest" tag: use a commit hash, version or digest. Scan on every build and rebuild on a schedule so patches are picked up.',
  ],
  goDeeper: [DOCKER, BEST],
})
