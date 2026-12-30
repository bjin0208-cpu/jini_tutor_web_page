import test from 'node:test';
import assert from 'node:assert/strict';
import { createHomeCategoryStore, defaultHomeCategories } from '../src/data/homeCategories.js';
import { createHomeProgramStore, defaultHomePrograms, orderHomePrograms } from '../src/data/homePrograms.js';
import { createHomeBrandStore, defaultHomeBrand } from '../src/data/homeBrand.js';
import { createHomeSharedStore, defaultHomeShared } from '../src/data/homeShared.js';
import { createHomeSectionsStore, defaultHomeSections } from '../src/data/homeSections.js';
import { clearStyleField, resolveStyleGroups, resolvedFieldStyles, normalizeHeroImageStyle, patchScopedGroup, patchScopedFlat, hasStyleOverride } from '../src/data/responsiveStyles.js';
import { richTextHtml } from '../src/data/richText.js';
import { createHomeHeroStore } from '../src/data/homeHero.js';
import { createEditorHistory } from '../src/data/editorHistory.js';

test('category copies have distinct IDs and independent data through hide, move and removal',()=>{
  const store=createHomeCategoryStore(),original=store.getSnapshot()[0].id;
  store.update(original,{fieldStyles:{title:{color:'red'}}});
  const copy=store.add(original);
  assert.notEqual(copy,original);
  store.update(copy,{fieldStyles:{title:{color:'blue'}},visible:false});
  assert.equal(store.getSnapshot().find(item=>item.id===original).fieldStyles.title.color,'red');
  store.move(copy,original);
  assert.equal(store.getSnapshot()[0].id,copy);
  assert.equal(store.getSnapshot()[0].visible,false);
  store.remove(copy);
  assert.equal(store.getSnapshot().length,4);
  store.reset();
  assert.deepEqual(store.getSnapshot(),defaultHomeCategories);
});

test('program copy has its own default detail target and distinct ID',()=>{
  const store=createHomeProgramStore(),original=store.getSnapshot()[0].id;
  const copy=store.add(original);
  assert.notEqual(copy,original);
  assert.equal(store.getSnapshot().find(item=>item.id===copy).href,undefined);
  store.update(copy,{name:'별도 프로그램'});
  assert.equal(store.getSnapshot()[0].name,defaultHomePrograms[0].name);
  store.remove(copy);
  store.reset();
  assert.deepEqual(store.getSnapshot(),defaultHomePrograms);
});

test('draft data is isolated from defaults and the administrator footer entry is protected',()=>{
  const brand=createHomeBrandStore(),shared=createHomeSharedStore(),sections=createHomeSectionsStore();
  brand.update({title:'시험',visible:false});
  sections.update('categories',{title:'별도 제목'});
  shared.addFooterLink('about');
  const added=shared.getSnapshot().footer.links[1].id;
  shared.updateLink('footer',added,{label:'새 링크',href:'/apps'});
  shared.moveFooterLink(added,1);
  assert.equal(shared.getSnapshot().footer.links[2].label,'새 링크');
  shared.removeFooterLink('admin');
  assert.ok(shared.getSnapshot().footer.links.some(link=>link.id==='admin'));
  shared.updateLink('footer','admin',{href:'/apps'});
  shared.updateLink('header','admin',{href:'/apps'});
  assert.equal(shared.getSnapshot().footer.links.find(link=>link.id==='admin').href,'/admin');
  assert.equal(shared.getSnapshot().header.shortcuts.find(link=>link.id==='admin').href,'/admin');
  assert.equal(defaultHomeBrand.title,'함께 배우고, 함께 만들어가는 곳.');
  assert.equal(defaultHomeSections.categories.title,'당신의 관심이 머무는 곳');
  brand.reset();shared.reset();sections.reset();
  assert.deepEqual(brand.getSnapshot(),defaultHomeBrand);
  assert.deepEqual(shared.getSnapshot(),defaultHomeShared);
  assert.deepEqual(sections.getSnapshot(),defaultHomeSections);
});

