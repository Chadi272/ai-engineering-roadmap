import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const SERVERS = { label: 'MCP reference servers (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/servers' }
const MCP = { label: 'Model Context Protocol: documentation', url: 'https://modelcontextprotocol.io/' }
const SDK = { label: 'MCP Python SDK (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/python-sdk' }

export default lesson({
  id: 'mcp-reference-servers',
  title: 'Reading the reference servers',
  module: 'agents',
  topic: 'mcp',
  minutes: 7,
  pieces: [
    piece(
      'Learn from servers that already work',
      [
        P('The MCP project maintains a set of **reference servers**: small, complete implementations that demonstrate the protocol and are genuinely useful. Reading them is the fastest way to absorb the conventions, and using them saves you writing capabilities that already exist.'),
        TABLE(
          ['Server', 'What it exposes', 'What it teaches'],
          ['filesystem', 'Reading and writing files inside allowed roots', 'Path safety and scoping a dangerous capability'],
          ['git', 'Repository history and operations', 'Wrapping a command-line tool as typed tools'],
          ['fetch', 'Retrieving a URL as text for the model', 'Converting messy content, and the untrusted-content problem'],
          ['memory', 'A simple persistent knowledge store', 'How state across sessions can be a server concern'],
          ['time', 'Current time and timezone conversion', 'A tiny, clean server worth reading first'],
          ['sequentialthinking', 'A structured thinking aid', 'A tool whose effect is on the reasoning, not the world'],
          ['everything', 'A server exercising every protocol feature', 'A reference for testing clients'],
        ),
        NOTE('These are in your folder under `05_AI_Agents_and_MCP/repos/servers/src`. Read `time` first because it is small, then `filesystem` because it is the one with real danger in it.'),
      ],
      mc(
        'q1',
        'Why read the `filesystem` reference server even if you will not wrap a filesystem?',
        ['It shows how to scope a genuinely dangerous capability safely, with allowed roots and path validation, which generalises to any risky tool', 'The safety pattern transfers to databases, shells and APIs.'],
        [
          ['It is the largest server, so it covers everything', 'Size is not the reason, and `everything` is the feature-complete one.'],
          ['It is the only server with tools', 'They all have tools.'],
          ['It demonstrates sampling', 'It is a good example of scoping, not of sampling.'],
        ],
      ),
      { goDeeper: [SERVERS] },
    ),
    piece(
      'What to look for when you read one',
      [
        P('Read a server with specific questions in mind, rather than top to bottom. These five answers teach you most of what the implementation knows:'),
        TABLE(
          ['Question', 'Where to look'],
          ['What is the tool surface, and how coarse is it?', 'The list of registered tools: notice how few there are'],
          ['How are descriptions written?', 'The docstrings: notice the units, formats and "use X instead" hints'],
          ['How is the dangerous part constrained?', 'Validation at the top of each handler, and the allowed roots or scopes'],
          ['How large can a result get?', 'Limits, truncation and pagination'],
          ['What do errors look like?', 'Whether failures come back as readable text for the model'],
        ),
      ],
      mc(
        'q2',
        'Reading a reference server, you notice it exposes only six tools for a large underlying system. What is the lesson?',
        ['A small, coarse tool surface is deliberate, because every tool costs prompt tokens and makes the model\'s choice harder', 'Few good tools beat many fine-grained ones.'],
        [
          ['The server is incomplete and should expose more', 'Restraint is a design choice, not an omission.'],
          ['MCP limits servers to six tools', 'There is no such limit.'],
          ['The authors ran out of time', 'The pattern is consistent across the servers.'],
        ],
      ),
    ),
    piece(
      'Reuse before you build',
      [
        P('Before writing a server, check whether one exists. Beyond the reference set there are many community and vendor servers for databases, cloud platforms, SaaS products and developer tools. Reusing one gives you a tested implementation, somebody else\'s maintenance, and a tool surface that other teams already recognise.'),
        FLOW(['Need a capability'], ['Does a reference or trusted server exist?'], ['Yes: configure it, scope it, use it'], ['No: write a small server']),
      ],
      predict(
        'q3',
        'Writing a server takes about 3 days, and configuring an existing one about 2 hours. For 4 capabilities that already have trusted servers, what does this print for the days saved (assuming a 7.5-hour day)?',
        'build_days, config_hours, n, day = 3, 2, 4, 7.5\nprint(round(n * build_days - n * config_hours / day, 2))',
        ['10.93', 'Nearly eleven working days saved on four capabilities, and that is before counting the maintenance you did not take on.'],
        [
          ['12.0', 'Configuring the four still costs about 8 hours, which is just over a day.'],
          ['1.07', 'That is the configuration time in days, not the saving.'],
          ['3.0', 'That is the build time for one capability.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Scope what you reuse',
      [
        P('A reference server is **powerful by design**, and your job is to constrain it. The filesystem server takes allowed directories as arguments, and giving it your home directory rather than a project folder is a real mistake with real consequences. Treat every server you connect as a capability you are **granting**, and grant the minimum.'),
        CODE('# a project folder, not the whole machine\n"filesystem": {"command": "mcp-server-filesystem", "args": ["/workspace/project-x"]}\n\n# read-only database credentials, not an administrator account\n"warehouse": {"url": "https://mcp.internal/warehouse", "role": "reader"}'),
        TABLE(
          ['Server', 'How to constrain it'],
          ['filesystem', 'One narrow root, and read-only where possible'],
          ['git', 'A specific repository, and no push or force operations'],
          ['a database server', 'A read-only user, limited to the needed schema'],
          ['fetch', 'An allow-list of domains if your policy requires it'],
        ),
      ],
      mc(
        'q4',
        'You connect the filesystem server with your entire home directory as the allowed root. What is the risk?',
        ['Any confused or manipulated model turn can read or write anything personal on the machine, because the capability you granted is that wide', 'The grant, not the model\'s intention, defines the exposure.'],
        [
          ['None, since the model will only touch the project', 'You cannot rely on that, especially with untrusted content in the loop.'],
          ['It will be slow to list the files', 'Performance is the least of it.'],
          ['The server will refuse to start', 'It will start happily, which is the danger.'],
        ],
      ),
    ),
    piece(
      'Judging a third-party server',
      [
        P('An MCP server you install **runs code on your machine or in your network**, with whatever access you grant it. Apply the same scrutiny you would to any dependency, plus a few MCP-specific questions:'),
        TABLE(
          ['Question', 'Why it matters'],
          ['Who maintains it, and is the source readable?', 'You are granting it access to real systems'],
          ['What does it actually do with credentials?', 'Credentials should come from the environment and stay there'],
          ['What is the tool surface, including destructive tools?', 'An "execute arbitrary command" tool is a shell on your machine'],
          ['Does it make outbound network calls?', 'Data could leave your environment'],
          ['How are results bounded?', 'Unbounded results become unbounded cost'],
          ['How is it updated?', 'A silent update changes the capability you granted'],
        ),
        NOTE('Pin versions and review changes. A server update that adds a tool is a **permission change**, even though nothing in your own code changed.'),
      ],
      mc(
        'q5',
        'Why should a server update be treated as a permission change?',
        ['A new version can add tools, including destructive ones, which widens what the agent can do without any change to your code', 'The capability surface is defined by the server, not by you.'],
        [
          ['Because updates always break the protocol', 'Updates usually keep compatibility.'],
          ['Because the model must be retrained', 'No retraining is involved.'],
          ['Because the transport changes on update', 'It normally does not.'],
        ],
      ),
    ),
    piece(
      'Borrow the conventions',
      [
        P('Finally, when you do write your own server, **imitate the reference ones deliberately**: a small tool surface, docstrings that explain units and alternatives, explicit limits and truncation, validation at the top of every handler, readable errors, credentials from the environment, and a README that states exactly what access the server needs. Matching those conventions makes your server feel familiar to every host and every developer who meets it.'),
        TABLE(
          ['Convention', 'Effect'],
          ['Few coarse tools', 'Better model choice, lower prompt cost'],
          ['Precise docstrings', 'Fewer wrong calls'],
          ['Hard limits and truncation', 'Predictable agent cost'],
          ['Readable errors', 'Agents that recover instead of retrying'],
          ['A README stating the required access', 'Reviewers can judge the grant'],
        ),
      ],
      mc(
        'q6',
        'What should your server\'s README state above all?',
        ['Exactly what access it needs and what its tools can do, including anything destructive, so a reviewer can judge the grant', 'Installing a server is granting a capability, and the README is how that is communicated.'],
        [
          ['The internal class diagram', 'Useful to contributors, not to someone deciding whether to trust it.'],
          ['The author\'s biography', 'Not what a reviewer needs.'],
          ['Benchmark results', 'Performance is secondary to the access it requires.'],
        ],
      ),
      { goDeeper: [MCP, SDK] },
    ),
  ],
  summary: [
    'The reference servers (filesystem, git, fetch, memory, time, sequentialthinking, everything) are small complete implementations worth reading and reusing.',
    'Read one with questions: how coarse is the tool surface, how are descriptions written, how is danger constrained, how are results bounded, what do errors look like?',
    'Reuse before building, and then constrain what you reuse: one narrow filesystem root, read-only database roles, no destructive Git operations.',
    'Judge a third-party server as a dependency that runs with real access, pin versions because an update is a permission change, and imitate the reference conventions in your own servers.',
  ],
  goDeeper: [SERVERS, MCP, SDK],
})
