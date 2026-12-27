// The storefront is committed as browser-ready files. No Vite or package install is required.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..', 'dist');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html');
const chat = new URL(html.match(/class="shop-chat" href="([^"]+)"/)?.[1]);
if (chat.origin !== 'https://wa.me' || !/^\/91[6-9]\d{9}$/.test(chat.pathname) ||
    !chat.searchParams.get('text')?.includes('Suguna')) {
  throw Error('Check the shop WhatsApp number and enquiry message');
}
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
