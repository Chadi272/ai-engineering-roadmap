import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const FOUNDRY = { label: 'Microsoft Foundry documentation', url: 'https://learn.microsoft.com/en-us/azure/foundry/' }
const DEMO = { label: 'azure-search-openai-demo (repo in your folder)', local: '06_Cloud_and_Enterprise/repos/azure-search-openai-demo' }
const BASIC = { label: 'microsoft-foundry-basic (repo in your folder)', local: '06_Cloud_and_Enterprise/repos/microsoft-foundry-basic' }

export default lesson({
  id: 'ao-calling',
  title: 'Calling Azure OpenAI from code',
  module: 'cloud',
  topic: 'azure-openai',
  minutes: 7,
  pieces: [
    piece(
      'The four things every call needs',
      [
        P('Whatever SDK you use, a call to a cloud-hosted model needs the same four pieces of information. Getting a 404 or a 401 almost always means one of these is wrong.'),
        TABLE(
          ['Piece', 'Where it comes from', 'Typical mistake'],
          ['Endpoint', 'Your resource', 'Using the vendor\'s global URL instead of yours'],
          ['Credential', 'A key, or your identity system', 'Hard-coding a key in the repository'],
          ['Deployment name', 'The name you chose when deploying', 'Passing the public model name instead'],
          ['API version', 'Pinned in configuration', 'Leaving it unset and drifting'],
        ),
        CODE('client = AzureOpenAI(\n    azure_endpoint=os.environ["AZURE_OPENAI_ENDPOINT"],\n    api_version=os.environ["API_VERSION"],\n    azure_ad_token_provider=token_provider,     # or api_key=...\n)\n\nreply = client.chat.completions.create(\n    model=os.environ["CHAT_DEPLOYMENT"],        # the DEPLOYMENT name\n    messages=[{"role": "user", "content": question}],\n    max_tokens=400,\n)'),
        NOTE('SDK names and parameters change between versions. Check the current documentation for exact spellings; the four pieces of information are what stays the same.'),
      ],
      mc(
        'q1',
        'A call returns "deployment not found" although the model clearly exists. What is the most likely cause?',
        ['The public model name was passed where the deployment name belongs', 'The platform resolves your deployment name, not the vendor\'s model name.'],
        [
          ['The API key has expired', 'That gives an authentication error, not "not found".'],
          ['The region is too busy', 'Capacity problems give throttling errors.'],
          ['The prompt is too long', 'That gives a context-length error.'],
        ],
      ),
      { goDeeper: [FOUNDRY] },
    ),
    piece(
      'The one mistake to never make',
      [
        P('A key in source control is the single most common serious mistake in this area, and it is permanent: once pushed, the key must be considered compromised even if the commit is removed, because the history and any clones still contain it.'),
      ],
      fixbug(
        'q2',
        'This code works and should never be merged. Find the faulty line, then pick the fix.',
        [
          [0, 'ENDPOINT = "https://my-resource.<domain>/"'],
          [0, 'API_KEY = "a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6"'],
          [0, 'client = AzureOpenAI(azure_endpoint=ENDPOINT, api_key=API_KEY, api_version=VERSION)'],
        ],
        2,
        'API_KEY = os.environ["AZURE_OPENAI_API_KEY"]   # better still: use managed identity and no key at all',
        [
          ['API_KEY = "a1b2c3d4" + "e5f6a7b8c9d0e1f2a3b4c5d6"', 'Splitting the string hides it from the most naive scanner and not from anyone reading the file.'],
          ['API_KEY = base64.b64decode("YTFiMmMz").decode()', 'Encoding is not encryption: the value is still in the repository.'],
          ['ENDPOINT = os.environ["AZURE_OPENAI_ENDPOINT"]', 'Moving the endpoint to configuration is good practice, and the key is the secret.'],
        ],
        {
          lineWhy: { 1: 'The endpoint is not a secret, although it belongs in configuration too.', 3: 'Constructing the client is fine, once the credential does not come from the source.' },
          correct: 'A key in source control is compromised permanently, because it remains in the history and in every clone. Read it from the environment or a secret store, and prefer managed identity so there is no key to leak at all.',
        },
      ),
    ),
    piece(
      'Streaming, for perceived speed',
      [
        P('A long answer takes seconds to generate. **Streaming** returns tokens as they are produced, so the user sees the first words almost immediately. The total time is unchanged: what changes is **time to first token**, which is what users actually experience.'),
        CODE('stream = client.chat.completions.create(\n    model=DEPLOYMENT, messages=messages, stream=True,\n)\nfor chunk in stream:\n    if chunk.choices and chunk.choices[0].delta.content:\n        yield chunk.choices[0].delta.content'),
        P('Two consequences worth planning for: you cannot validate a structured result until the stream finishes, and your usage accounting has to read the token counts at the end of the stream rather than from a single response object.'),
      ],
      predict(
        'q3',
        'A 600-token answer generates at 40 tokens a second, with 0.5 seconds before the first token. What does this print for the time to first content, and the total time?',
        'tokens, rate, first = 600, 40, 0.5\nprint(first, round(first + tokens / rate, 1))',
        ['0.5 15.5', 'Half a second to the first word against 15.5 seconds for the whole answer. Streaming does not make it faster: it makes the wait tolerable.'],
        [
          ['15.5 15.5', 'The first token arrives long before the last.'],
          ['0.5 15.0', 'The total includes the initial half second.'],
          ['0.5 0.5', 'The whole answer still takes 15 seconds to produce.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'What to read from the response',
      [
        P('Besides the text, a response carries information your production system needs. Log it, every call: the **usage** (tokens in and out), the **finish reason**, the **model and version** actually used, and any **request id** the platform returns for support.'),
        TABLE(
          ['Field', 'Why you need it'],
          ['usage: prompt and completion tokens', 'Cost attribution'],
          ['finish reason', 'Whether the answer was truncated by the token limit'],
          ['model / version', 'Explaining behaviour changes'],
          ['request id', 'Raising a support case with evidence'],
          ['content filter results', 'Explaining why something was blocked'],
        ),
        NOTE('A truncated answer is the most commonly misdiagnosed problem in this area. If a reply stops mid-sentence, read the **finish reason** before suspecting the model or the prompt.'),
      ],
      mc(
        'q4',
        'A reply stops mid-sentence. What do you check first?',
        ['The finish reason, which will say whether the output token limit was reached', 'It distinguishes truncation from every other cause immediately.'],
        [
          ['The temperature setting', 'Temperature does not truncate output.'],
          ['The endpoint URL', 'A wrong endpoint would not return a partial answer.'],
          ['The embedding deployment', 'Unrelated to a chat completion.'],
        ],
      ),
    ),
    piece(
      'Async and concurrency',
      [
        P('Model calls are **slow and network-bound**, so a server that handles them synchronously will spend its life waiting. Use the async client, run independent calls concurrently, and **bound the concurrency** with a semaphore so you do not exceed your quota or overwhelm the service.'),
        CODE('sem = asyncio.Semaphore(8)\n\nasync def summarise(doc):\n    async with sem:\n        reply = await client.chat.completions.create(\n            model=DEPLOYMENT, messages=prompt_for(doc), max_tokens=300)\n        return reply.choices[0].message.content\n\nresults = await asyncio.gather(*[summarise(d) for d in docs])'),
      ],
      predict(
        'q5',
        'Forty documents each take 3 seconds to summarise, with a concurrency cap of 8. What does this print for the elapsed time sequentially and with the cap?',
        'docs, each, concurrency = 40, 3, 8\nprint(docs * each, docs / concurrency * each)',
        ['120 15.0', 'Two minutes sequentially against fifteen seconds with eight at a time. The token cost is identical: only the wall-clock time changes.'],
        [
          ['120 120.0', 'Running eight at a time divides the elapsed time.'],
          ['3 15.0', 'The sequential total is forty documents at three seconds.'],
          ['15.0 120.0', 'The values are reversed.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'A production-shaped client',
      [
        P('Putting it together, the wrapper worth writing once and reusing. It gives every call in your system the same timeouts, retries, logging and limits, which is far better than each feature inventing its own.'),
        FLOW(['One client wrapper'], ['Timeouts and bounded retries'], ['Usage and version logging'], ['Concurrency limit'], ['Used by every feature']),
        TABLE(
          ['The wrapper owns', 'Why'],
          ['Credential acquisition and refresh', 'One place to change from keys to identity'],
          ['Timeouts and retry policy', 'Consistent behaviour under load'],
          ['Usage, latency and version logging', 'Cost attribution and debugging'],
          ['Concurrency limiting', 'Staying inside quota'],
          ['Error translation', 'Features see meaningful errors, not raw HTTP'],
        ),
      ],
      mc(
        'q6',
        'Why wrap the SDK in your own small client rather than calling it directly from each feature?',
        ['Every call then shares the same timeouts, retries, logging, concurrency limits and credential handling, with one place to change them', 'Consistency and a single point of change.'],
        [
          ['It makes the model respond faster', 'Latency is unchanged.'],
          ['SDKs cannot be called from more than one place', 'They can: the wrapper is for consistency.'],
          ['It avoids needing an endpoint', 'The endpoint is still required.'],
        ],
      ),
      { goDeeper: [DEMO, BASIC] },
    ),
  ],
  summary: [
    'Every call needs four things: your endpoint, a credential, the deployment name you chose, and a pinned API version. Most 401 and 404 errors are one of these.',
    'Never put a key in source control: it is permanently compromised. Read credentials from the environment or, better, use managed identity.',
    'Streaming improves time to first token, not total time, and complicates validation and usage accounting.',
    'Log usage, finish reason, model version and request id, use async with bounded concurrency, and wrap the SDK once so every call shares timeouts, retries, logging and limits.',
  ],
  goDeeper: [FOUNDRY, DEMO, BASIC],
})
