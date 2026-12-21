import { readFileSync, mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { scripting } from './scripting.mjs';
import { marked } from 'marked';
import hljs from 'highlight.js/lib/core';
import json from 'highlight.js/lib/languages/json';
import lua from 'highlight.js/lib/languages/lua';

import xml from 'highlight.js/lib/languages/xml';
import css from 'highlight.js/lib/languages/css';
import javascript from 'highlight.js/lib/languages/javascript';

hljs.registerLanguage('html', xml);
hljs.registerLanguage('css', css);
hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('json', json);
hljs.registerLanguage('luau', lua);

marked.use({
  renderer: {
    code({ text, lang }) {
      const code = hljs.highlight(text, { language: lang }).value;
      return `<figure><figcaption>${lang}</figcaption><pre tabindex="0"><code>${code}</code></pre></figure>`;
    }
  }
});

const output = process.argv[2] || 'dist';
mkdirSync(output, { recursive: true });
const read = file => readFileSync(new URL(file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const slug = name => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
const guide = read('llms-full.txt') + scripting(output);
writeFileSync(join(output, 'llms-full.txt'), guide);
const sections = guide.trim().split(/^## /m);
const [title, ...summary] = sections.shift().split('\n');
let navigation = '';
let article = '';

for (const section of sections) {
  const [group, ...topics] = section.trim().split(/^### /m);
  const category = group.trim();
  navigation += `<div class="group"><strong>${category}</strong>`;
  article += `<section><h2>${category}</h2>`;
  for (const topic of topics) {
    const [name, ...body] = topic.split('\n');
    const id = slug(name);
    navigation += `<a href="#${id}">${name}</a>`;
    const html = marked.parse(body.join('\n')).replaceAll('<table>', '<div class="table"><table>').replaceAll('</table>', '</table></div>');
    article += `<section id="${id}"><h3><a href="#${id}">${name}</a></h3>${html}</section>`;
  }
  navigation += '</div>';
  article += '</section>';
}

const page = read('template.html')
  .replace('<!-- title -->', title.slice(2))
  .replace('<!-- intro -->', marked.parse(summary.join('\n')))
  .replace('<!-- navigation -->', () => navigation)
  .replace('<!-- article -->', () => article);
writeFileSync(join(output, 'index.html'), page);
for (const file of ['terms', 'privacy']) {
  const [heading, ...body] = read(file + '.md').split('\n');
  const policy = read('policy.html')
    .replaceAll('<!-- title -->', heading.slice(2))
    .replace('<!-- file -->', file)
    .replace('<!-- body -->', () => marked.parse(body.join('\n')));
  writeFileSync(join(output, file + '.html'), policy);
}
for (const file of ['style.css', 'docs.js']) {
  copyFileSync(new URL(file, import.meta.url), join(output, file));
}
