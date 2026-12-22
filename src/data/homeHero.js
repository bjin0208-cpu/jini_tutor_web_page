// The current homepage is the baseline; editor changes stay in a separate store.
export const defaultHomeHero = {
  overline: [{ text: 'CREATE · LEARN · SHARE' }],
  title: [{ text: '일상을 더 다채롭게,' }, { break: true }, { text: '가능성을 함께.', emphasis: true }],
  description: [{ text: '배움과 창작, 그리고 새로운 아이디어가 만나는 곳.' }, { break: true }, { text: 'JT WITH에서 일상의 작은 변화를 시작해 보세요.' }],
  image: { src: '/images/jt-with-hero-feature.png', alt: 'AI 노트북과 책, 전구, 그림 도구, 집을 담은 창작 이미지' },
  backgroundImage: null,
  styles: { title: {}, description: {}, image: {} },
  buttons: {
    primary: { label: '앱 & 프로그램 둘러보기', href: '/apps' },
    secondary: { label: 'JT WITH 소개', href: '/about' },
  },
};

export function createHomeHeroStore() {
  let value = structuredClone(defaultHomeHero);
  const listeners = new Set();
  return {
    getSnapshot: () => value,
    subscribe: listener => { listeners.add(listener); return () => listeners.delete(listener); },
    update: patch => { value = { ...value, ...patch }; listeners.forEach(listener => listener()); },
    restore: snapshot => { value = structuredClone(snapshot); listeners.forEach(listener => listener()); },
    reset: () => { value = structuredClone(defaultHomeHero); listeners.forEach(listener => listener()); },
  };
}
