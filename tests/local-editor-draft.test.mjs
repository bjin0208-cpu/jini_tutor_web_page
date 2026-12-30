import test from 'node:test';
import assert from 'node:assert/strict';
import { packDraft, unpackDraft } from '../src/data/localEditorDraft.js';

test('draft round trip preserves content, styles and deduplicated image bytes', async () => {
  const image = new Blob(['image-bytes'], {type:'image/png'});
  const oldUrl = URL.createObjectURL(image), files = new Map([[oldUrl,image]]), urls = [];
  const snapshot = { text:[{text:'안녕하세요'},{break:true}], card:{href:'/about',image:oldUrl}, background:oldUrl, device:{mobile:{color:'#333'}} };
  const record = packDraft(snapshot, files);
  assert.equal(Object.keys(record.images).length, 1);
  const restored = unpackDraft(record, new Map(), urls);
  assert.equal(restored.card.image, restored.background);
  assert.equal(restored.card.href, '/about');
  assert.deepEqual(restored.text, snapshot.text);
  assert.deepEqual(restored.device, snapshot.device);
  assert.equal(await (await fetch(restored.background)).text(), 'image-bytes');
  URL.revokeObjectURL(oldUrl); urls.forEach(URL.revokeObjectURL);
});

test('draft save and restore fail rather than silently lose an image', () => {
  assert.throws(() => packDraft({image:'blob:missing'}, new Map()));
  assert.throws(() => unpackDraft({version:1,snapshot:{image:{__jt_local_image__:'0'}},images:{}},new Map(),[]));
});


test('nested program sections retain multiple image references and device styles', async()=>{
  const image=new Blob(['nested-image'],{type:'image/png'}),url=URL.createObjectURL(image),urls=[];
  const draft={programs:[{id:'p',detail:{sections:[{id:'s',elements:[{id:'a',type:'image',url},{id:'b',type:'image',url}]}]},deviceFieldStyles:{mobile:{'detail:s:a:image':{width:'70%'}}}}]};
  const record=packDraft(draft,new Map([[url,image]])),restored=unpackDraft(record,new Map(),urls);
  assert.equal(Object.keys(record.images).length,1);
  assert.equal(restored.programs[0].detail.sections[0].elements[0].url,restored.programs[0].detail.sections[0].elements[1].url);
  assert.equal(restored.programs[0].deviceFieldStyles.mobile['detail:s:a:image'].width,'70%');
  assert.equal(await (await fetch(restored.programs[0].detail.sections[0].elements[0].url)).text(),'nested-image');
  URL.revokeObjectURL(url);urls.forEach(URL.revokeObjectURL);
});