test('device-specific values override only their own common properties',()=>{
  const common={title:{color:'blue','font-size':'40px'}};
  const devices={mobile:{title:{color:'red'}}};
  assert.deepEqual(resolveStyleGroups(common,devices,'mobile').title,{color:'red','font-size':'40px'});
  assert.deepEqual(resolveStyleGroups(common,devices,'desktop').title,{color:'blue','font-size':'40px'});
  assert.deepEqual(resolvedFieldStyles({borderWidth:'2px'},{mobile:{borderWidth:'4px'}},'mobile'),{borderWidth:'4px'});
  assert.equal(common.title.color,'blue');
});

test('independent drafts preserve card identity, visibility and ordering without changing public defaults',()=>{
  for (const [create,defaults] of [[createHomeCategoryStore,defaultHomeCategories],[createHomeProgramStore,defaultHomePrograms]]) {
    const draft=create(), other=create(), first=draft.getSnapshot()[0].id, second=draft.getSnapshot()[1].id;
    const added=draft.add(),copy=draft.add(first);
    assert.equal(new Set(draft.getSnapshot().map(item=>item.id)).size,draft.getSnapshot().length);
    draft.update(first,{visible:false,cardStyle:{borderWidth:'3px'},deviceCardStyles:{mobile:{borderWidth:'5px'}}});
    draft.move(copy,second); draft.remove(added);
    const item=draft.getSnapshot().find(entry=>entry.id===first);
    assert.equal(item.visible,false);
    assert.equal(resolvedFieldStyles(item.cardStyle,item.deviceCardStyles,'mobile').borderWidth,'5px');
    assert.equal(resolvedFieldStyles(item.cardStyle,item.deviceCardStyles,'desktop').borderWidth,'3px');
    draft.update(first,{deviceCardStyles:{mobile:{}}});
    assert.equal(resolvedFieldStyles(draft.getSnapshot().find(entry=>entry.id===first).cardStyle,draft.getSnapshot().find(entry=>entry.id===first).deviceCardStyles,'mobile').borderWidth,'3px');
    assert.deepEqual(other.getSnapshot(),defaults);
  }
});


test('editable text preserves emphasis and line breaks while escaping input',()=>{
  assert.equal(richTextHtml([{text:'안녕 <script>'},{break:true},{text:'함께 & 계속',emphasis:true}]),'안녕 &lt;script&gt;<br><em>함께 &amp; 계속</em>');
  assert.equal(richTextHtml('"quoted"'), '&quot;quoted&quot;');
});


test('resetting an image removes image overrides without changing other styles',()=>{
  const item={fieldStyles:{image:{width:'90%'},title:{color:'red'}},deviceFieldStyles:{mobile:{image:{visibility:'hidden'},title:{color:'blue'}},desktop:{image:{width:'120%'}}}};
  const result=clearStyleField(item,'fieldStyles','deviceFieldStyles','image');
  assert.deepEqual(result,{fieldStyles:{title:{color:'red'}},deviceFieldStyles:{mobile:{title:{color:'blue'}},desktop:{}}});
  assert.deepEqual(item.fieldStyles.image,{width:'90%'});
});


test('legacy hero scaling is rendered within its column without cropping',()=>{
  const old={scale:'1.5','clip-path':'inset(16.6667%)',visibility:'visible'};
  const normalized=normalizeHeroImageStyle(old);
  assert.equal(normalized.width,'100.00%');
  assert.equal(normalized.scale,'1');
  assert.equal(normalized['clip-path'],'none');
  assert.equal(normalized.visibility,'visible');
  assert.equal(old.scale,'1.5');
  assert.equal(normalizeHeroImageStyle({...old,'--editor-image-scale':'1.1'})['clip-path'],'none');
});


test('global application clears only matching overrides, device changes leave other devices intact',()=>{
  const item={styles:{title:{color:'black',fontSize:'20px'}},deviceStyles:{desktop:{title:{color:'red',fontSize:'30px'}},tablet:{title:{color:'blue'}},mobile:{title:{color:'green',fontSize:'25px'}}}};
  const mobile=patchScopedGroup(item,'title',{color:'orange'},'styles','deviceStyles','mobile');
  assert.equal(mobile.deviceStyles.desktop.title.color,'red');assert.equal(item.styles.title.color,'black');
  const all=patchScopedGroup({...item,...mobile},'title',{color:'purple'},'styles','deviceStyles','common');
  assert.equal(all.styles.title.color,'purple');
  assert.equal(all.deviceStyles.desktop.title.color,undefined);assert.equal(all.deviceStyles.desktop.title.fontSize,'30px');
  assert.equal(all.deviceStyles.mobile.title.color,undefined);assert.equal(all.deviceStyles.mobile.title.fontSize,'25px');
  const flat=patchScopedFlat({cardStyle:{borderWidth:'2px'},deviceCardStyles:{mobile:{borderWidth:'5px',borderRadius:'9px'}}},{borderWidth:'3px'},'cardStyle','deviceCardStyles','common');
  assert.deepEqual(flat.deviceCardStyles.mobile,{borderRadius:'9px'});
});


