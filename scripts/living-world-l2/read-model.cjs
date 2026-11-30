// Read the exact authored model in Node without a browser or a second asset list.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const folder = path.resolve(__dirname,'../../src/components/living-world/l2');
const cache = new Map();
module.exports = function load(file) {
  if(file==='./textures.json')return require(path.join(folder,'textures.json'));
  if(!['./model','./presets'].includes(file))throw Error('Unknown study module '+file);
  if(cache.has(file))return cache.get(file);
  const exports = {};cache.set(file,exports);
  const source = fs.readFileSync(path.join(folder,file+'.ts'),'utf8');
  const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2022}});
  vm.runInNewContext(outputText,{exports,require:load},{filename:file+'.ts'});
  return exports;
};
