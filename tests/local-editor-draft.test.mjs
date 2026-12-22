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