test('history restores independent data, groups slider steps and clears redo after a new edit',async()=>{
  const hero=createHomeHeroStore(),categories=createHomeCategoryStore();let group=null, clock=0;
  const history=createEditorHistory({hero,categories},{group:()=>group,now:()=>clock});
  assert.deepEqual(history.status(),{canUndo:false,canRedo:false});
  const id=categories.add(); await Promise.resolve();
  categories.update(id,{title:'변경',image:'blob:test'});await Promise.resolve();
  categories.remove(id);await Promise.resolve();
  assert.equal(history.undo(),true);assert.equal(categories.getSnapshot().find(x=>x.id===id).image,'blob:test');
  assert.equal(history.undo(),true);assert.equal(categories.getSnapshot().find(x=>x.id===id).title,'새 카드 제목');
  assert.equal(history.redo(),true);assert.equal(categories.getSnapshot().find(x=>x.id===id).title,'변경');
  group='slider';clock=100;hero.update({styles:{image:{scale:'1.1'}}});await Promise.resolve();
  clock=300;hero.update({styles:{image:{scale:'1.2'}}});await Promise.resolve();
  assert.equal(history.status().canRedo,false);history.undo();
  assert.equal(hero.getSnapshot().styles.image.scale,undefined);
  history.redo();assert.equal(hero.getSnapshot().styles.image.scale,'1.2');
  history.dispose();
});


test('restore availability follows the selected device override rather than edit history',()=>{
  const devices={desktop:{title:{color:'red'}},mobile:{title:{fontSize:'25px'}}};
  assert.equal(hasStyleOverride(devices.desktop.title,['color']),true);
  assert.equal(hasStyleOverride(devices.mobile.title,['color']),false);
  assert.equal(hasStyleOverride(devices.mobile.title,['fontSize']),true);
  assert.equal(hasStyleOverride({},['color']),false);
  assert.equal(hasStyleOverride(devices.desktop.title,null),false);
});


test('home ordering is independent and program detail blocks retain distinct IDs',()=>{
  const store=createHomeProgramStore(),original=store.getSnapshot().map(item=>item.id);
  store.moveHome(original[3],original[0]);
  assert.deepEqual(store.getSnapshot().map(item=>item.id),original);
  assert.deepEqual(orderHomePrograms(store.getSnapshot()).map(item=>item.id),[original[3],...original.slice(0,3)]);
  store.update(original[0],{homeVisible:false,detail:{sections:[{id:'s1',title:'소개',elements:[{id:'e1',type:'text',text:'원본'}]}]}});
  const copy=store.add(original[0]);
  assert.equal(store.getSnapshot().find(item=>item.id===original[0]).homeVisible,false);
  assert.equal(store.getSnapshot().find(item=>item.id===copy).detail.sections[0].elements[0].text,'원본');
});


test('a long image gesture is one undo step and the next gesture is separate',async()=>{
  const hero=createHomeHeroStore();let group='gesture:first',clock=0;
  const history=createEditorHistory({hero},{group:()=>group,now:()=>clock});
  hero.update({backgroundImage:'first'});await Promise.resolve();
  clock=2000;hero.update({backgroundImage:'second'});await Promise.resolve();
  group='gesture:second';clock=4000;hero.update({backgroundImage:'third'});await Promise.resolve();
  assert.equal(history.undo(),true);assert.equal(hero.getSnapshot().backgroundImage,'second');
  assert.equal(history.undo(),true);assert.notEqual(hero.getSnapshot().backgroundImage,'first');
  history.dispose();
});
