const find = selector => document.querySelector(selector);
const notice = find('#notice');
let timeout;

async function copy(value, message) {
  try {
    await navigator.clipboard.writeText(value);
    notice.textContent = message;
    clearTimeout(timeout);
    timeout = setTimeout(() => { notice.textContent = ''; }, 2800);
  } catch {
    const field = find('textarea');
    field.value = value;
    find('dialog').showModal();
    field.select();
  }
}

const promptButton = find('#prompt');
const local = location.protocol === 'file:';
const reference = local ? 'the attached llms-full.txt' : 'https://brickwall.dev/mmo/docs/llms-full.txt';
promptButton.hidden = false;
promptButton.onclick = () => copy(
  `Read ${reference} in full. Use it as the Project MMO engine 1 reference. Build my world in a standalone world repository with world.json at the root. Use only the documented package formats and Luau API. Flag any unsupported features and explain how to enter the world. Leave publishing to me unless I explicitly ask you to publish.\n\nMy world idea\n`,
  local ? 'Prompt copied. Attach llms-full.txt and add your world idea.' : 'Prompt copied. Paste it and add your world idea.'
);

for (const caption of document.querySelectorAll('figcaption')) {
  const button = document.createElement('button');
  button.textContent = 'Copy';
  button.onclick = () => copy(caption.nextElementSibling.textContent, 'Code copied');
  caption.append(button);
}

const search = find('input');
const nav = find('nav');
const toggle = find('#toggle');
const results = find('#results');
const links = [...nav.querySelectorAll('a')].map(link => {
  const topic = document.getElementById(link.hash.slice(1));
  const preview = document.createElement('small');
  link.append(preview);
  const text = [...topic.querySelectorAll('h3,h4,p,li,td,pre')].map(node => node.textContent).join(' ');
  return { link, topic, preview, text: text.replace(/\s+/g, ' ') };
});
document.documentElement.classList.add('interactive');

function expand(open) {
  toggle.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}

function filter() {
  const query = search.value.toLowerCase().trim();
  let count = 0;
  for (const { link, text, preview } of links) {
    const index = text.toLowerCase().indexOf(query);
    link.hidden = index < 0;
    preview.textContent = '';
    if (index < 0) continue;
    count++;
    if (query) {
      const start = Math.max(0, index - 24);
      preview.textContent = (start ? '…' : '') + text.slice(start, index + query.length + 48);
    }
  }
  for (const group of nav.querySelectorAll('.group')) {
    group.hidden = !group.querySelector('a:not([hidden])');
  }
  results.hidden = !query;
  results.textContent = count ? `${count} matching topic${count === 1 ? '' : 's'}` : 'No matching topics';
  expand(true);
  nav.scrollTop = 0;
}

toggle.onclick = () => expand(!nav.classList.contains('open'));
search.onfocus = () => expand(true);
search.oninput = filter;
search.onkeydown = event => {
  if (event.key === 'Enter') nav.querySelector('a:not([hidden])')?.click();
};
nav.onclick = event => {
  if (!event.target.closest('a')) return;
  search.blur();
  expand(false);
};
document.addEventListener('keydown', event => {
  if (find('dialog').open) return;
  if (event.key === '/' && document.activeElement !== search && !event.ctrlKey && !event.metaKey) {
    event.preventDefault();
    search.focus();
    search.select();
  } else if (event.key === 'Escape') {
    search.value = '';
    filter();
    search.blur();
    expand(false);
  }
});

let current;
function highlightTopic() {
  const active = links.findLast(({ topic }) => topic.getBoundingClientRect().top <= 165) || links[0];
  if (current === active) return;
  current?.link.removeAttribute('aria-current');
  current = active;
  active.link.setAttribute('aria-current', 'location');
  if (!search.value && !nav.matches(':hover') && nav.clientHeight) {
    const top = active.link.getBoundingClientRect().top - nav.getBoundingClientRect().top;
    if (top < 0 || top > nav.clientHeight - 36) nav.scrollTop += top - nav.clientHeight / 2;
  }
}
addEventListener('scroll', highlightTopic, { passive: true });
highlightTopic();
