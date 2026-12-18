// Pure planning tests run on the same ES5 source used by Photoshop.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const sandbox = vm.createContext({});
vm.runInContext(ts.transpile(fs.readFileSync('src/annotations.ts','utf8'), {target:ts.ScriptTarget.ES5}), sandbox);
function plan(text, annotations, extra = {}) {
  return vm.runInContext('LabelPlus.annotationPlan('+JSON.stringify(text)+','+JSON.stringify({ ...extra, annotations })+')',sandbox);
}
const string = p => p && Array.from(p,c=>c.text).join('');
assert.equal(plan('正文', []), null);
assert.equal(plan('正文',[{type:'unknown', start:0,end:2}]),null);
assert.equal(plan('正文',[{type:'ruby',start:0,end:2,text:''}]),null);
assert.equal(plan('正文',[{type:'emphasis',start:-1,end:2}]),null);
assert.equal(string(plan('甲A！？ 乙',[{type:'emphasis',start:0,end:6}])).replace(/[^·]/g,''),'··');
let p=plan('這就是劍橋大學',[{type:'emphasis',start:0,end:3},{type:'ruby',start:3,end:7,text:'CAMBRIDGE'}]);
assert.equal(string(p).split('\r').length,2,'disjoint marks share a line');
assert.equal(string(p).split('\r')[1],'這就是劍橋大學');
assert.equal(string(p).replace(/[^ＣＡＭＢＲＩＤＧＥ]/g,''),'ＣＡＭＢＲＩＤＧＥ');
let ruby=Array.from(p).find(c=>c.text==='Ｃ');
assert(Math.abs(ruby.scale-100/(2.5+.33*9/4))<1e-9);
assert(Math.abs(ruby.leading-.63)<1e-9);
p=plan('劍橋大學',[{type:'emphasis',start:0,end:4},{type:'ruby',start:0,end:4,text:'CAMBRIDGE'}]);
assert.equal(string(p).split('\r').length,3,'overlapping notes retain both lines');
p=plan('劍橋\r大學',[{type:'ruby',start:0,end:5,text:'CAMBRIDGE'}]);
assert.equal(string(p).replace(/[^ＣＡＭＢＲＩＤＧＥ]/g,''),'ＣＡＭＢＲＩＤＧＥ','cross-line note not repeated');
assert.equal(Array.from(p).filter(c=>c.text==='劍')[0].leading,.7/.9);
assert.equal(plan('😀',[{type:'emphasis',start:0,end:2}]),null,'surrogate pairs never split');
assert.equal(string(plan('甲乙',[{type:'emphasis',start:0,end:2}],{futureStyle:{size:50}})),'··\r甲乙');
const source=fs.readFileSync('src/text_parser.ts','utf8');
assert(source.includes('customStyles: prepared.custom'));
const importer=fs.readFileSync('src/importer.ts','utf8');
assert(importer.indexOf('applyMeoAnnotations(text, topts.customStyles')<importer.indexOf('// 旋轉：在內容寫入後'));
console.log('Annotation checks passed: nested schema, Unicode, punctuation, lines, overlap, scaling, spacing, legacy no-op, import pipeline.');

const crlf=vm.runInContext('LabelPlus.normalizedAnnotationInput("甲\\r\\n乙",{annotations:[{type:"emphasis",start:3,end:4}],future:{size:50}})',sandbox);
assert.equal(crlf.text,'甲\r乙');assert.equal(crlf.custom.annotations[0].start,2);assert.equal(crlf.custom.future.size,50);
