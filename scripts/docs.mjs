// Builds docs.html from react/README.md, so the docs page and the README never drift.
//   npx --yes marked@15.0.12 --gfm -i react/README.md -o docs.body.html && node scripts/docs.mjs
// `--check` fails when docs.html is stale (CI).
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const BLOB = 'https://github.com/jawadjalal/composer/blob/main/';
const TREE = 'https://github.com/jawadjalal/composer/tree/main/';

let body = readFileSync('docs.body.html', 'utf8');
rmSync('docs.body.html');

// README links are relative to react/; on the site they go to GitHub
body = body.replace(/href="(?!https?:|#|mailto:)([^"]+)"/g, (_, rel) => {
  const url = new URL(rel, 'https://x/react/');
  const path = url.pathname.slice(1);
  const isDir = !/\.[a-z0-9]+$/i.test(path);
  return `href="${(isDir ? TREE : BLOB) + path}${url.hash}"`;
});
// ids on headings for the contents links
body = body.replace(/<h([23])>(.*?)<\/h\1>/g, (_, n, inner) => {
  const id = inner.replace(/<[^>]+>/g, '').toLowerCase().replace(/[^a-z0-9 -]/g, '').trim().replace(/ +/g, '-');
  return `<h${n} id="${id}">${inner}</h${n}>`;
});
// drop the README's own contents list (the first <ul> after the intro); the page has a side index
body = body.replace(/(<\/p>\s*)<ul>[\s\S]*?<\/ul>/, '$1');
// drop the H1, the page has its own
body = body.replace(/<h1[^>]*>.*?<\/h1>\s*/, '');
// the README's first paragraph is the page's lead
let lede = '';
body = body.replace(/^\s*<p>([\s\S]*?)<\/p>\s*/, (_, t) => { lede = t; return ''; });

