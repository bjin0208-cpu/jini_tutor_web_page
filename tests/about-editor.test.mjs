import test from 'node:test';
import assert from 'node:assert/strict';
import {createDigitalContentStore} from '../src/data/digitalContent.js';
import {createEditorHistory} from '../src/data/editorHistory.js';
import {resolveEditorDestination} from '../src/data/editorNavigation.js';
import {packDraft, unpackDraft} from '../src/data/localEditorDraft.js';

test('about has independent content and participates in history without changing gallery', async () => {
  const about=createDigitalContentStore('about'), gallery=createDigitalContentStore('gallery');
  const galleryId=gallery.add();
  const original=structuredClone(gallery.getSnapshot());
  const history=createEditorHistory({about,gallery});
  const item=about.getSnapshot()[0];
  about.update(item.id,{detail:{...item.detail,sections:[...item.detail.sections,{id:'new',title:'시작 계기',visible:true,elements:[]}]}});
  await Promise.resolve();
  assert.deepEqual(gallery.getSnapshot(),original);
  assert.equal(about.getSnapshot()[0].detail.sections.length,2);
  history.undo();
  assert.equal(about.getSnapshot()[0].detail.sections.length,1);
  assert.deepEqual(gallery.getSnapshot(),original);
  history.redo();
  assert.equal(about.getSnapshot()[0].detail.sections.length,2);
  assert.equal(gallery.getSnapshot()[0].id,galleryId);
  history.dispose();
});

test('about route and local draft preserve content and attachment bytes', async () => {
  assert.equal(resolveEditorDestination('/about','http://localhost','/',[],[],[]).available,true);
  const about=createDigitalContentStore('about');
  const file=new Blob(['about-video'],{type:'video/webm'}),url=URL.createObjectURL(file);
  const item=about.getSnapshot()[0];
  about.update(item.id,{detail:{...item.detail,sections:[{id:'story',elements:[{id:'video',type:'video',url}]}]}});
  const packed=packDraft({about:about.getSnapshot(),gallery:[]},new Map([[url,file]]));
  const urls=[],restored=unpackDraft(packed,new Map(),urls);
  assert.equal(await (await fetch(restored.about[0].detail.sections[0].elements[0].url)).text(),'about-video');
  assert.deepEqual(restored.gallery,[]);
  URL.revokeObjectURL(url); urls.forEach(URL.revokeObjectURL);
});
