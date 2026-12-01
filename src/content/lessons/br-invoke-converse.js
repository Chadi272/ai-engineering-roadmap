import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const BEDROCK = { label: 'Amazon Bedrock documentation', url: 'https://docs.aws.amazon.com/bedrock/' }
const SAMPLES = { label: 'amazon-bedrock-samples (repo in your folder)', local: '06_Cloud_and_Enterprise/repos/amazon-bedrock-samples' }

export default lesson({
  id: 'br-invoke-converse',
  title: 'The Invoke and Converse APIs',
  module: 'cloud',
  topic: 'bedrock',
  minutes: 7,
  pieces: [
    piece(
      'Two ways in, and why there are two',
      [
        P('Bedrock offers two ways to call a model, and the difference explains a lot of confusing sample code. **InvokeModel** passes a **provider-specific body** straight through: whatever shape that model\'s own API expects. **Converse** provides a **unified message format** that works across providers, so the same code can call different models.'),
        TABLE(
          ['', 'InvokeModel', 'Converse'],
          ['Request shape', 'Provider-specific JSON body', 'One unified messages format'],
          ['Switching model', 'Rewrite the body', 'Change the model id'],
          ['Tool use', 'Provider-specific', 'Unified tool configuration'],
          ['Access to unusual features', 'Everything the provider exposes', 'The common subset, plus pass-through fields'],
          ['Use for', 'A provider-specific feature you need', 'Almost everything else'],
        ),
        NOTE('Prefer **Converse** unless you need something it does not expose. Code written against InvokeModel is quietly coupled to one provider\'s body format, which defeats much of the point of a multi-provider service.'),
      ],
      mc(
        'q1',
        'Why is Converse usually the better default?',
        ['It gives one unified request format across providers, so changing model is changing an id rather than rewriting the request body', 'Portability is the main benefit of the service.'],
        [
          ['It is the only one that supports streaming', 'Both support streaming.'],
          ['It is free, while InvokeModel is billed', 'Both are billed per token.'],
          ['It produces better answers', 'The model is the same.'],
        ],
      ),
      { goDeeper: [BEDROCK] },
    ),
    piece(
      'A Converse call',
      [
        P('The structure will look familiar: a model id, a list of role-tagged messages, an optional system prompt, and inference configuration. The main thing to notice is that **content is a list of blocks**, not a bare string, which is what lets the same format carry text, images, documents and tool results.'),
        CODE('import boto3\n\nclient = boto3.client("bedrock-runtime", region_name=REGION)\n\nreply = client.converse(\n    modelId=MODEL_ID,\n    system=[{"text": "You are a concise assistant."}],\n    messages=[{"role": "user", "content": [{"text": "What is an overdraft?"}]}],\n    inferenceConfig={"maxTokens": 400, "temperature": 0.2},\n)\nprint(reply["output"]["message"]["content"][0]["text"])'),
        P('Authentication is **IAM**: the SDK resolves credentials from the environment, an instance role or a task role. There is no API key to manage, which is the same advantage you saw with managed identity in the previous topic.'),
      ],
      mc(
        'q2',
        'Why is message content a list of blocks rather than a plain string?',
        ['So the same format can carry text, images, documents and tool results in one message', 'Blocks make the format extensible across modalities and tools.'],
        [
          ['To make requests larger', 'Size is not the purpose.'],
          ['Because strings are not allowed in JSON', 'They are: the structure is a design choice.'],
          ['To support more than one user per message', 'Roles handle that, not content blocks.'],
        ],
      ),
    ),
    piece(
      'Tool use, unified',
      [
        P('Converse also unifies **tool calling**: you pass a tool configuration with names, descriptions and JSON schemas, and when the model wants a tool the response contains a tool-use block with a **use id**. You run the tool and send back a **tool-result block carrying that same id**, exactly the pattern from the tool-calling topic.'),
        FLOW(['converse with toolConfig'], ['stopReason: tool_use'], ['Run the tool yourself'], ['Send a toolResult with the matching id'], ['Model continues']),
        CODE('toolConfig = {"tools": [{"toolSpec": {\n    "name": "get_order",\n    "description": "Return one order by id. Ids look like \'A-1234\'.",\n    "inputSchema": {"json": {"type": "object",\n        "properties": {"order_id": {"type": "string"}},\n        "required": ["order_id"]}}}}]}'),
      ],
      mc(
        'q3',
        'The response has a stop reason indicating tool use. What must your code do next?',
        ['Run the requested tool and send back a tool-result block carrying the same use id, then continue the conversation', 'The id is what pairs the result with the request.'],
        [
          ['Nothing: Bedrock runs the tool for you', 'Your code always executes the tool.'],
          ['Start a new conversation with the result as a user message', 'The result belongs in the same conversation, tagged with its id.'],
          ['Return the tool-use block to the user', 'It is an internal step, not an answer.'],
        ],
      ),
    ),
    piece(
      'The id-matching bug, again',
      [
        P('Because the pattern is the same as in the tool-calling topic, so is the most common bug: returning a result without its matching id, or in a shape the API does not expect. The symptom is a validation error, or a model that appears to ignore the result.'),
      ],
      fixbug(
        'q4',
        'After running the tool, the next call fails validation. Find the faulty line, then pick the fix.',
        [
          [0, 'use = find_tool_use(reply)                     # has .toolUseId and .input'],
          [0, 'result = run_tool(use["name"], use["input"])'],
          [0, 'messages.append({"role": "user", "content": [{"text": str(result)}]})'],
          [0, 'reply = client.converse(modelId=MODEL_ID, messages=messages, toolConfig=toolConfig)'],
        ],
        3,
        'messages.append({"role": "user", "content": [{"toolResult": {"toolUseId": use["toolUseId"], "content": [{"json": result}]}}]})',
        [
          ['messages.append({"role": "assistant", "content": [{"text": str(result)}]})', 'The wrong role, and still no tool-result block or id.'],
          ['messages.append({"role": "user", "content": [{"json": result}]})', 'The data is structured, and it is still not a tool result tied to the use id.'],
          ['messages = [{"role": "user", "content": [{"text": str(result)}]}]', 'Replacing the history discards the conversation and the tool-use turn.'],
        ],
        {
          lineWhy: { 1: 'Finding the tool-use block is correct.', 2: 'Running the tool is your job, and correct here.', 4: 'Calling converse again with the tool configuration is correct.' },
          correct: 'A tool result must be sent as a tool-result block carrying the same tool-use id, not as plain text. Without the id the API cannot pair the answer with the request, which is why it fails validation.',
        },
      ),
    ),
    piece(
      'Streaming and token accounting',
      [
        P('Both APIs have a **streaming** variant. As in the previous topic, streaming improves **time to first token** rather than total time, and it changes how you read usage: the token counts arrive in the final metadata event rather than in a single response object. Log them anyway, because cost attribution depends on it.'),
        CODE('stream = client.converse_stream(modelId=MODEL_ID, messages=messages)\nfor event in stream["stream"]:\n    if "contentBlockDelta" in event:\n        yield event["contentBlockDelta"]["delta"]["text"]\n    elif "metadata" in event:\n        log.usage(event["metadata"]["usage"])      # tokens arrive at the end'),
      ],
      predict(
        'q5',
        'A streamed response reports 2,400 input and 350 output tokens, at $3 and $15 per million. What does this print for the request cost?',
        'print(round(2400 * 3 / 1e6 + 350 * 15 / 1e6, 5))',
        ['0.01245', 'About 1.2 cents, which you only know because the usage was logged from the final stream event. Streaming without usage logging loses cost attribution entirely.'],
        [
          ['0.0072', 'That counts only the input tokens.'],
          ['0.00525', 'That counts only the output tokens.'],
          ['0.0165', 'Recompute: 2,400 input tokens at $3 per million is $0.0072.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Errors you will meet',
      [
        P('The errors are the familiar cloud set, with Bedrock-specific names. Handling them properly is the difference between a prototype and a service.'),
        TABLE(
          ['Error', 'Meaning', 'Response'],
          ['AccessDeniedException', 'Model access not enabled, or IAM lacks the action', 'Fix configuration; do not retry'],
          ['ValidationException', 'Malformed request, bad model id, or a bad tool result', 'Fix the code; do not retry'],
          ['ThrottlingException', 'Over your rate limit', 'Retry with exponential backoff and jitter'],
          ['ModelTimeoutException / service errors', 'Transient', 'Retry a bounded number of times'],
          ['Guardrail intervention', 'Your guardrail blocked the content', 'Handle as a product event, not an error'],
        ),
        NOTE('The boto3 SDK has built-in retry behaviour that you can configure. Set it deliberately rather than relying on the default, and make sure your own retry loop does not multiply with it.'),
      ],
      mc(
        'q6',
        'Which of these should your code never retry automatically?',
        ['A validation exception, because the request itself is malformed and will fail identically every time', 'Retrying a malformed request wastes calls and hides the bug.'],
        [
          ['A throttling exception', 'That is exactly what should be retried with backoff.'],
          ['A transient service error', 'Worth a bounded retry.'],
          ['A model timeout', 'Worth a bounded retry.'],
        ],
      ),
      { goDeeper: [SAMPLES] },
    ),
  ],
  summary: [
    'InvokeModel passes a provider-specific body; Converse gives one unified message format across providers, and is the better default.',
    'A Converse request has a model id, role-tagged messages whose content is a list of blocks, an optional system prompt and inference configuration, authenticated with IAM.',
    'Tool use is unified: a tool-use block with an id, which your code answers with a tool-result block carrying the same id.',
    'Streaming improves time to first token and moves usage into a final metadata event. Retry throttling and transient errors with backoff, and never retry validation or access errors.',
  ],
  goDeeper: [BEDROCK, SAMPLES],
})
