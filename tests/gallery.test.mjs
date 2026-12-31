import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultGalleryCategories } from '../src/data/galleryContent.js';
import { createDigitalContentStore } from '../src/data/digitalContent.js';
import { createHomeSectionsStore } from '../src/data/homeSections.js';
import { createEditorHistory } from '../src/data/editorHistory.js';
import { resolveEditorDestination } from '../src/data/editorNavigation.js';

test('gallery starts empty and contains the six requested categories',()=>{
 assert.deepEqual(defaultGalleryCategories.map(x=>x.name),['AI 이미지','AI 영상','AI 음악','디자인','앱 & 프로그램 제작','기타 창작 작품']);
 assert.deepEqual(createDigitalContentStore('gallery').getSnapshot(),[]);
});
test('artwork and digital data are separate, clones have independent sections, without prices',async()=>{
 const gallery=createDigitalContentStore('gallery'),digital=createDigitalContentStore(),history=createEditorHistory({gallery,digital});
 const id=gallery.add();await Promise.resolve();const artwork=gallery.getSnapshot()[0];
 assert.equal(artwork.name,'새 작품');assert.equal('price' in artwork,false);assert.equal('priceType' in artwork,false);
 const copy=gallery.add(id);await Promise.resolve();
 assert.notEqual(gallery.getSnapshot().find(x=>x.id===copy).detail.sections[0].id,artwork.detail.sections[0].id);
 history.undo();assert.equal(gallery.getSnapshot().length,1);assert.equal(digital.getSnapshot().length,0);history.redo();assert.equal(gallery.getSnapshot().length,2);history.dispose();
});
test('old drafts get gallery defaults and gallery navigation is ID-scoped',()=>{
 const sections=createHomeSectionsStore();sections.restore({programs:{title:'기존'},digital:{catalogTitle:'유지'}});
 assert.equal(sections.getSnapshot().digital.catalogTitle,'유지');assert.equal(sections.getSnapshot().gallery.catalogCategories.length,6);
 assert.equal(resolveEditorDestination('/gallery','http://localhost','/',[],[],[]).available,true);
 assert.equal(resolveEditorDestination('/gallery/art','http://localhost','/',[],[],[{id:'art'}]).available,true);
 assert.equal(resolveEditorDestination('/gallery/art','http://localhost','/',[],[{id:'art'}],[]).available,false);
});
