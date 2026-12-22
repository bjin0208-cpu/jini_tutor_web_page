export const defaultHomeBrand={
  title:'함께 배우고, 함께 만들어가는 곳.',
  description:'작은 호기심이 새로운 가능성이 되도록, JT WITH가 함께합니다.',
  button:{label:'JT에 대해 알아보기',href:'/about'},
  visible:true,
  styles:{},
  sectionStyle:{},
};
export function createHomeBrandStore(){
  let value=structuredClone(defaultHomeBrand);
  const listeners=new Set();
  const set=next=>{value=next;listeners.forEach(listener=>listener());};
  return {
    getSnapshot:()=>value,
    subscribe:listener=>{listeners.add(listener);return()=>listeners.delete(listener);},
    update:patch=>set({...value,...patch}),
    restore:snapshot=>set(structuredClone(snapshot)),
    reset:()=>set(structuredClone(defaultHomeBrand)),
  };
}
