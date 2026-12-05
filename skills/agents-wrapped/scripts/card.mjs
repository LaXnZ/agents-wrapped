// A small card of your year for your GitHub profile: an SVG with the spark and three numbers.
// Made from counts only. It has no script, no links and loads nothing, so it is safe to put anywhere.

const SEASON = ['#6a9bcc', '#cbcadb', '#bcd1ca', '#788c5d', '#d4a27f', '#d97757', '#c46686', '#ebcece', '#d97757', '#d4a27f', '#e3dacc', '#6a9bcc'];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => Math.round(n).toLocaleString('en');

export function card(s) {
  const W = 495, H = 195, cx = 98, cy = 97, R = 84, days = s.round || s.days, from = new Date(s.from + 'T12:00');
  const lit = s.daily.filter(Boolean).sort((a, b) => a - b), busy = lit.at(-Math.ceil(lit.length * 0.06)) || 1, most = Math.max(1, ...s.daily);
  const rays = s.daily.slice(0, days).map((n, i) => {
    const a = -Math.PI / 2 + (i / days) * Math.PI * 2, r0 = R * 0.2, len = n ? R * (0.1 + 0.6 * Math.min(1, Math.sqrt(n / busy)) + 0.1 * (n / most)) : R * 0.03;
    const p = (r) => `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`, month = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i).getMonth();
    return `<path d="M${p(r0)}L${p(r0 + len)}" stroke="${SEASON[month]}" stroke-width="${n ? 1.4 : 0.6}" opacity="${n ? 1 : 0.35}"/>`;
  }).join('');
  const who = s.name ? `${s.name}’s ${s.label}` : `My ${s.label}`, stat = (x, y, v, l) => `<text x="${x}" y="${y}" class="v">${esc(v)}</text><text x="${x}" y="${y + 17}" class="l">${esc(l)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${who}: ${s.persona?.name || ''}, ${fmt(s.prompts)} messages over ${fmt(s.active)} days`)}">
<style>text{fill:#f0eee6;font-family:"Source Serif 4",Georgia,serif}.s{font:500 12px system-ui,sans-serif;opacity:.75}.t{font-weight:600;letter-spacing:-.4px}.v{font-size:22px;font-weight:600}.l{font:500 11px system-ui,sans-serif;opacity:.7}</style>
<rect width="${W}" height="${H}" rx="10" fill="#141413"/>
<g stroke-linecap="round">${rays}</g><circle cx="${cx}" cy="${cy}" r="${R * 0.17}" fill="#141413"/>
<text x="206" y="38" class="s">${esc(who)}</text><text x="${W - 22}" y="38" class="s" text-anchor="end">Agents Wrapped</text>
<text x="206" y="78" class="t" font-size="${Math.min(25, 560 / Math.max(1, (s.persona?.name || 'My year with coding agents').length)).toFixed(1)}">${esc(s.persona?.name || 'My year with coding agents')}</text>
${stat(206, 128, fmt(s.prompts), 'messages')}${stat(306, 128, fmt(s.active), 'days together')}${stat(406, 128, fmt(s.hours), 'hours')}
<text x="206" y="178" class="l">laxnz.github.io/agents-wrapped</text>
</svg>
`;
}
