// Turns a prompt into counts. Everything here matches against fixed lists in this file, so the
// words, names and secrets in a prompt can never reach the page. Only the numbers do.

export const PHRASES = {
  please: /\b(please|pls|plz)\b/g,
  'thank you': /\b(thanks|thank you|thankyou|thx|ty)\b/g,
  sorry: /\b(sorry|my bad|apologies)\b/g,
  'make sure': /\bmake sure\b/g,
  properly: /\b(proper|properly)\b/g,
  'better': /\b(better|improve[ds]?|improving)\b/g,
  'not working': /\b(not working|doesn'?t work|isn'?t working|still broken|didn'?t work)\b/g,
  'try again': /\b(try again|retry|once more|redo)\b/g,
  why: /\bwhy\b/g,
  wait: /\b(wait|hold on|stop)\b/g,
  'are you sure': /\b(are you sure|you sure)\b/g,
  okay: /\b(ok|okay|alright)\b/g,
  perfect: /\b(perfect|amazing|awesome|love it|nice|great|looks good)\b/g,
  quickly: /\b(quick|quickly|asap|hurry|fast)\b/g,
  actually: /\bactually\b/g,
  'one more thing': /\b(one more thing|one last thing|also)\b/g,
  haha: /\b(ha(ha)+|lol|lmao|hehe)\b/g,
  hello: /\b(hi|hey|hello|good morning)\b/g,
};

export const KINDS = {
  design: /\b(design|ui|ux|colou?rs?|fonts?|layout|spacing|css|logo|styles?|styling|responsive|animations?|images?|icons?|mobile)\b/g,
  fix: /\b(fix|fixed|bugs?|errors?|broken|crash(es|ed)?|fail(s|ed|ing)?|issues?|wrong|not working|doesn'?t work|debug)\b/g,
  build: /\b(build|create|implement|add|make|generate|new|feature|scaffold|set ?up|install)\b/g,
  write: /\b(write|rewrite|readme|emails?|messages?|docs?|document|letter|posts?|captions?|translate|draft|wording|copy)\b/g,
  explore: /\b(research|find|search|compare|explain|what is|what are|how does|how do|look into|learn|understand|analy[sz]e)\b/g,
  ship: /\b(deploy|push|commit|merge|release|publish|live|domain|launch|production|pull request)\b/g,
  plan: /\b(plan|ideas?|strategy|next steps?|roadmap|should (we|i)|decide|options?|recommend)\b/g,
};

// Common words people scramble when typing fast. A typo counts when the letters are the same
// but the order is not ("everyhting"), so no dictionary or original text is needed.
const COMMON = `about actually again along already always another because before better between button
change changes check code color could create design different does done everything example file files
first found from function given good great have image important improve instead into issue know like
little local look make many maybe more most need never next nothing number only other page people place
please possible problem project properly proper question really right same screen second should show
simple since some something start still sure take thank thanks that their them then these they thing
things think this time together under understand update used user using version very want website well
what when where which while will with without work working would write wrong year your`.split(/\s+/);
const sorted = (w) => [...w].sort().join('');
const SCRAMBLE = new Map();
for (const w of COMMON) if (w.length >= 4) SCRAMBLE.set(sorted(w), SCRAMBLE.has(sorted(w)) ? null : w);
// Real words that happen to share letters with a common one.
const REAL = new Set(`form three ether there asleep elapse elapsed night thin hint veer ever even levi vile
evil live veil meat mate team tame meet item emit mite time mits sue use file life lief flies wens sewn news
seam same mesa dose does odes node done doen gape page who how nth own won now tow two saw was this hits
shit deal lead lade teak kate take wetn went newt note tone palce lose sole owl low wol bets best steb lips slip
evens seven sever serve verse veers nerve never ought tough thing night hiking knight eat tea ate pales leaps
sale seal ales least steal stale slate tales stare tears rates aster resat sated dates stead
lats salt last alts slat slay lays wells swell well mane name mean amen loko look kolo lime mile
hate heat thea teach cheat trust strut strat tarts teams steam mates rearrange code deco coed tacos coast
edits tides diets sited verity thaw what hawt mead dame made idea aide eth the het tan ant
drop prod wrote tower twore trail trial crate trace react cater ram arm mar north thorn
sing sign gins nigs inks skin kins sink since sneak snake dear read dare right girth`.split(/\s+/));

/** Removes what isn't the person's own typing: pastes, images, code, links, paths and injected tags. */
export function ownWords(text) {
  return text
    .replace(/<(system-reminder|command-[a-z]+|local-command-[a-z]+|task-notification|pasted_content)[\s\S]*?<\/\1[^>]*>/g, ' ')
    .replace(/\[(Image|Pasted text|Request interrupted)[^\]]*\]/g, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\bhttps?:\/\/\S+/g, ' ')
    .replace(/(?:^|\s)['"]?(?:~|\.{1,2})?\/[^\s'"]+/g, ' ');
}

const count = (re, s) => (s.match(re) || []).length;

export function readPrompt(raw) {
  const images = new Set(raw.match(/\[Image #\d+\]/g) || []).size;
  const text = ownWords(raw).slice(0, 20000);
  const lower = text.toLowerCase().replace(/[‘’]/g, "'");
  const words = lower.match(/[\p{L}\p{M}\p{N}'-]+/gu) || [];
  const out = { words: words.length, images, phrases: {}, kind: null, typos: {}, question: /\?/.test(text) || /^\s*(what|why|how|when|where|who|can|could|should|is|are|do|does|will)\b/.test(lower) };

  // Scrambled words count for their real word too, so "proeprly" is still "properly".
  const fixed = words.map((w) => {
    if (w.length < 4 || REAL.has(w)) return w;
    const real = SCRAMBLE.get(sorted(w));
    if (!real || real === w) return w;
    out.typos[real] = (out.typos[real] || 0) + 1;
    return real;
  }).join(' ');

  for (const [name, re] of Object.entries(PHRASES)) { const n = count(re, fixed); if (n) out.phrases[name] = n; }
  let best = 0;
  for (const [name, re] of Object.entries(KINDS)) { const n = count(re, fixed); if (n > best) { best = n; out.kind = name; } }
  return out;
}

export const wordCount = (s) => (s.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’-]*/gu) || []).length;

/**
 * "claude-opus-5-5" becomes "Opus 5.5" and "gpt-5.3-codex" becomes "GPT 5.3 Codex". Names are rebuilt from
 * the words below, so a private or custom model id shows up as "Another model" and never as itself.
 */
const FAMILY = { gpt: 'GPT', gemini: 'Gemini', grok: 'Grok', deepseek: 'DeepSeek', qwen: 'Qwen', qwen2: 'Qwen 2', qwen3: 'Qwen 3', kimi: 'Kimi', glm: 'GLM', minimax: 'MiniMax', mistral: 'Mistral', devstral: 'Devstral', codestral: 'Codestral', llama: 'Llama', composer: 'Composer', swe: 'SWE', o1: 'o1', o3: 'o3', o4: 'o4' };
const PARTS = { pro: 'Pro', flash: 'Flash', lite: 'Lite', mini: 'Mini', nano: 'Nano', codex: 'Codex', max: 'Max', turbo: 'Turbo', code: 'Code', coder: 'Coder', fast: 'Fast', plus: 'Plus', air: 'Air', chat: 'Chat', reasoner: 'Reasoner', large: 'Large', medium: 'Medium', small: 'Small' };
export function modelName(raw) {
  if (!raw || typeof raw !== 'string' || raw.startsWith('<') || /^(default|auto|cursor-auto|unknown)$/i.test(raw)) return null;
  const id = raw.toLowerCase().split(/[/:]/).findLast((x) => /[a-z]/.test(x)) || raw.toLowerCase();
  const claude = /(opus|sonnet|haiku|fable|mythos)/.exec(id);
  if (claude) {
    const v = /(?<!\d)(\d{1,2})(?:[.-](\d{1,2}))?(?![\d])/.exec(id.replace(/20\d{6}/, ''));
    return claude[1][0].toUpperCase() + claude[1].slice(1) + (v ? ` ${v[1]}${v[2] && v[2] !== '0' ? '.' + v[2] : ''}` : '');
  }
  const [first, ...rest] = id.split(/[-_ ]/), fam = FAMILY[first];
  if (!fam) return 'Another model';
  const tail = rest.map((x) => PARTS[x] || (/^(\d{1,2}(\.\d{1,2})?|4o|4\.1|k2(\.\d)?|r1|v3(\.\d)?|m\d(\.\d)?)$/.test(x) ? x : '')).filter(Boolean).slice(0, 3);
  return [fam, ...tail].join(' ');
}

// Every agent has its own name for the same handful of actions.
const TOOLS = [
  [/browser|chrome|playwright|puppeteer|computer/i, 'Used a browser'],
  [/^(task|agent|spawn_agent|dispatch_agent|sendmessage|delegate|new_task|codebase_investigator)/i, 'Called in helpers'],
  [/^(skill|activate_skill)$/i, 'Used skills'],
  [/todo|^task(create|update|list|get)|update_plan|write_todos/i, 'Kept the to-do list'],
  [/plan_?mode/i, 'Made plans'],
  [/web|google_search|fetch_url/i, 'Searched the web'],
  [/artifact/i, 'Published pages'],
  [/ask_?user|ask_followup|request_user_input/i, 'Asked you questions'],
  [/edit|write|replace|patch|create_file|insert|delete_file|multiedit|str_replace/i, 'Edited files'],
  [/bash|shell|exec|terminal|command|powershell|run_cmd/i, 'Ran commands'],
  [/grep|glob|search|list|^ls$|lsp|find|lints/i, 'Searched the code'],
  [/read|view|open_file|cat/i, 'Read files'],
];
export function toolName(t = '') {
  t = String(t);
  if (/^mcp__/.test(t) && !TOOLS[0][0].test(t)) return 'Used connected apps';
  for (const [re, name] of TOOLS) if (re.test(t)) return name;
  return null;
}

const LANGS = { ts: 'TypeScript', tsx: 'TypeScript', mts: 'TypeScript', js: 'JavaScript', jsx: 'JavaScript', mjs: 'JavaScript', cjs: 'JavaScript', py: 'Python', ipynb: 'Python', css: 'CSS', scss: 'CSS', html: 'HTML', md: 'Markdown', mdx: 'Markdown', json: 'JSON', yml: 'YAML', yaml: 'YAML', rs: 'Rust', go: 'Go', java: 'Java', kt: 'Kotlin', swift: 'Swift', rb: 'Ruby', php: 'PHP', c: 'C', h: 'C', cpp: 'C++', cc: 'C++', hpp: 'C++', cs: 'C#', dart: 'Dart', vue: 'Vue', svelte: 'Svelte', astro: 'Astro', sql: 'SQL', sh: 'Shell', zsh: 'Shell', lua: 'Lua', r: 'R', scala: 'Scala', ex: 'Elixir', exs: 'Elixir', tf: 'Terraform', tex: 'LaTeX' };
export const langOf = (p = '') => LANGS[(/\.([a-z0-9]+)$/i.exec(p)?.[1] || '').toLowerCase()] || null;
