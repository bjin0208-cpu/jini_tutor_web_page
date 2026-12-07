import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import JTWith from './JTWith';
import './home-visual-preview.css';

const pages = [['/', '홈'], ['/class', '지니튜터 클래스'], ['/apps', '앱 & 프로그램'], ['/digital', '디지털 콘텐츠'], ['/gallery', '크리에이티브 갤러리'], ['/about', 'JT 소개'], ['/account', '로그인 / 마이페이지'], ['/admin', '관리자']];
const sizes = { desktop: 1440, tablet: 768, mobile: 375 };
const StableJTWith = React.memo(JTWith);
const noAction = () => {};

function validUrl(value) {
  if (!value) return true;
  if (/^\/(?!\/)/.test(value) || /^#[a-z0-9_-]+$/i.test(value)) return true;
  try { const parsed = new URL(value); return ['http:', 'https:'].includes(parsed.protocol) && !!parsed.hostname && !parsed.username && !parsed.password; } catch { return false; }
}

export default function HomeVisualPreview() {
  const [viewport, setViewport] = useState('desktop');
  const [revision, setRevision] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [card, setCard] = useState(null);
  const [linkValue, setLinkValue] = useState('');
  const [linkText, setLinkText] = useState('');
  const [imageSize, setImageSize] = useState(100);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [fontSize, setFontSize] = useState('');
  const [color, setColor] = useState('#333333');
  const [cards, setCards] = useState([]);
  const [gapX, setGapX] = useState('');
  const [gapY, setGapY] = useState('');
  const urls = useRef([]);
  const originals = useRef(new WeakMap());
  const picker = useRef(null);
  const preview = useRef(null);
  const floating = useRef(null);
  const backgroundPending = useRef(false);
  const dragged = useRef(null);

  useEffect(() => () => { urls.current.forEach(URL.revokeObjectURL); }, []);
  const anchor = selected?.element;
  useLayoutEffect(() => {
    if (!anchor) return;
    const update = () => {
      if (!anchor.isConnected) return;
      const rect = anchor.getBoundingClientRect();
      const tool = floating.current?.getBoundingClientRect();
      const w = tool?.width || 320, h = tool?.height || 120;
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - w - 8));
      const top = rect.top >= h + 12 ? rect.top - h - 8 : Math.min(rect.bottom + 8, window.innerHeight - h - 8);
      setPosition({ left, top: Math.max(8, top) });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => { window.removeEventListener('resize', update); window.removeEventListener('scroll', update, true); };
  }, [anchor, selected?.kind, viewport, fullscreen]);

  function reset() { setSelected(null); setCard(null); setCards([]); setGapX(''); setGapY(''); setImageSize(100); setRevision(value => value + 1); }
  function refreshCards() {
    if (!preview.current) return;
    const items = [...preview.current.querySelectorAll('.jt-explore-grid > .jt-explore-card, .jt-featured-grid > .jt-featured-card')];
    items.forEach(item => { item.draggable = true; });
    setCards(items.map((element, i) => ({ element, name: element.querySelector('h3')?.textContent || `카드 ${i + 1}`, hidden: element.style.display === 'none' })));
  }
  useEffect(() => { refreshCards(); }, [revision]);
  function select(event) {
    const target = event.target;
    if (target.isContentEditable) { event.stopPropagation(); return; }
    event.preventDefault(); event.stopPropagation();
    const foundCard = target.closest('.jt-explore-card, .jt-featured-card');
    setCard(foundCard || null);
    const image = target.closest('img');
    if (image) {
      if (!originals.current.has(image)) originals.current.set(image, { src: image.getAttribute('src'), width: image.style.width, maxWidth: image.style.maxWidth, visibility: image.style.visibility });
      setImageSize(100); setSelected({ kind: 'image', element: image }); return;
    }
    const placeholder = target.closest('.jt-featured-icon');
    if (placeholder) { setSelected({kind:'placeholder', element:placeholder}); return; }
    const editable = target.closest('h1,h2,h3,p,.jt-featured-status');
    if (editable) {
      const computed = getComputedStyle(editable);
      setFontSize(Math.round(parseFloat(computed.fontSize)) || '');
      editable.contentEditable = 'true';
      setSelected({ kind: 'text', element: editable });
      editable.focus(); return;
    }
    const link = target.closest('a');
    if (link) {
      setLinkValue(link.getAttribute('href') || '');
      setLinkText(Array.from(link.childNodes).filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent).join('').trim());
      setSelected({ kind: 'link', element: link });
    }
  }
  function finish(event) {
    if (event.target.isContentEditable && !floating.current?.contains(event.relatedTarget)) event.target.contentEditable = 'false';
  }
  function keyDown(event) {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229 || !event.target.isContentEditable) return;
    event.preventDefault();
    document.execCommand('insertLineBreak');
  }
  function replaceImage(event) {
    const file = event.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file); urls.current.push(url);
    if (backgroundPending.current) {
      const hero = preview.current?.querySelector('.jt-hero');
      if (hero) hero.style.backgroundImage = `url("${url}")`;
      backgroundPending.current = false;
    } else if (selected?.kind === 'image' && anchor?.isConnected) anchor.src = url;
    else if (selected?.kind === 'placeholder' && anchor?.isConnected) {
      const image = document.createElement('img'); image.src = url; image.alt = ''; image.loading = 'lazy';
      anchor.replaceChildren(image); originals.current.set(image, {src:url,width:'',maxWidth:'',visibility:''}); setSelected({kind:'image',element:image});
    }
    event.target.value = '';
  }
  function changeLink() {
    const value = linkValue.trim();
    if (!validUrl(value)) { window.alert('올바른 내부 주소 또는 http/https 주소를 입력하세요.'); return; }
    if (value) anchor.setAttribute('href', value); else anchor.removeAttribute('href');
    const text = Array.from(anchor.childNodes).find(node => node.nodeType === Node.TEXT_NODE);
    if (text) text.textContent = linkText;
    setSelected(null);
  }
  function addCard(selector, cloneSource) {
    const grid = preview.current?.querySelector(selector);
    const source = cloneSource || grid?.querySelector(selector === '.jt-explore-grid' ? '.jt-explore-card' : '.jt-featured-card');
    if (!grid || !source) { window.alert('기준 카드가 없어 추가할 수 없습니다.'); return; }
    const copy = source.cloneNode(true);
    copy.style.display = '';
    copy.draggable = true;
    copy.querySelectorAll('[contenteditable]').forEach(item => item.removeAttribute('contenteditable'));
    if (!cloneSource) {
      const title = copy.querySelector('h3'), description = copy.querySelector('.jt-card-body p, .jt-featured-content p');
      if (title) title.textContent = '새 카드 제목';
      if (description) description.textContent = '설명을 입력하세요.';
    }
    grid.appendChild(copy);
    setSelected(null); setCard(copy); refreshCards();
  }
  function setVisibility(element, visible) { element.style.display = visible ? '' : 'none'; if (!visible) { setSelected(null); setCard(null); } refreshCards(); }
  function deleteCard() {
    if (!card || !window.confirm('이 시험 화면에서 카드를 삭제할까요? 원본 이미지와 DB 데이터는 삭제되지 않습니다.')) return;
    card.remove(); setSelected(null); setCard(null); refreshCards();
  }
  function dragStart(event) {
    const item = event.target.closest('.jt-explore-card, .jt-featured-card');
    if (!item || event.target.isContentEditable) { event.preventDefault(); return; }
    dragged.current = item; event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', 'card');
  }
  function drop(event) {
    const target = event.target.closest('.jt-explore-card, .jt-featured-card');
    if (!target || !dragged.current || target.parentElement !== dragged.current.parentElement || target === dragged.current) return;
    event.preventDefault(); event.stopPropagation();
    const rect = target.getBoundingClientRect();
    const after = event.clientY > rect.top + rect.height / 2 || (Math.abs(event.clientY - (rect.top + rect.height / 2)) < rect.height / 3 && event.clientX > rect.left + rect.width / 2);
    target.parentElement.insertBefore(dragged.current, after ? target.nextSibling : target);
    dragged.current = null; setSelected(null); refreshCards();
  }
  function moveCard(direction) {
    if (!card?.parentElement) return;
    const sibling = direction < 0 ? card.previousElementSibling : card.nextElementSibling;
    if (!sibling) return;
    if (direction < 0) card.parentElement.insertBefore(card, sibling); else card.parentElement.insertBefore(sibling, card);
    setSelected(null);
  }
  const format = (property, value) => { if (selected?.kind === 'text') { anchor.style.setProperty(property.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`), value, 'important'); anchor.focus(); } };

  return <section className={`home-visual-editor ${fullscreen ? 'home-visual-fullscreen' : ''}`}>
    <p>로컬 시험 화면입니다. 문구나 이미지를 눌러 수정하세요. 변경 내용은 저장되거나 공개되지 않습니다.</p>
    <div className="home-visual-toolbar">
      {[['desktop', 'PC'], ['tablet', '태블릿'], ['mobile', '모바일']].map(([value, label]) => <button key={value} type="button" aria-pressed={viewport === value} onClick={() => { setSelected(null); setViewport(value); }}>{label}</button>)}
      <button type="button" onClick={() => { setSelected(null); setFullscreen(value => !value); }}>{fullscreen ? '기존 화면으로' : '전체화면'}</button>
      <button type="button" onClick={reset}>편집 취소</button>
      <button type="button" onClick={() => { backgroundPending.current = true; picker.current?.click(); }}>배경 이미지 교체</button>
      <button type="button" onClick={() => addCard('.jt-explore-grid')}>카테고리 추가</button>
      <button type="button" onClick={() => addCard('.jt-featured-grid')}>프로그램 추가</button>
      <label>가로 간격(px) <input type="number" min="0" max="80" value={gapX} placeholder="기본" onChange={e => { const value=e.target.value; setGapX(value); if (value === '' || (+value >= 0 && +value <= 80)) preview.current?.querySelectorAll('.jt-explore-grid,.jt-featured-grid').forEach(grid => { grid.style.columnGap = value === '' ? '' : `${value}px`; }); }} /></label>
      <label>세로 간격(px) <input type="number" min="0" max="80" value={gapY} placeholder="기본" onChange={e => { const value=e.target.value; setGapY(value); if (value === '' || (+value >= 0 && +value <= 80)) preview.current?.querySelectorAll('.jt-explore-grid,.jt-featured-grid').forEach(grid => { grid.style.rowGap = value === '' ? '' : `${value}px`; }); }} /></label>
      <button type="button" onClick={() => { setGapX(''); setGapY(''); preview.current?.querySelectorAll('.jt-explore-grid,.jt-featured-grid').forEach(grid => { grid.style.columnGap = ''; grid.style.rowGap = ''; }); }}>간격 기본값</button>
    </div>
    {cards.some(item => item.hidden) && <div className="home-visual-toolbar"><span>숨겨진 카드:</span>{cards.filter(item => item.hidden).map((item, index) => <button key={index} type="button" onClick={() => setVisibility(item.element, true)}>{item.name} 다시 표시</button>)}</div>}
    <p>저장·공개·버전 복원은 아직 연결되지 않았습니다. 버튼을 선택하면 링크를 설정할 수 있습니다.</p>
    <input ref={picker} type="file" accept="image/*" hidden onChange={replaceImage} />
    <div ref={preview} className="home-visual-preview" onClickCapture={select} onBlurCapture={finish} onKeyDownCapture={keyDown} onDragStartCapture={dragStart} onDragOverCapture={event => { if (dragged.current) event.preventDefault(); }} onDropCapture={drop} onDragEndCapture={() => { dragged.current = null; }}>
      <div key={revision} style={{ width: sizes[viewport], maxWidth: viewport === 'desktop' ? '100%' : undefined, margin: '0 auto' }}><StableJTWith path="/" onAccount={noAction} onAdmin={noAction} /></div>
    </div>
    {selected && createPortal(<div ref={floating} className="home-visual-floating" style={{ top: position.top, left: position.left }} role="toolbar" aria-label="선택한 요소 편집 도구">
      {selected.kind === 'text' && <>
        <strong>문구</strong>
        <label>글꼴 <select defaultValue="" onChange={e => format('fontFamily', e.target.value)}><option value="">기존 글꼴</option><option value="Pretendard, sans-serif">프리텐다드</option><option value="'Noto Serif KR', serif">Noto Serif KR</option><option value="'Nanum Gothic', sans-serif">나눔고딕</option></select></label>
        <label>크기 <input type="number" min="12" max="120" value={fontSize} onChange={e => { setFontSize(e.target.value); if (+e.target.value >= 12 && +e.target.value <= 120) format('fontSize', `${e.target.value}px`); }} /></label>
        <label>굵기 <select defaultValue="" onChange={e => format('fontWeight', e.target.value)}><option value="">기존</option><option value="400">보통</option><option value="600">약간 굵게</option><option value="700">굵게</option><option value="800">더 굵게</option></select></label>
        <label>색상 <input type="color" value={color} onChange={e => { setColor(e.target.value); format('color', e.target.value); }} /></label>
        <label>정렬 <select defaultValue="" onChange={e => format('textAlign', e.target.value)}><option value="">기존</option><option value="left">왼쪽</option><option value="center">가운데</option><option value="right">오른쪽</option></select></label>
        <span>줄바꿈: Enter</span>
      </>}
      {selected.kind === 'image' && <><strong>이미지</strong><button type="button" onClick={() => { backgroundPending.current = false; picker.current?.click(); }}>교체</button>
        <label>크기 <input type="range" min="50" max="150" value={imageSize} onChange={e => { const value = Number(e.target.value); setImageSize(value); anchor.style.width = `${value}%`; anchor.style.maxWidth = '100%'; }} /> {imageSize}%</label>
        <button type="button" onClick={() => { anchor.style.visibility = anchor.style.visibility === 'hidden' ? 'visible' : 'hidden'; }}>표시/숨김</button>
        <button type="button" onClick={() => { const original = originals.current.get(anchor); if (original) { anchor.setAttribute('src', original.src); Object.assign(anchor.style, { width: original.width, maxWidth: original.maxWidth, visibility: original.visibility }); setImageSize(100); } }}>초기화</button></>}
      {selected.kind === 'placeholder' && <><strong>프로그램 이미지</strong><button type="button" onClick={() => { backgroundPending.current = false; picker.current?.click(); }}>이미지 선택</button></>}
      {selected.kind === 'link' && <><strong>버튼 및 링크</strong><label>문구 <input value={linkText} onChange={e => setLinkText(e.target.value)} /></label>
        <label>내부 메뉴 <select value={pages.some(([path]) => path === linkValue) ? linkValue : ''} onChange={e => setLinkValue(e.target.value)}><option value="">선택하세요</option>{pages.map(([path, name]) => <option key={path} value={path}>{name}</option>)}</select></label>
        <label>주소 <input value={linkValue} onChange={e => setLinkValue(e.target.value)} placeholder="https:// 또는 내부 주소" /></label>
        <button type="button" onClick={() => setLinkValue('')}>링크 해제</button><button type="button" onClick={changeLink}>변경사항 적용</button>
        <button type="button" onClick={() => { const value = linkValue.trim(); if (!value || !validUrl(value)) { window.alert('테스트할 올바른 주소를 입력하세요.'); return; } window.open(value, '_blank', 'noopener,noreferrer'); }}>새 탭에서 연결 테스트</button></>}
      {card && <><button type="button" onClick={() => moveCard(-1)}>카드 앞으로</button><button type="button" onClick={() => moveCard(1)}>카드 뒤로</button><button type="button" onClick={() => setVisibility(card, false)}>카드 숨기기</button><button type="button" onClick={() => addCard(card.closest('.jt-explore-grid') ? '.jt-explore-grid' : '.jt-featured-grid', card)}>카드 복제</button><button type="button" onClick={deleteCard}>카드 삭제</button></>}
      <button type="button" onClick={() => setSelected(null)}>닫기</button>
    </div>, document.body)}
  </section>;
}
