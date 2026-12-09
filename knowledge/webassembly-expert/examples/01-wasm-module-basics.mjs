// WebAssembly basics with no downloads: a hand-assembled module that exports an `add`
// function and a 1-page memory. Shows validate → compile (Module) → instantiate (Instance),
// exports, and how Memory.grow() DETACHES the old ArrayBuffer (why mat.data must be copied).
// Run: node knowledge/webassembly-expert/examples/01-wasm-module-basics.mjs
//
// Equivalent text format (WAT):
//   (module
//     (memory (export "mem") 1 4)          ;; 1 page = 64 KiB, max 4 pages
//     (func (export "add") (param i32 i32) (result i32)
//       local.get 0 local.get 1 i32.add))

const bytes = new Uint8Array([
  0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,       // magic "\0asm", version 1
  0x01, 0x07, 0x01, 0x60, 0x02, 0x7f, 0x7f, 0x01, 0x7f, // type section: (i32, i32) -> i32
  0x03, 0x02, 0x01, 0x00,                               // function section: func 0 uses type 0
  0x05, 0x04, 0x01, 0x01, 0x01, 0x04,                   // memory section: min 1, max 4 pages
  0x07, 0x0d, 0x02,                                     // export section, 2 exports
  0x03, 0x61, 0x64, 0x64, 0x00, 0x00,                   //   "add" → func 0
  0x03, 0x6d, 0x65, 0x6d, 0x02, 0x00,                   //   "mem" → memory 0
  0x0a, 0x09, 0x01, 0x07, 0x00, 0x20, 0x00, 0x20, 0x01, 0x6a, 0x0b, // code: local.get 0, local.get 1, i32.add, end
]);

let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
};

check('WebAssembly.validate accepts the bytes', WebAssembly.validate(bytes));
check('WebAssembly.validate rejects a corrupted magic number', !WebAssembly.validate(bytes.map((b, i) => (i === 0 ? 0xff : b))));

const module = await WebAssembly.compile(bytes);            // stateless, compiled code
check('compile() returns a WebAssembly.Module', module instanceof WebAssembly.Module);
check('Module.exports lists "add" (function) and "mem" (memory)',
  JSON.stringify(WebAssembly.Module.exports(module)) === JSON.stringify([{ name: 'add', kind: 'function' }, { name: 'mem', kind: 'memory' }]));

const instance = await WebAssembly.instantiate(module);     // stateful: its own memory
check('instantiate(module) returns an Instance', instance instanceof WebAssembly.Instance);
check('exports.add(2, 40) === 42', instance.exports.add(2, 40) === 42);

const mem = instance.exports.mem;
const view = new Uint8Array(mem.buffer);                     // like mat.data: a VIEW into Wasm memory
view[0] = 99;
check('memory starts at 1 page = 65536 bytes', mem.buffer.byteLength === 65536);

const oldPages = mem.grow(1);                                // grow by one 64 KiB page
check('grow(1) returns the previous size in pages', oldPages === 1);
check('after grow, memory is 2 pages', mem.buffer.byteLength === 131072);
check('after grow, the OLD view is detached (length 0)', view.length === 0 && view.byteLength === 0);
check('data survives in the new buffer', new Uint8Array(mem.buffer)[0] === 99);

let threw = false;
try { mem.grow(10); } catch (e) { threw = e instanceof RangeError; }
check('growing past the declared maximum throws RangeError', threw);

process.exit(failures ? 1 : 0);
