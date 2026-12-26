// The storefront is committed as browser-ready files. No Vite or package install is required.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..', 'dist');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html');
for (const [, file] of html.matchAll(/(?:src|href)="([^":?#]+\.(?:css|js|webp))"/g)) {
  const full = path.resolve(root, file);
  if (!full.startsWith(root + path.sep) || !fs.statSync(full).size) throw Error(file);
  if (file.endsWith('.js')) new vm.Script(read(file), {filename: file});
}
const shelves = vm.runInNewContext(read('catalog.js') + '\nshelves');
let count = 0;
for (const shelf of shelves) {
  shelf.items.forEach((_, i) => {
    const image = 'assets/p' + shelf.id + '-' + i + '.webp';
    if (!fs.statSync(path.join(root, image)).size) throw Error(image);
    count++;
  });
}
console.log('Verified storefront scripts and ' + count + ' product images.');
