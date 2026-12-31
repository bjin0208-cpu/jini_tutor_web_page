import test from 'node:test';
import assert from 'node:assert/strict';
import { createDigitalContentStore, defaultDigitalCategories } from '../src/data/digitalContent.js';
import { createHomeSectionsStore } from '../src/data/homeSections.js';
import { createEditorHistory } from '../src/data/editorHistory.js';
import { patchScopedFlat } from '../src/data/responsiveStyles.js';
import { resolveEditorDestination } from '../src/data/editorNavigation.js';
import { reorderEditorCategory } from '../src/data/editorCategoryOrder.js';

test('six requested categories and no invented products',()=>{
 assert.deepEqual(defaultDigitalCategories.map(x=>x.name),['강의 자료','실습 활동지','교육용 콘텐츠','디자인 자료','음원·영상','전자책·템플릿']);
 assert.deepEqual(createDigitalContentStore().getSnapshot(),[]);
});
test('separate content identities, sections and history',async()=>{
 const store=createDigitalContentStore(), history=createEditorHistory({digital:store});
 const id=store.add(); await Promise.resolve(); store.update(id,{name:'자료',priceType:'free'}); await Promise.resolve();
 const copy=store.add(id); await Promise.resolve();
 assert.notEqual(id,copy); assert.equal(store.getSnapshot()[1].name,'자료');
 assert.notEqual(store.getSnapshot()[0].detail.sections[0].id,store.getSnapshot()[1].detail.sections[0].id);
 history.undo(); assert.equal(store.getSnapshot().length,1); history.redo(); assert.equal(store.getSnapshot().length,2);
 store.move(copy,id); assert.equal(store.getSnapshot()[0].id,copy); history.dispose();
});
test('digital editor routes use digital IDs, not program IDs',()=>{
 assert.equal(resolveEditorDestination('/digital','http://localhost','/',[],[]).available,true);
 assert.equal(resolveEditorDestination('/digital/id','http://localhost','/',[],[{id:'id'}]).available,true);
 assert.equal(resolveEditorDestination('/digital/id','http://localhost','/',[{id:'id'}],[]).available,false);
});

test('old section drafts restore with digital defaults and without changing existing data',()=>{
 const store=createHomeSectionsStore();
 const legacy={categories:{title:'원래 제목'},programs:{title:'기존 프로그램'}};
 store.restore(legacy);
 assert.equal(store.getSnapshot().categories.title,'원래 제목');
 assert.equal(store.getSnapshot().programs.title,'기존 프로그램');
 assert.equal(store.getSnapshot().digital.catalogCategories.length,6);
});

test('duplicating a content remaps detail image styles to the new element identity',()=>{
 const store=createDigitalContentStore(),id=store.add();
 const section=store.getSnapshot()[0].detail.sections[0];
 store.update(id,{detail:{sections:[{...section,elements:[{id:'image-a',type:'image',url:'blob:test'}]}]},deviceFieldStyles:{mobile:{[`detail:${section.id}:image-a:image`]:{scale:'1.2'}}}});
 const copiedId=store.add(id),copy=store.getSnapshot().find(x=>x.id===copiedId),newSection=copy.detail.sections[0];
 assert.equal(copy.deviceFieldStyles.mobile[`detail:${newSection.id}:${newSection.elements[0].id}:image`].scale,'1.2');
});

test('category button styles stay scoped to the selected device',()=>{
 const item={buttonStyle:{color:'#222222'},deviceButtonStyles:{mobile:{borderColor:'#abcdef'},tablet:{backgroundColor:'#123456'}}};
 const patch=patchScopedFlat(item,{backgroundColor:'#eeeeee'},'buttonStyle','deviceButtonStyles','mobile');
 assert.equal(patch.deviceButtonStyles.mobile.borderColor,'#abcdef');
 assert.equal(patch.deviceButtonStyles.mobile.backgroundColor,'#eeeeee');
 assert.equal(patch.deviceButtonStyles.tablet.backgroundColor,'#123456');
 assert.equal(item.buttonStyle.color,'#222222');
});

test('category reorder uses stable IDs, preserves hidden entries and ignores invalid moves',()=>{
 const a={id:'a',name:'A'},hidden={id:'hidden',visible:false},b={id:'b',name:'B'},c={id:'c',name:'C'};
 const list=[a,hidden,b,c], result=reorderEditorCategory(list,'a','b',true);
 assert.deepEqual(result.map(item=>item.id),['hidden','b','a','c']);
 assert.deepEqual(list.map(item=>item.id),['a','hidden','b','c']);
 assert.equal(result[0],hidden);
 assert.equal(reorderEditorCategory(list,'a','unknown'),list);
 assert.equal(reorderEditorCategory(list,'a','a'),list);
});

test('category ordering participates in undo and redo without changing content',async()=>{
 const sections=createHomeSectionsStore(), content=createDigitalContentStore();
 const id=content.add();content.update(id,{category:'lecture-materials'});
 const history=createEditorHistory({sections,digital:content});
 const list=sections.getSnapshot().digital.catalogCategories;
 sections.update('digital',{catalogCategories:reorderEditorCategory(list,'lecture-materials','design',true)});
 await Promise.resolve();
 assert.equal(sections.getSnapshot().digital.catalogCategories[3].id,'lecture-materials');
 assert.equal(content.getSnapshot()[0].category,'lecture-materials');
 history.undo();assert.equal(sections.getSnapshot().digital.catalogCategories[0].id,'lecture-materials');
 history.redo();assert.equal(sections.getSnapshot().digital.catalogCategories[3].id,'lecture-materials');
 assert.equal(content.getSnapshot().length,1);history.dispose();
});
