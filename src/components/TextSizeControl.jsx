import React, { useState } from 'react';
const SIZE_KEY = 'jt-with-text-size';
const FONT_KEY = 'jt-with-font';
const options = [['100', '기본'], ['115', '크게'], ['130', '아주 크게']];
const fonts = [['pretendard', 'Pretendard'], ['noto-serif-kr', 'Noto Serif KR'], ['nanum-gothic', '나눔고딕']];
function readSetting(key, valid, fallback) {
  try { const stored = localStorage.getItem(key); const value = key === FONT_KEY ? ({ 'nanum-myeongjo': 'noto-serif-kr', 'nanum-square-round': 'nanum-gothic' }[stored] || stored) : stored; return valid.some(([item]) => item === value) ? value : fallback; }
  catch { return fallback; }
}
export default function TextSizeControl() {
  const [size, setSize] = useState(() => readSetting(SIZE_KEY, options, '100'));
  const [font, setFont] = useState(() => readSetting(FONT_KEY, fonts, 'pretendard'));
  function apply(nextSize, nextFont) {
    setSize(nextSize); setFont(nextFont);
    document.documentElement.style.fontSize = `${16 * Number(nextSize) / 100}px`;
    document.documentElement.dataset.jtFont = nextFont;
    try { localStorage.setItem(SIZE_KEY, nextSize); localStorage.setItem(FONT_KEY, nextFont); } catch { /* Current session remains usable. */ }
  }
  return <div className="jt-text-size" aria-label="화면 설정">
    <div className="jt-setting-group" role="group" aria-label="글자 크기"><span>글자 크기</span>{options.map(([value,label])=><button key={value} type="button" aria-pressed={size === value} onClick={() => apply(value,font)}>{label} <span>{value}%</span></button>)}</div>
    <div className="jt-setting-group"><label htmlFor="jt-font-choice">글꼴</label><select id="jt-font-choice" value={font} onChange={e => apply(size,e.target.value)}>{fonts.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></div>
    <button type="button" onClick={() => apply('100','pretendard')}>기본 설정으로 되돌리기</button>
  </div>;
}
