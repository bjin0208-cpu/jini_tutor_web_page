// Local defaults contain category definitions only; no unverified products or prices.
export const defaultDigitalCategories = [
  {id:'lecture-materials', name:'강의 자료', description:'PPT, 강의안, 교육 자료', visible:true},
  {id:'worksheets', name:'실습 활동지', description:'정리수납, 체크리스트, 워크북', visible:true},
  {id:'education', name:'교육용 콘텐츠', description:'수업용 게임, 퀴즈, 활동 자료', visible:true},
  {id:'design', name:'디자인 자료', description:'캐릭터, 색칠공부, 카드뉴스', visible:true},
  {id:'media', name:'음원·영상', description:'교육용 음원, 영상 자료', visible:true},
  {id:'ebooks', name:'전자책·템플릿', description:'전자책, 서식, 업무 양식', visible:true},
];

export const defaultDigitalItems = [];

export const createAboutDraft = () => [{id:'about-page',name:'JT 소개',description:'',visible:true,detail:{showHero:false,showDate:false,sections:[{id:'about-content',title:'',visible:true,hideWhenEmpty:false,elements:[]}]}}];

export function createDigitalContentStore(kind='digital') {
  let items = kind === 'about' ? createAboutDraft() : [];
  const listeners = new Set();
  const set = next => { items = next; listeners.forEach(listener => listener()); };
  return {
    getSnapshot: () => items,
    subscribe: listener => { listeners.add(listener); return () => listeners.delete(listener); },
    update: (id, patch) => set(items.map(item => item.id === id ? {...item, ...patch} : item)),
    add: sourceId => {
      const source = items.find(item => item.id === sourceId);
      const item = source ? structuredClone(source) : kind==='gallery' ? {name:'새 작품',description:'',category:'',detail:{showHero:false,showDate:false,sections:[{id:crypto.randomUUID(),title:'',visible:true,hideWhenEmpty:false,elements:[]}]}} : {name:'새 콘텐츠', description:'설명을 입력하세요.', category:'', priceType:'', price:null, detail:{sections:[{id:crypto.randomUUID(),title:'상세 설명',visible:true,hideWhenEmpty:true,elements:[]},{id:crypto.randomUUID(),title:'미리보기 이미지',visible:true,hideWhenEmpty:true,elements:[]}]}};
      item.id = crypto.randomUUID(); item.visible = true;
      if (source && item.detail?.sections) {
        const remap = new Map();
        item.detail.sections = item.detail.sections.map(section => {
          const id=crypto.randomUUID(); remap.set(section.id,id);
          return {...section,id,elements:(section.elements || []).map(element => {const elementId=crypto.randomUUID(); remap.set(element.id,elementId); return {...element,id:elementId};})};
        });
        const rewrite = fields => Object.fromEntries(Object.entries(fields || {}).map(([key,value]) => [key.split(':').map(part=>remap.get(part) || part).join(':'),value]));
        if(item.fieldStyles) item.fieldStyles=rewrite(item.fieldStyles);
        if(item.deviceFieldStyles) item.deviceFieldStyles=Object.fromEntries(Object.entries(item.deviceFieldStyles).map(([device,fields])=>[device,rewrite(fields)]));
      }
      delete item.href; delete item.catalogHref;
      set([...items,item]); return item.id;
    },
    remove: id => set(items.filter(item => item.id !== id)),
    move: (id, targetId, after=false) => {
      const item = items.find(entry => entry.id === id);
      if (!item || id === targetId || !items.some(entry => entry.id === targetId)) return;
      const next = items.filter(entry => entry.id !== id), index = next.findIndex(entry => entry.id === targetId);
      next.splice(index + (after ? 1 : 0), 0, item); set(next);
    },
    restore: snapshot => set(structuredClone(snapshot)),
    reset: () => set(kind === 'about' ? createAboutDraft() : []),
  };
}
