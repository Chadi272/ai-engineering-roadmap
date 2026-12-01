import { CODE, FLOW, NOTE, P, TABLE, arrange, lesson, mc, piece, predict } from '../kit.js'

const REACT = { label: 'Yao et al. 2022: ReAct, Synergizing Reasoning and Acting (PDF in your folder)', local: '05_AI_Agents_and_MCP/pdfs/Yao_2022_ReAct.pdf' }
const ANTHROPIC = { label: 'Anthropic: Building Effective Agents', url: 'https://www.anthropic.com/research/building-effective-agents' }
const LANGGRAPH = { label: 'LangGraph (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/langgraph' }

export default lesson({
  id: 'ag-react',
  title: 'The ReAct loop',
  module: 'agents',
  topic: 'agentic-ai',
  minutes: 7,
  pieces: [
    piece(
      'Reasoning and acting, interleaved',
      [
        P('**ReAct** is the pattern almost every agent uses, named for **Rea**soning and **Act**ing. Its insight is that the two should **alternate**. A model that only reasons has no facts to reason about. A model that only acts cannot plan or recover. Interleaving them means each observation informs the next thought, and each thought chooses the next action.'),
        FLOW(['Thought', 'what do I know, what next?'], ['Action', 'call a tool'], ['Observation', 'the tool result'], ['Thought', 'and so on']),
        CODE('Thought: I need the customer\'s plan before I can answer about limits.\nAction: get_customer(id="4417")\nObservation: {"plan": "basic", "seats": 3}\nThought: The basic plan\'s seat limit is in the pricing document.\nAction: search_docs(query="basic plan seat limit")\nObservation: "Basic includes up to 5 seats."\nThought: I can answer now.\nAnswer: Your basic plan allows up to 5 seats, and you are using 3.'),
      ],
      mc(
        'q1',
        'What does the "Re" and "Act" in ReAct refer to?',
        ['Reasoning and acting, alternating so that each observation informs the next thought and each thought chooses the next action', 'The interleaving is the whole idea.'],
        [
          ['Reacting quickly to the user', 'It is not about speed.'],
          ['Retrieval and action', 'Retrieval is one possible tool, not the pattern\'s name.'],
          ['Recursion and activation', 'Not what the paper describes.'],
        ],
      ),
      { goDeeper: [REACT] },
    ),
    piece(
      'Why interleaving beats either alone',
      [
        P('The original paper showed this on knowledge tasks. **Reasoning alone** (chain of thought) hallucinates facts, because it has no way to check anything. **Acting alone** retrieves things but cannot work out what to retrieve next, or recover when a search comes back empty. Interleaved, the reasoning decides what to look up, and the observations keep the reasoning honest.'),
        TABLE(
          ['Approach', 'Typical failure'],
          ['Reasoning only', 'A confident chain of thought built on invented facts'],
          ['Acting only', 'Repeats a failing search, with no idea how to rephrase'],
          ['ReAct', 'Reasoning stays grounded in observations, and recovers from dead ends'],
        ),
      ],
      mc(
        'q2',
        'A search tool returns nothing. What does interleaved reasoning let the agent do that acting alone could not?',
        ['Notice the empty result, reason about why, and choose a different query or tool', 'Reasoning between actions is what makes recovery possible.'],
        [
          ['Nothing: an empty result always ends the task', 'A good agent treats it as information and tries something else.'],
          ['Invent the answer, which is an improvement', 'That is the failure ReAct is designed to avoid.'],
          ['Call the same tool with the same arguments until it works', 'That is the loop that burns budget without progress.'],
        ],
      ),
    ),
    piece(
      'How it looks in code today',
      [
        P('The paper used a **text format**, parsing "Thought:" and "Action:" out of the model\'s output. Modern APIs give you this natively: the model returns **structured tool calls**, so you no longer parse free text. The structure is identical.'),
        TABLE(
          ['ReAct paper', 'Modern API'],
          ['"Action: search[query]" as text to parse', 'A tool call object with a name and typed arguments'],
          ['"Observation: ..." appended as text', 'A tool result message with the call id'],
          ['"Thought: ..." in the output', 'Ordinary text, or a reasoning block, alongside the calls'],
        ),
        NOTE('Writing your own "Thought/Action" text parser today is almost always a mistake. Native tool calling is more reliable, and the next topic covers it in detail.'),
      ],
      arrange(
        'q3',
        'Put one iteration of a modern ReAct loop in order.',
        [
          [0, 'Send the message history and tool definitions to the model'],
          [0, 'The model returns text and one or more tool calls'],
          [0, 'Your code runs each requested tool'],
          [0, 'Append each tool result to the history, tagged with its call id'],
          [0, 'Loop again, unless the model answered without calling a tool'],
        ],
        {
          solution: 'Send history and tools, receive tool calls, run them, append results, loop',
          correct: 'Yes. The call id is what ties a result back to the request that asked for it, which matters when several tools are called at once.',
          wrong: 'The model must be called before it can request a tool, and a tool must run before its result can be appended.',
        },
      ),
    ),
    piece(
      'The history grows, and so does the bill',
      [
        P('One consequence of the loop deserves attention: **the entire history is resent on every step**. Each tool result adds tokens, and those tokens are paid for again on every subsequent step. A long agent run is quadratic in cost, which is why big tool outputs are so dangerous.'),
      ],
      predict(
        'q4',
        'The prompt starts at 500 tokens and each step adds 300. What does this print for the total input tokens billed across 6 steps?',
        'total = 0\nsize = 500\nfor step in range(6):\n    total += size\n    size += 300\nprint(total)',
        ['7500', 'The steps bill 500, 800, 1100, 1400, 1700 and 2000 tokens, which is 7,500 in total, not 2,000. Growth compounds because the history is resent each time.'],
        [
          ['2000', 'That is the size of the final prompt, not the total billed across all steps.'],
          ['1800', 'That is six steps of 300 tokens, ignoring the resent history.'],
          ['3000', 'Each step bills the whole accumulated history.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Keeping observations small',
      [
        P('Given that, the single highest-value habit in agent engineering is making tool results **small and informative**. Return the field that was asked for, not the whole record. Truncate long documents and say you truncated. Summarise large results before they enter the history. Return structured, compact data rather than prose.'),
        TABLE(
          ['Bad observation', 'Better observation'],
          ['The full 40 KB JSON of a customer record', '{"plan": "basic", "seats": 3, "status": "active"}'],
          ['An entire 30-page document', 'The three relevant paragraphs, with a note that it was trimmed'],
          ['A 5,000-row query result', 'The first 20 rows plus the total count'],
          ['A full stack trace of 300 lines', 'The exception type, message and the top 5 frames'],
        ),
      ],
      mc(
        'q5',
        'Why does returning a 40 KB tool result hurt an agent more than it would hurt a single chatbot reply?',
        ['It stays in the history and is resent on every later step, so it is paid for repeatedly and crowds out room for reasoning', 'In a loop, a large observation is a recurring cost, not a one-off.'],
        [
          ['Large results make the tool slower', 'The tool\'s own speed is a separate matter.'],
          ['The model cannot read JSON', 'It reads JSON perfectly well.'],
          ['It has no effect, since only the last message matters', 'The whole history is sent on every step.'],
        ],
      ),
    ),
    piece(
      'Stopping',
      [
        P('Finally, the loop needs to end. Build in **all** of these, not just one: a **step cap**, a **token or cost cap**, a **wall-clock timeout**, a **no-progress detector** (the same tool and arguments twice in a row, or no new information for several steps), and an explicit way for the model to **declare it is finished**. When a limit is reached, return what has been learned so far, honestly labelled as incomplete, rather than nothing.'),
        CODE('if step >= MAX_STEPS or spend >= MAX_SPEND or elapsed >= TIMEOUT:\n    return partial_result(messages, reason="limit reached")'),
      ],
      mc(
        'q6',
        'Your agent hits its step limit halfway through a task. What should it return?',
        ['What it has established so far, clearly marked as incomplete, with the reason it stopped', 'A partial, honest result is useful and debuggable. Silence is neither.'],
        [
          ['Nothing at all', 'That wastes the work done and tells the user nothing.'],
          ['A confident final answer invented from what it has', 'Presenting a guess as a conclusion is the worst outcome.'],
          ['An automatic restart with a doubled limit', 'That doubles the cost without any new information, and should be a human decision.'],
        ],
      ),
    ),
  ],
  summary: [
    'ReAct alternates reasoning and acting: each thought chooses an action, and each observation informs the next thought.',
    'Interleaving beats reasoning alone (which hallucinates) and acting alone (which cannot recover or plan).',
    'Modern APIs give this natively through structured tool calls, so do not parse "Thought/Action" text yourself.',
    'The history is resent every step, so cost compounds. Keep observations small, and enforce step, cost and time limits with an honest partial result when they are hit.',
  ],
  goDeeper: [REACT, ANTHROPIC, LANGGRAPH],
})
