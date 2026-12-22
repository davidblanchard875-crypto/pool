const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const javascriptFiles = [];
const htmlFiles = [];

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(absolutePath);
    else if (entry.name.endsWith('.js')) javascriptFiles.push(absolutePath);
    else if (entry.name.endsWith('.html')) htmlFiles.push(absolutePath);
  }
}

walk(root);

for (const file of javascriptFiles) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    process.stderr.write(result.stderr || result.stdout);
    process.exit(1);
  }
}

for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  const references = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map(match => match[1]);
  for (const reference of references) {
    if (/^(?:[a-z]+:|#|\/)/i.test(reference)) continue;
    const target = path.resolve(path.dirname(file), reference.split(/[?#]/)[0]);
    if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
      throw new Error(`Ressource manquante : ${path.relative(root, file)} -> ${reference}`);
    }
  }
}

console.log(`Validation réussie : ${javascriptFiles.length} fichiers JavaScript et ${htmlFiles.length} fichiers HTML.`);
