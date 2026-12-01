import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const ANTHROPIC = { label: 'Anthropic: Building Effective Agents', url: 'https://www.anthropic.com/research/building-effective-agents' }
const LANGGRAPH = { label: 'LangGraph: human-in-the-loop (repo in your folder)', local: '05_AI_Agents_and_MCP/repos/langgraph' }
const NIST = { label: 'NIST AI Risk Management Framework', url: 'https://www.nist.gov/itl/ai-risk-management-framework' }

export default lesson({
  id: 'wf-human-in-loop',
  title: 'Human-in-the-loop approvals',
  module: 'agents',
  topic: 'workflow-automation',
  minutes: 7,
  pieces: [
    piece(
      'Decide what needs a person',
      [
        P('Automation does not have to be all or nothing. The useful question is not "can the model do this?" but **"what happens if it is wrong, and can we undo it?"**. Two properties decide where a person belongs: **reversibility** and **cost of error**.'),
        TABLE(
          ['Reversible?', 'Cost of error', 'Design'],
          ['Yes', 'Low', 'Fully automatic (create a draft, add an internal note)'],
          ['Yes', 'High', 'Automatic, with an alert and an easy undo'],
          ['No', 'Low', 'Automatic, logged (post an internal status)'],
          ['No', 'High', 'Human approval required (send to a customer, pay, delete)'],
        ),
        NOTE('Notice that "the model is usually right" does not appear in the table. A 99% accurate step that sends money is still a step that needs approval.'),
      ],
      mc(
        'q1',
        'Which pair of properties should decide whether a step needs human approval?',
        ['Whether the action is reversible, and how costly a mistake would be', 'Those two determine the consequence of being wrong.'],
        [
          ['How accurate the model is, and how fast', 'Accuracy does not make an irreversible mistake acceptable.'],
          ['How many tokens the step uses', 'Cost of tokens is unrelated to risk.'],
          ['Whether the step uses a tool', 'Many tool steps are harmless reads.'],
        ],
      ),
      { goDeeper: [ANTHROPIC, NIST] },
    ),
    piece(
      'Three shapes of human involvement',
      [
        P('"Human in the loop" covers three quite different designs, and choosing the right one matters more than the label.'),
        TABLE(
          ['Shape', 'How it works', 'Suits'],
          ['Approve before acting', 'The workflow pauses and waits for a decision', 'Irreversible, high-cost actions'],
          ['Act, then review', 'The action happens and a person reviews a sample afterwards', 'Reversible actions at volume'],
          ['Escalate on uncertainty', 'Automatic when confident, to a person when not', 'High volume with a long tail of hard cases'],
        ),
        FLOW(['Confident and low risk', 'act automatically'], ['Uncertain', 'escalate to a person'], ['High risk', 'always approve first']),
      ],
      mc(
        'q2',
        'You classify 20,000 messages a day, and about 4% are genuinely ambiguous. Which shape fits?',
        ['Escalate on uncertainty: automate the confident 96% and send the ambiguous ones to a person', 'It keeps the volume automated while giving the hard cases proper attention.'],
        [
          ['Approve every one of the 20,000 before acting', 'That removes the benefit of automating at all.'],
          ['Act on all of them with no review', 'The ambiguous 800 a day would be handled badly and invisibly.'],
          ['Stop automating classification', 'The confident majority is exactly what automation is for.'],
        ],
      ),
    ),
    piece(
      'Make the approval easy to decide',
      [
        P('An approval queue is only useful if a person can decide **quickly and correctly**. That means showing the decision, not the machinery. A reviewer needs: the proposed action in plain words, the **evidence** it rests on, what it will change, the model\'s uncertainty if you have it, and one-click approve, edit or reject.'),
        CODE('Proposed: send this reply to ana@example.com (ticket T-4417)\nBecause: order 8821 shipped 3 Oct; courier shows "delivered 5 Oct"\nEffect: an email leaves the system; the ticket is marked answered\nConfidence: medium (address on file differs from the order address)\n\n[ Approve ]  [ Edit and send ]  [ Reject ]'),
        NOTE('"Edit and send" is the most valuable button you can build. It resolves the case **and** produces a preference pair showing exactly what the model got wrong.'),
      ],
      mc(
        'q3',
        'Why is an "edit and send" option more valuable than a plain approve-or-reject pair?',
        ['It resolves the case and captures precisely what was wrong, as a before-and-after pair you can use to improve prompts or fine-tune', 'The edit is a free, highly specific training signal.'],
        [
          ['It is faster to click', 'Speed is not the main benefit.'],
          ['It removes the need for a reject option', 'Reject is still needed for wholly wrong proposals.'],
          ['It lets the reviewer skip reading the evidence', 'They should still read it.'],
        ],
      ),
    ),
    piece(
      'Pausing without holding the process',
      [
        P('An approval may take minutes or days, so **never block a running process waiting for it**. Persist the workflow state, put the pending item in a queue, and resume when the decision arrives. This is the durable-execution idea from the state-graph lesson, and the next lesson goes deeper.'),
        FLOW(['Workflow reaches the action'], ['State persisted, item queued'], ['Process ends, nothing held open'], ['Decision arrives hours later'], ['Workflow resumed from the checkpoint']),
        CODE('# at the gate\nsave_state(run_id, state)\nqueue_approval(run_id, proposal)\nreturn "awaiting approval"\n\n# when the decision arrives\nstate = load_state(run_id)\nstate["approval"] = decision\nresume(run_id, state)'),
      ],
      mc(
        'q4',
        'Why persist the state and return, rather than keeping the process alive while waiting for an approval?',
        ['Waits can last days, and a held process is lost to any restart or deployment, while persisted state resumes cleanly', 'Durability turns a long wait into a non-event.'],
        [
          ['It makes the approval arrive sooner', 'The person decides when they decide.'],
          ['Held processes are not allowed in Python', 'They are allowed, and fragile.'],
          ['It avoids needing a queue', 'A queue is part of the design.'],
        ],
      ),
      { goDeeper: [LANGGRAPH] },
    ),
    piece(
      'Beware of rubber-stamping',
      [
        P('The failure mode of approval queues is **not** too few approvals: it is a reviewer approving everything without reading, because almost all of it is fine. Then the gate exists on paper only. Guard against it: keep the queue small by automating what is genuinely safe, make the evidence easy to scan, track the **rejection and edit rate**, and if that rate falls to nearly zero, either the step should be automated or the reviews are not real.'),
      ],
      predict(
        'q5',
        'A queue shows 420 items a week, of which 6 are edited or rejected. What does this print for the intervention rate as a percentage?',
        'items, changed = 420, 6\nprint(round(changed / items * 100, 2))',
        ['1.43', 'An intervention rate of 1.4% suggests either that the step is safe enough to automate with sampled review, or that reviewers are rubber-stamping. Either way, 420 reviews a week are buying very little.'],
        [
          ['6.0', 'That is the count of interventions, not the rate.'],
          ['98.57', 'That is the approval rate.'],
          ['0.14', 'That is the fraction before multiplying by 100.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Record the decision, and move the line with evidence',
      [
        P('Every approval decision is data. Log **who** decided, **when**, **what** they saw, and **what they changed**, both for audit and for improvement. Then use the accumulated record to move the automation line **deliberately**: a step with a very low intervention rate over thousands of cases is a candidate for automation with sampled review, and one with a high rate needs its prompt, tools or evidence improved before it is trusted further.'),
        TABLE(
          ['Evidence', 'Decision'],
          ['Thousands of cases, under 1% edited', 'Automate, with sampled review and an alert'],
          ['10% edited, with a consistent pattern', 'Fix the prompt or add the missing data, then re-measure'],
          ['Edits are scattered and case-specific', 'Keep the human gate: the task needs judgement'],
          ['Rejections cluster on one input type', 'Route that type to a human, automate the rest'],
        ),
        NOTE('Autonomy should be **earned by measurement and recorded**. A decision to automate that is based on a few good weeks, with no numbers, is the one that produces an incident.'),
      ],
      mc(
        'q6',
        'Rejections cluster almost entirely on one category of input. What is the best response?',
        ['Route that category to a human and automate the rest, since the problem is specific rather than general', 'Targeted routing keeps the benefit of automation where it works.'],
        [
          ['Keep every category gated behind approval', 'That holds back the categories that work well.'],
          ['Automate everything, since most categories are fine', 'The problem category would then fail unsupervised.'],
          ['Remove the rejection option', 'That hides the signal rather than acting on it.'],
        ],
      ),
    ),
  ],
  summary: [
    'Decide where a person belongs from reversibility and cost of error, not from how accurate the model seems.',
    'Three shapes: approve before acting (irreversible and costly), act then review a sample (reversible at volume), and escalate on uncertainty (high volume with hard cases).',
    'Show the proposed action, its evidence, its effect and its uncertainty, with approve, edit and reject, because edits are a precise improvement signal.',
    'Persist state and resume rather than holding a process, watch the intervention rate for rubber-stamping, log every decision, and move the automation line on recorded evidence.',
  ],
  goDeeper: [ANTHROPIC, LANGGRAPH, NIST],
})
