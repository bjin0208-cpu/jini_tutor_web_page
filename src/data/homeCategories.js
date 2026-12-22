export const defaultHomeCategories = [
  {id:'category-class',title:'지니튜터 클래스',subtitle:'배움의 즐거움',desc:'일상과 작업에 도움이 되는 배움을 만나보세요.',href:'/class',image:'/images/category-class.webp',label:'CLASS'},
  {id:'category-apps',title:'앱 & 프로그램',subtitle:'아이디어를 도구로',desc:'생각에서 시작해 직접 만든 도구들을 소개합니다.',href:'/apps',image:'/images/category-apps.webp',label:'TOOLS'},
  {id:'category-digital',title:'디지털 콘텐츠',subtitle:'필요할 때 꺼내 쓰는',desc:'창작과 일상을 위한 디지털 콘텐츠를 준비합니다.',href:'/digital',image:'/images/category-digital.webp',label:'CONTENTS'},
  {id:'category-gallery',title:'크리에이티브 갤러리',subtitle:'작은 영감의 모음',desc:'다양한 시도와 창작의 기록을 담습니다.',href:'/gallery',image:'/images/category-gallery.webp',label:'GALLERY'},
];

export function createHomeCategoryStore() {
  let items = structuredClone(defaultHomeCategories);
  const listeners = new Set();
  const set = next => { items = next; listeners.forEach(listener => listener()); };
  return {
    getSnapshot: () => items,
    subscribe: listener => { listeners.add(listener); return () => listeners.delete(listener); },
    update: (id, patch) => set(items.map(item => item.id === id ? {...item,...patch} : item)),
    add: sourceId => {
      const source = items.find(item => item.id === sourceId) || defaultHomeCategories[0];
      const copy = structuredClone(source);
      copy.id = crypto.randomUUID();
      copy.visible = true;
      if (!sourceId) { copy.title = '새 카드 제목'; copy.desc = '설명을 입력하세요.'; }
      set([...items, copy]);
      return copy.id;
    },
    remove: id => set(items.filter(item => item.id !== id)),
    move: (id, targetId, after = false) => {
      const item = items.find(entry => entry.id === id);
      if (!item || id === targetId || !items.some(entry => entry.id === targetId)) return;
      const next = items.filter(entry => entry.id !== id);
      const index = next.findIndex(entry => entry.id === targetId);
      next.splice(index + (after ? 1 : 0), 0, item);
      set(next);
    },
    restore: snapshot => set(structuredClone(snapshot)),
    reset: () => set(structuredClone(defaultHomeCategories)),
  };
}
