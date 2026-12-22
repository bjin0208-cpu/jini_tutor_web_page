import test from 'node:test';
import assert from 'node:assert/strict';
import { createHomeCategoryStore, defaultHomeCategories } from '../src/data/homeCategories.js';
import { createHomeProgramStore, defaultHomePrograms } from '../src/data/homePrograms.js';
import { createHomeBrandStore, defaultHomeBrand } from '../src/data/homeBrand.js';
import { createHomeSharedStore, defaultHomeShared } from '../src/data/homeShared.js';
import { createHomeSectionsStore, defaultHomeSections } from '../src/data/homeSections.js';
import { resolveStyleGroups, resolvedFieldStyles } from '../src/data/responsiveStyles.js';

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

test('program copy retains its target without sharing its original ID',()=>{
  const store=createHomeProgramStore(),original=store.getSnapshot()[0].id;
  const copy=store.add(original);
  assert.notEqual(copy,original);
  assert.equal(store.getSnapshot().find(item=>item.id===copy).href,'/apps#jini-luckybox');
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
