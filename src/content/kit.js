// Authoring helpers. They only build plain data, so lessons stay short and the app and the checker read the same thing.
// Answer positions are shuffled deterministically (same lesson, same order every time).
const strip = (s) => s.replace(/\s+/g, '')
const hash = (s) => {
  let h = 2166136261
  for (const c of s) {
    h ^= c.charCodeAt(0)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
function order(n, seed) {
  const idx = [...Array(n).keys()]
  let s = seed || 1
  for (let i = n - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    const j = s % (i + 1)
    ;[idx[i], idx[j]] = [idx[j], idx[i]]
  }
  return idx
}

/* ----- teaching blocks ----- */
export const P = (text) => ({ t: 'p', text })
export const CODE = (code) => ({ t: 'code', code })
export const NOTE = (text) => ({ t: 'callout', text })
export const LIST = (...items) => ({ t: 'list', items })
export const TABLE = (head, ...rows) => ({ t: 'table', head, rows })
export const FLOW = (...steps) => ({ t: 'flow', steps: steps.map((s) => (Array.isArray(s) ? { title: s[0], sub: s[1] } : { title: s })) })
export const DIAGRAM = (name) => ({ t: 'diagram', name })

/* ----- exercises ----- */
// Multiple choice. right = [text, explanation]; wrongs = [[text, why it is wrong], ...]
export function mc(id, prompt, right, wrongs, opt = {}) {
  const all = [{ text: right[0], why: right[1], ok: true }, ...wrongs.map(([text, why]) => ({ text, why }))]
  const shuffled = order(all.length, hash(id + prompt)).map((i) => all[i])
  const ids = 'abcdef'
  const wrong = {}
  shuffled.forEach((o, i) => {
    if (!o.ok) wrong[ids[i]] = o.why
  })
  return {
    id,
    type: 'choice',
    ...(opt.kind ? { kind: opt.kind } : {}),
    ...(opt.mono ? { mono: true } : {}),
    ...(opt.code ? { code: opt.code } : {}),
    ...(opt.verify ? { verify: opt.verify } : {}),
    prompt,
    options: shuffled.map((o, i) => ({ id: ids[i], text: o.text })),
    answer: ids[shuffled.findIndex((o) => o.ok)],
    explain: { correct: right[1], wrong, wrongDefault: opt.hint || 'Re-read the explanation above, then try another option.' },
  }
}

// "What does this print?" Options are code-like. verify = Python source whose output must equal the right answer.
export function predict(id, prompt, code, right, wrongs, opt = {}) {
  // opt.py: true = run `code` as shown; expect defaults to the right answer's text (override for multi-line output)
  const verify = opt.py ? [{ py: opt.py === true ? code : opt.py, expect: opt.expect ?? right[0] }] : undefined
  return mc(id, prompt, right, wrongs, { kind: 'predict', mono: true, code, verify, hint: opt.hint })
}

export const blank = (id, prompt, code, accept, correct, wrongDefault, extra = {}) => ({
  id,
  type: 'blank',
  prompt,
  code,
  accept,
  solution: accept[0],
  ...extra,
  explain: { correct, wrongDefault },
})

// Short typed answer. accept: canonical answers WITH normal spacing; whitespace is ignored when matching.
export function snippet(id, prompt, o) {
  return {
    id,
    type: 'snippet',
    prompt,
    placeholder: o.placeholder || '',
    accept: o.accept.map(strip),
    solution: o.accept[0],
    ...(o.hint ? { hint: o.hint } : {}),
    ...(o.near ? { nearMiss: o.near.map(([match, text]) => ({ match, text })) } : {}),
    ...(o.verify ? { verify: o.verify } : {}),
    explain: { correct: o.correct, wrongDefault: o.wrong },
  }
}

// Tap lines into order. lines = [[indent, text], ...] in the correct order. alt = other valid orders (1-based indexes).
export function arrange(id, prompt, lines, o) {
  const ids = lines.map((_, i) => `l${i + 1}`)
  let shuffle = order(lines.length, hash(id + prompt)).map((i) => ids[i])
  if (shuffle.join() === ids.join()) shuffle = [...shuffle.slice(1), shuffle[0]]
  return {
    id,
    type: 'arrange',
    prompt,
    lines: lines.map(([indent, text], i) => ({ id: ids[i], text, indent })),
    shuffle,
    solutions: [ids, ...(o.alt || []).map((a) => a.map((n) => `l${n}`))],
    solution: o.solution || 'see the explanation',
    ...(o.verify ? { verify: o.verify } : {}),
    explain: { correct: o.correct, wrongDefault: o.wrong },
  }
}

// Find the buggy line, then the fix. buggy is the 1-based line number. wrongs = [[text, why], ...]
export function fixbug(id, prompt, lines, buggy, fix, wrongs, o) {
  const ids = lines.map((_, i) => `l${i + 1}`)
  const all = [{ text: fix, ok: true }, ...wrongs.map(([text, why]) => ({ text, why }))]
  const shuffled = order(all.length, hash(id + prompt)).map((i) => all[i])
  const wrong = {}
  shuffled.forEach((f, i) => {
    if (!f.ok) wrong[`f${i + 1}`] = f.why
  })
  const wrongLine = {}
  lines.forEach((_, i) => {
    if (i + 1 !== buggy && o.lineWhy?.[i + 1]) wrongLine[`l${i + 1}`] = o.lineWhy[i + 1]
  })
  return {
    id,
    type: 'fixbug',
    prompt,
    lines: lines.map(([indent, text], i) => ({ id: ids[i], text, indent })),
    buggy: ids[buggy - 1],
    fixes: shuffled.map((f, i) => ({ id: `f${i + 1}`, text: f.text })),
    answer: `f${shuffled.findIndex((f) => f.ok) + 1}`,
    solution: fix,
    ...(o.verify ? { verify: o.verify } : {}),
    explain: {
      wrongLine,
      wrongLineDefault: o.lineDefault || 'That line is fine. Look for the line that does something different from what the goal says.',
      wrong,
      wrongDefault: o.wrongDefault || 'That change does not fix the problem. Re-read what the code is meant to do.',
      correct: o.correct,
    },
  }
}

/* ----- structure ----- */
export const piece = (title, blocks, exercise, extra = {}) => ({ teach: { title, blocks, ...extra }, exercise })
export const lesson = (d) => ({ minutes: 6, ...d })

// Python prefix for `verify` entries that run real Git in a throwaway repo (ignores the user's own Git config).
// Use: py: GITPY + 'w("a.txt","x"); g("add","a.txt"); print(g("status","--short"))'
export const GITPY = `import subprocess, tempfile, os
d = tempfile.mkdtemp()
env = {**os.environ, 'GIT_AUTHOR_NAME': 't', 'GIT_AUTHOR_EMAIL': 't@t', 'GIT_COMMITTER_NAME': 't', 'GIT_COMMITTER_EMAIL': 't@t', 'GIT_CONFIG_GLOBAL': os.devnull, 'GIT_CONFIG_SYSTEM': os.devnull}
def g(*a, cwd=None):
    return subprocess.run(['git', *a], cwd=cwd or d, capture_output=True, text=True, env=env).stdout.strip()
def w(name, text):
    open(os.path.join(d, name), 'w').write(text)
def log(*a):
    return '\\n'.join(s for s in g('log', '--format=%s', *a).split('\\n') if s != 'init')
def commit(msg):
    g('commit', '--allow-empty', '-m', msg)
g('init', '-b', 'main')
g('commit', '--allow-empty', '-m', 'init')
`
