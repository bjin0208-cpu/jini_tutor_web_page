import { defaultGalleryCategories } from './galleryContent.js';
import { defaultDigitalCategories } from './digitalContent.js';
export const defaultHomeSections={
  categories:{title:'당신의 관심이 머무는 곳',description:'배움부터 창작까지, 관심 있는 이야기를 골라보세요.',visible:true,styles:{},sectionStyle:{}},
  gallery:{catalogTitle:'크리에이티브 갤러리',catalogDescription:'JT의 시선으로 담아낸 다양한 창작과 시도를 소개합니다.',catalogCategories:defaultGalleryCategories,styles:{}},
  digital:{catalogTitle:'디지털 콘텐츠',catalogDescription:'일상과 배움에 필요한 디지털 콘텐츠를 만나보세요.',catalogCategories:defaultDigitalCategories,styles:{}},
  programs:{title:'상상을 일상 속 도구로 만들어요.',description:'일상의 작은 불편함과 새로운 아이디어에서 시작된 JT WITH의 프로그램을 만나보세요.',visible:true,styles:{},sectionStyle:{}},
};
export function createHomeSectionsStore(){
  let value=structuredClone(defaultHomeSections);
  const listeners=new Set();
  const set=next=>{value=next;listeners.forEach(listener=>listener());};
  return {
    getSnapshot:()=>value,
    subscribe:listener=>{listeners.add(listener);return()=>listeners.delete(listener);},
    update:(id,patch)=>set({...value,[id]:{...value[id],...patch}}),
    restore:snapshot=>set({...structuredClone(defaultHomeSections),...structuredClone(snapshot)}),
    reset:()=>set(structuredClone(defaultHomeSections)),
  };
}
