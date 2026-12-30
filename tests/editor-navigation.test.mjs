import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveEditorDestination } from '../src/data/editorNavigation.js';
const origin='http://127.0.0.1:3000', programs=[{id:'jini-luckybox'},{id:'scene-gyeol'}];
test('internal links resolve to editable pages and known legacy program anchors',()=>{
  assert.deepEqual(resolveEditorDestination('/apps',origin,'/',programs),{path:'/apps',available:true});
  assert.deepEqual(resolveEditorDestination('/apps/scene-gyeol',origin,'/apps',programs),{path:'/apps/scene-gyeol',id:'scene-gyeol',available:true});
  assert.deepEqual(resolveEditorDestination('/apps#jini-luckybox',origin,'/',programs),{path:'/apps/jini-luckybox',id:'jini-luckybox',available:true});
  assert.deepEqual(resolveEditorDestination('/class',origin,'/',programs),{path:'/class',available:false});
});
test('external, unsafe and same-page anchor links are not treated as editor routes',()=>{
  for(const link of ['https://elsewhere.example/apps','javascript:alert(1)','//elsewhere.example/','/apps#section']) assert.equal(resolveEditorDestination(link,origin,'/apps',programs),null);
});
