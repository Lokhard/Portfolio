const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const load = (stored = null) => {
  const store = new Map([['forma-cart-v1', stored]]);
  const context = vm.createContext({
    URL, location: {protocol:'https:', href:'https://example.test/portfolio/forma/catalog.html'},
    localStorage: {getItem: k => store.get(k) ?? null, setItem: (k,v) => store.set(k,v)},
    document: {querySelectorAll: () => []}
  });
  for (const file of ['data.js','cart-state.js']) vm.runInContext(fs.readFileSync(path.join(root,'forma','js',file),'utf8'),context);
  return {run: expr => vm.runInContext(expr,context), store};
};

test('FORMA ignores invalid IDs and quantities', () => {
  const {run} = load('{"arc":2,"bogus":1,"fold":101,"grid":1.5,"halo":-1}');
  assert.equal(run('JSON.stringify(cart)'), '{"arc":2}');
});
test('FORMA quantity changes persist and are capped', () => {
  const {run,store} = load();
  run('setQuantity("arc",120)');
  assert.equal(run('cart.arc'),99);
  assert.equal(store.get('forma-cart-v1'),'{"arc":99}');
  run('setQuantity("arc",0)');
  assert.equal(store.get('forma-cart-v1'),'{}');
});
test('public portfolio contains the three selected projects only', () => {
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.equal((html.match(/<article class="project"/g)||[]).length,3);
  for(const project of ['forma','orbita','veyra']) assert.ok(html.includes(project+'/index.html'));
});
