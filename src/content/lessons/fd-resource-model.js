import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const FOUNDRY = { label: 'Microsoft Foundry documentation', url: 'https://learn.microsoft.com/en-us/azure/foundry/' }
const GOV = { label: 'azure-foundry-governance (repo in your folder)', local: '06_Cloud_and_Enterprise/repos/azure-foundry-governance' }
const BASELINE = { label: 'Azure security baseline for Microsoft Foundry', url: 'https://learn.microsoft.com/en-us/security/benchmark/azure/baselines/azure-ai-foundry-security-baseline' }

export default lesson({
  id: 'fd-resource-model',
  title: 'The Foundry resource and projects',
  module: 'cloud',
  topic: 'foundry',
  minutes: 7,
  pieces: [
    piece(
      'Two levels: the resource and the project',
      [
        P('Work on the platform is organised in two levels, and understanding the split is what makes access control and cost reporting make sense. A **Foundry resource** is the Azure object that holds platform-level settings: the region, the networking, the identity configuration, the model deployments and the quota. A **project** is a workspace inside it, where a team builds a particular application, with its own assets and its own access list.'),
        FLOW(['Subscription'], ['Resource group'], ['Foundry resource', 'region, network, quota, deployments'], ['Project A', 'one application'], ['Project B', 'another application']),
        TABLE(
          ['Level', 'Holds', 'Decided by'],
          ['Foundry resource', 'Region, networking, identity, deployments, quota', 'A platform or infrastructure team'],
          ['Project', 'Application assets, data connections, evaluations, access list', 'The team building that application'],
        ),
        NOTE('Portal names and exact capabilities at each level change between versions. The durable idea is the split: platform settings at the resource, application work in projects.'),
      ],
      mc(
        'q1',
        'Which belongs at the resource level rather than the project level?',
        ['The region, the networking configuration and the model deployments', 'Those are platform decisions shared by the projects inside.'],
        [
          ['One application\'s evaluation set', 'That is project work.'],
          ['A particular prompt', 'That belongs to an application.'],
          ['A team\'s data connection for one app', 'That is project-level.'],
        ],
      ),
      { goDeeper: [FOUNDRY] },
    ),
    piece(
      'Why projects exist: isolation',
      [
        P('Projects are an **isolation boundary**. Two teams in the same resource share deployments and quota, and they do **not** share their project assets or access. That lets an organisation run one well-governed platform without every team seeing every other team\'s data, prompts and evaluations.'),
        TABLE(
          ['Shared across projects in one resource', 'Isolated per project'],
          ['Region and networking', 'Project assets and files'],
          ['Model deployments and quota', 'Data connections'],
          ['Platform policy', 'Evaluations and their results'],
          ['Billing path', 'The access list'],
        ),
        P('The shared quota is the detail that bites. If one project runs a load test, the other projects in that resource feel it, which is why environment separation usually happens at the **resource** level, not the project level.'),
      ],
      mc(
        'q2',
        'Two projects share a Foundry resource. One runs a heavy load test. What happens to the other?',
        ['It may be throttled, because quota is shared at the resource level', 'Projects isolate assets and access, not capacity.'],
        [
          ['Nothing: projects isolate quota', 'Quota is a resource-level property.'],
          ['Its data is exposed to the other project', 'Project assets remain isolated.'],
          ['Its deployments are deleted', 'Deployments are unaffected.'],
        ],
      ),
    ),
    piece(
      'How to lay out environments',
      [
        P('Given shared quota and shared networking, the standard enterprise layout is a **separate resource per environment**, each in its own resource group, with projects inside for the individual applications. Development, test and production then have independent capacity, independent network rules and independent access.'),
        CODE('rg-ai-dev   / foundry-dev   / project-support, project-search\nrg-ai-test  / foundry-test  / project-support, project-search\nrg-ai-prod  / foundry-prod  / project-support, project-search'),
        TABLE(
          ['Separation', 'Achieved by'],
          ['Environments (dev, test, prod)', 'Separate resources, and usually separate subscriptions for production'],
          ['Applications', 'Projects within a resource'],
          ['Teams', 'Role assignments on resources and projects'],
          ['Cost reporting', 'Tags, resource groups and subscriptions'],
        ),
      ],
      mc(
        'q3',
        'Why separate environments at the resource level rather than using projects within one resource?',
        ['Quota, networking and platform policy are resource-level, so only separate resources give environments independent capacity and network rules', 'Projects do not isolate the things that matter here.'],
        [
          ['Projects cannot be named after environments', 'Naming is not the issue.'],
          ['Projects cost more than resources', 'Cost follows usage.'],
          ['Production requires a different region', 'It may or may not: the separation reason is isolation.'],
        ],
      ),
    ),
    piece(
      'Access control, concretely',
      [
        P('Access is granted with Azure **role assignments**, at whichever level is appropriate, to **identities** rather than to shared secrets. The pattern from the identity lesson applies: least privilege, granted to a specific application identity, person or pipeline.'),
        TABLE(
          ['Identity', 'Scope', 'Should be able to'],
          ['A production application', 'One deployment or project', 'Call its models; nothing else'],
          ['A developer', 'The development resource', 'Build and experiment there, not in production'],
          ['A deployment pipeline', 'Resources it manages', 'Create and update deployments'],
          ['A platform administrator', 'The resources', 'Manage networking, quota and policy'],
          ['An auditor', 'Read scope', 'Read configuration and logs only'],
        ),
        NOTE('Write these assignments down as **infrastructure as code**, which the deployment topic covers. An access model that exists only as a series of portal clicks cannot be reviewed, reproduced or rolled back.'),
      ],
      mc(
        'q4',
        'Why define role assignments as code rather than in the portal?',
        ['They can then be reviewed, reproduced across environments and rolled back, and the access model is visible in version control', 'Clicks are not reviewable or reproducible.'],
        [
          ['The portal cannot assign roles', 'It can: the issue is reviewability.'],
          ['Code assignments grant more access', 'They grant exactly what is written.'],
          ['It is required for identity to work', 'Identity works either way.'],
        ],
      ),
      { goDeeper: [GOV] },
    ),
    piece(
      'Networking and data residency',
      [
        P('Two platform-level settings that regulated organisations care about most. **Private networking** means your traffic to the platform does not traverse the public internet, using private endpoints and restricted access. **Region** determines where data is processed and stored, which is often a legal requirement rather than a preference.'),
        FLOW(['Your virtual network'], ['Private endpoint'], ['Foundry resource', 'in a chosen region'], ['No public internet path']),
        TABLE(
          ['Control', 'What it gives you'],
          ['Private endpoints', 'No public exposure of the endpoint'],
          ['Network rules and firewalls', 'Only approved networks may call it'],
          ['Region selection', 'Data residency, and latency to users'],
          ['Customer-managed keys, where supported', 'Control of the encryption keys'],
          ['Diagnostic settings', 'Logs and metrics into your own log store'],
        ),
      ],
      mc(
        'q5',
        'Which control addresses a requirement that traffic must never traverse the public internet?',
        ['Private endpoints with network rules restricting access to approved networks', 'That removes the public path.'],
        [
          ['Managed identity', 'That addresses credentials, not the network path.'],
          ['Content filtering', 'That inspects content.'],
          ['A separate project', 'Projects isolate assets, not networking.'],
        ],
      ),
      { goDeeper: [BASELINE] },
    ),
    piece(
      'Plan capacity per resource',
      [
        P('Finally, because quota lives at the resource level, capacity planning is per resource. Add up the expected traffic of every project that will share it, with headroom, and remember that a load test or a batch job needs its own share or its own resource.'),
      ],
      predict(
        'q6',
        'Three projects share a resource, needing 60,000, 25,000 and 90,000 tokens per minute at peak. What does this print for the total needed, and with 25% headroom?',
        'projects = [60_000, 25_000, 90_000]\ntotal = sum(projects)\nprint(total, round(total * 1.25))',
        ['175000 218750', 'A hundred and seventy-five thousand tokens a minute, so you would request around 219,000. Planning each project in isolation would have left the shared resource short at peak.'],
        [
          ['90000 112500', 'The projects share the quota, so their peaks add up.'],
          ['175000 175000', 'Headroom means requesting more than the expected peak.'],
          ['58333 72917', 'The figures add rather than average.'],
        ],
        { py: true },
      ),
    ),
  ],
  summary: [
    'A Foundry resource holds platform settings (region, networking, identity, deployments, quota); a project is an isolated workspace for one application\'s assets, data connections, evaluations and access.',
    'Projects isolate assets and access but share quota and networking, so environments are separated at the resource level, with projects for applications.',
    'Grant access with role assignments to identities at the narrowest appropriate scope, and define them as infrastructure as code.',
    'Private endpoints and region selection address network exposure and data residency, and capacity must be planned for the sum of all projects sharing a resource.',
  ],
  goDeeper: [FOUNDRY, GOV, BASELINE],
})
