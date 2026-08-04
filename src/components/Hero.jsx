import React, { useState, useEffect } from 'react';
import { Sparkles, Play, ShieldCheck, ArrowRight } from 'lucide-react';
import { categories } from '../data/courses';

export default function Hero({ onSelectCategory, onScrollToCourses, onOpenSample }) {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e) => {
      const { innerWidth, innerHeight } = window;
      // Normalize mouse coordinates between -1 and 1
      const x = (e.clientX / innerWidth - 0.5) * 2;
      const y = (e.clientY / innerHeight - 0.5) * 2;
      setMousePos({ x, y });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <section id="hero" className="relative min-h-[90vh] flex flex-col justify-center items-center py-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
      
      {/* Background Attached Image Layer */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <img
          src="/images/hero-bg.png"
          alt="Hero Background"
          className="w-full h-full object-cover object-center opacity-95"
        />
        {/* Seamless dark blend at the bottom */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-[#090d16]" />
      </div>

      {/* Background Parallax Neon Orbs */}
      <div 
        className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-600/20 rounded-full blur-[120px] pointer-events-none transition-transform duration-200 ease-out"
        style={{
          transform: `translate(${mousePos.x * -35}px, ${mousePos.y * -35}px)`,
        }}
      />
      <div 
        className="absolute bottom-1/3 right-1/4 w-80 h-80 bg-blue-500/20 rounded-full blur-[100px] pointer-events-none transition-transform duration-200 ease-out"
        style={{
          transform: `translate(${mousePos.x * 45}px, ${mousePos.y * 45}px)`,
        }}
      />
      <div 
        className="absolute top-1/2 right-10 w-64 h-64 bg-amber-500/15 rounded-full blur-[90px] pointer-events-none transition-transform duration-200 ease-out"
        style={{
          transform: `translate(${mousePos.x * -20}px, ${mousePos.y * -20}px)`,
        }}
      />

      {/* Hero Badge */}
      <div className="relative z-10 inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-amber-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-mono mb-8 backdrop-blur-md animate-float">
        <Sparkles className="w-4 h-4 text-amber-400 animate-spin-slow" />
        <span>3D 크리스탈 유리아트 스타일 프리미엄 에듀 스페이스</span>
      </div>

      {/* Main Title */}
      <h1 className="relative z-10 text-4xl sm:text-6xl lg:text-7xl font-extrabold text-center tracking-tight max-w-5xl leading-tight sm:leading-none mb-6">
        <span className="block text-slate-100 drop-shadow-md text-2xl sm:text-4xl lg:text-5xl mb-3 font-bold">
          마음속에 묻어둔 꿈, 아직 그대로인가요?
        </span>
        <span className="bg-clip-text text-transparent bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 gold-glow-text drop-shadow-lg">
          지금 다시 꺼내보세요.
        </span>
      </h1>

      {/* Subtitle */}
      <p className="relative z-10 text-slate-300 text-base sm:text-xl text-center max-w-3xl font-normal mb-12 leading-relaxed drop-shadow">
        취미 생활부터 자격증 취득까지, 당신의 새로운 도전을 함께합니다.
      </p>

      {/* CTA Button Group */}
      <div className="relative z-10 flex flex-col sm:flex-row items-center gap-4 mb-16">
        <button
          onClick={onScrollToCourses}
          className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-blue-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold text-base shadow-glass-glow flex items-center justify-center space-x-2 transition-all active:scale-95 group"
        >
          <span>클래스 전체 둘러보기</span>
          <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </button>

        <button
          onClick={onOpenSample}
          className="w-full sm:w-auto px-8 py-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 font-semibold text-base backdrop-blur-md flex items-center justify-center space-x-2 transition-all active:scale-95"
        >
          <Play className="w-5 h-5 text-amber-400 fill-amber-400" />
          <span>무료 맛보기 1강 보기</span>
        </button>
      </div>

      {/* Category Square Cards with clean full image display without cropping or bottom darkening */}
      <div className="relative z-10 w-full max-w-5xl">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 px-2">
          {categories.filter(c => c.id !== 'all').map((cat) => (
            <div
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className="relative aspect-square rounded-[36px] overflow-hidden cursor-pointer group transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-indigo-500/30"
              style={{
                transform: `perspective(1000px) rotateX(${mousePos.y * -2}deg) rotateY(${mousePos.x * 2}deg)`,
              }}
            >
              <img
                src={cat.image}
                alt={cat.name}
                className="w-full h-full object-cover rounded-[36px] block group-hover-shake"
              />
            </div>
          ))}
        </div>
      </div>

    </section>
  );
}