const toc = [...body.matchAll(/<h2 id="([^"]+)">(.*?)<\/h2>/g)]
  .map(([, id, t]) => `<a href="#${id}">${t.replace(/<[^>]+>/g, '')}</a>`).join('');

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Composer for React: docs</title>
<meta name="description" content="Install the Captain composer with one shadcn command. A typed headless core, composable parts, a Vercel AI SDK adapter, theming with CSS variables.">
<link rel="canonical" href="https://jawadjalal.com/composer/docs">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500&display=swap">
<style>
:root{
  --ground:#F6F7F9; --surface:#FFFFFF; --ink:#111214; --ink-2:#4F535B; --ink-3:#6B7079;
  --rule:rgba(17,18,20,.08); --hover:rgba(17,18,20,.05); --sink:rgba(17,18,20,.04);
  --sink-sh:inset 0 1px 2px rgba(17,18,20,.07),inset 0 0 0 1px rgba(17,18,20,.06);
  --accent-ink:#1F45D6;
  --sans:"Instrument Sans",ui-sans-serif,system-ui,-apple-system,sans-serif;
  --mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace;
  color-scheme:light;
}
@media (prefers-color-scheme:dark){:root{
  --ground:#0E0F11; --surface:#18191D; --ink:#ECEDEF; --ink-2:#B0B4BC; --ink-3:#8F939C;
  --rule:rgba(255,255,255,.07); --hover:rgba(255,255,255,.055); --sink:rgba(0,0,0,.28);
  --sink-sh:inset 0 1px 2px rgba(0,0,0,.45),inset 0 0 0 1px rgba(255,255,255,.05);
  --accent-ink:#8FA8FF; color-scheme:dark;
}}
*{box-sizing:border-box}
html{scroll-padding-top:72px}
body{margin:0;background:var(--ground);color:var(--ink);font:400 15px/1.6 var(--sans);-webkit-font-smoothing:antialiased}
a{color:var(--accent-ink);text-decoration:none}
a:hover{text-decoration:underline;text-underline-offset:3px}
a:focus-visible{outline:none;background:var(--hover);border-radius:3px}
.top{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:20px;height:56px;padding:0 24px;background:color-mix(in srgb,var(--ground) 88%,transparent);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
.top b{font-weight:500;color:var(--ink)}
.top a{color:var(--ink-2);font-size:14px}
.top .sp{flex:1}
.wrap{display:grid;grid-template-columns:180px minmax(0,720px);gap:56px;max-width:1000px;margin:0 auto;padding:40px 24px 120px}
nav.toc{position:sticky;top:88px;align-self:start;display:flex;flex-direction:column;gap:2px}
nav.toc a{color:var(--ink-3);font-size:13.5px;padding:3px 0}
nav.toc a:hover{color:var(--ink);text-decoration:none}
h1{font-size:34px;line-height:1.15;font-weight:500;letter-spacing:-.02em;margin:0 0 14px}
.lede{font-size:17px;color:var(--ink-2);margin:0 0 28px;max-width:620px}
.cmd{display:flex;align-items:center;gap:12px;background:var(--surface);padding:14px 16px;border-radius:6px;box-shadow:0 1px 2px rgba(17,18,20,.06),0 0 0 1px var(--rule);margin:0 0 48px}
.cmd code{flex:1;min-width:0;overflow:auto;white-space:nowrap;font:13.5px var(--mono);background:none;box-shadow:none;padding:0}
.cmd button{font:500 13px var(--sans);color:var(--ink);background:none;border:0;padding:6px 8px;border-radius:4px;cursor:pointer}
.cmd button:hover,.cmd button:focus-visible{background:var(--hover);outline:none}
h2{font-size:22px;font-weight:500;letter-spacing:-.01em;margin:64px 0 12px}
h3{font-size:16px;font-weight:500;margin:36px 0 8px}
p,li{color:var(--ink-2)}
strong{color:var(--ink);font-weight:500}
ul{padding-left:20px}
li{margin:4px 0}
code{font:13px var(--mono);color:var(--ink);background:var(--sink);padding:1px 5px;border-radius:3px}
pre{background:var(--sink);box-shadow:var(--sink-sh);border-radius:6px;padding:14px 16px;overflow:auto;margin:14px 0 20px}
pre code{background:none;padding:0;font-size:12.5px;line-height:1.6}
table{width:100%;border-collapse:collapse;font-size:13.5px;margin:12px 0 24px;display:block;overflow-x:auto}
th{text-align:left;font-weight:500;color:var(--ink);padding:8px 12px 8px 0;border-bottom:1px solid var(--rule);white-space:nowrap}
td{padding:8px 12px 8px 0;border-bottom:1px solid var(--rule);color:var(--ink-2);vertical-align:top}
td:first-child{white-space:nowrap}
td code{font-size:12px}
@media (max-width:820px){
  .wrap{grid-template-columns:minmax(0,1fr);gap:0;padding:24px 16px 96px}
  nav.toc{display:none}
  .top{padding:0 16px;gap:14px}
  h1{font-size:28px}
}
</style>
</head>
<body>
<header class="top">
  <b>Composer</b>
  <a href="/composer">Playground</a>
  <a href="/composer/docs" aria-current="page">Docs</a>
  <span class="sp"></span>
  <a href="https://github.com/jawadjalal/composer">GitHub</a>
</header>
<div class="wrap">
  <nav class="toc" aria-label="On this page">${toc}</nav>
  <main>
    <h1>Composer for React</h1>
    <p class="lede">${lede}</p>
    <div class="cmd"><code id="cmd">npx shadcn@latest add https://jawadjalal.com/composer/r/composer.json</code><button type="button" id="copy">Copy</button></div>
${body}
  </main>
</div>
<script>
document.getElementById('copy').onclick = async (e) => {
  try { await navigator.clipboard.writeText(document.getElementById('cmd').textContent); e.target.textContent = 'Copied'; setTimeout(() => (e.target.textContent = 'Copy'), 1400); } catch {}
};
</script>
</body>
</html>
`;

if (process.argv.includes('--check')) {
  if (!existsSync('docs.html') || readFileSync('docs.html', 'utf8') !== html) {
    console.error('docs.html is stale: run the docs build (see scripts/docs.mjs)');
    process.exit(1);
  }
  console.log('docs.html up to date');
} else {
  writeFileSync('docs.html', html);
  console.log('wrote docs.html');
}
