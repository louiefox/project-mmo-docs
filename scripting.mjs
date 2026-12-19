import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const engine = new URL('../project-mmo-server/world/src/world/script/api.json', import.meta.url);
const snapshot = new URL('api.json', import.meta.url);

export function scripting(output) {
  const source = readFileSync(existsSync(engine) ? engine : snapshot, 'utf8');
  const api = JSON.parse(source);
  const snippets = {};
  const signatures = new Map();
  for (const [group, entries] of Object.entries(api)) {
    const side = group.startsWith('both') ? 'Both' : group.startsWith('client') ? 'Client' : 'Server';
    for (const [name, params] of Object.entries(entries)) {
      const args = params.split(' ').filter(Boolean);
      const signature = name + '(' + args.join(', ') + ')';
      const previous = signatures.get(signature);
      signatures.set(signature, previous && previous !== side ? 'Both' : side);
    }
  }
  let reference = '\n## Function reference\n\n### Signatures\n\n';
  reference += 'A question mark marks an optional argument. Both means the function exists on each side. Shared files can use the portable subset described under Script loading.\n\n';
  reference += '| Call | Runtime |\n| --- | --- |\n';
  for (const [signature, side] of [...signatures].sort()) {
    const name = signature.split('(')[0];
    const args = signature.slice(name.length + 1, -1).split(', ').filter(Boolean);
    const slots = args.map((arg, i) => '${' + (i + 1) + ':' + arg.replace(/[?.]/g, '') + '}');
    const title = side + ' • ' + signature;
    snippets[title] = {
      scope: 'luau,lua',
      prefix: name,
      body: name + '(' + slots.join(', ') + ')$0',
      description: title
    };
    reference += '| `' + signature + '` | ' + side + ' |\n';
  }
  writeFileSync(join(output, 'world.code-snippets'), JSON.stringify(snippets, null, 2) + '\n');
  writeFileSync(join(output, 'api.json'), source);
  return reference;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  scripting(fileURLToPath(new URL('.', import.meta.url)));
}
