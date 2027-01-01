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


test('video, audio, stickers and font references survive draft packing', async()=>{
 const {referencedFontIds}=await import('../src/data/localEditorDraft.js');
 const files=['video/mp4','audio/wav','image/png'].map((type,i)=>new Blob([`file-${i}`],{type}));
 const old=files.map(file=>URL.createObjectURL(file)),map=new Map(old.map((url,i)=>[url,files[i]])),urls=[];
 const snapshot={gallery:[{objects:[{type:'video',url:old[0]},{type:'audio',url:old[1]},{type:'sticker',url:old[2]},{type:'text',fontFamily:'JTFont_test'}],deviceOverrides:{mobile:{fontFamily:'JTFont_test'}}}]};
 const record=packDraft(snapshot,map),restored=unpackDraft(record,new Map(),urls);
 assert.deepEqual(referencedFontIds(snapshot),['JTFont_test']);
 for(let i=0;i<3;i++)assert.equal(await (await fetch(restored.gallery[0].objects[i].url)).text(),`file-${i}`);
 old.concat(urls).forEach(URL.revokeObjectURL);
});

test('queued draft writes run in order even after an earlier failure',async()=>{
 const {queueLocalDraftWrite}=await import('../src/data/localEditorDraft.js');
 const sequence=[];let finish;const first=queueLocalDraftWrite(()=>new Promise(resolve=>{finish=()=>{sequence.push(1);resolve();};}));
 await Promise.resolve();await Promise.resolve();
 const second=queueLocalDraftWrite(()=>{sequence.push(2);throw Error('expected');});
 const third=queueLocalDraftWrite(()=>sequence.push(3));
 finish();await first;await assert.rejects(second);await third;assert.deepEqual(sequence,[1,2,3]);
});


test('invalid existing attachment reports the item location and does not silently save',()=>{
 const snapshot={gallery:[{title:'작품',objects:[{id:'video-123',type:'video',url:'blob:missing'}]}]};
 assert.throws(()=>packDraft(snapshot,new Map()),error=>error.message.includes('영상') && error.message.includes('video-123') && error.message.includes('gallery[1]'));
 assert.throws(()=>packDraft(snapshot,new Map([['blob:missing',{size:10}]])),/원본이 올바르지 않습니다/);
});
