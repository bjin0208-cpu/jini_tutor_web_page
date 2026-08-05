import React from 'react';
import { ShieldCheck, Award, Users, BookOpen, CheckCircle, Sparkles } from 'lucide-react';
import { instructorInfo } from '../data/courses';

export default function InstructorSection() {
  return (
    <section id="instructor" className="py-24 px-4 sm:px-6 lg:px-8 relative overflow-hidden bg-[#090d16] border-t border-b border-indigo-500/20">
      
      {/* Soft background glow matching 2nd image ambient space */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-[500px] h-[500px] bg-purple-600/15 rounded-full blur-[140px]" />
        <div className="absolute top-1/2 right-1/4 -translate-y-1/2 w-[450px] h-[450px] bg-indigo-600/15 rounded-full blur-[140px]" />
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        
        {/* Section Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-mono mb-4">
            <ShieldCheck className="w-4 h-4 text-amber-400" />
            <span>VERIFIED INSTRUCTOR & CREDENTIALS</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            "전문가 맞아?" 하는 의문,<br />
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-amber-300 via-indigo-300 to-purple-300">
              투명한 이력과 성과로 증명합니다
            </span>
          </h2>
          <p className="mt-4 text-slate-300 text-base max-w-2xl mx-auto font-light">
            지니튜터클래스는 검증되지 않은 수식어를 쓰지 않습니다. 누적 수강생 수, 강의 횟수, 실질적인 비즈니스 성과로 실력을 객관적으로 확인해 드립니다.
          </p>
        </div>

        {/* Content Grid matching Image 2 layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* Left: 1 Large 3D Purple Jelly Card (Instructor Profile) */}
          <div className="lg:col-span-5 relative flex flex-col">
            <div className="jelly-3d-card p-8 rounded-[2.2rem] flex-1 flex flex-col justify-between group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />
              
              <div className="relative z-10">
                {/* Profile Photo Mockup */}
                <div className="relative w-40 h-40 mx-auto mb-6 rounded-3xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-amber-400 p-[3px] shadow-glass-glow">
                  <div className="w-full h-full bg-[#120f38] rounded-[22px] overflow-hidden flex flex-col items-center justify-center p-4 text-center">
                    <span className="text-6xl mb-1">🔮</span>
                    <span className="text-xs font-mono font-semibold text-indigo-300">JINI TUTOR</span>
                  </div>
                  <div className="absolute -bottom-2 -right-2 bg-amber-400 text-slate-950 px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono shadow-lg">
                    VERIFIED ★
                  </div>
                </div>

                <div className="text-center">
                  <h3 className="text-2xl font-bold text-white tracking-tight">{instructorInfo.name}</h3>
                  <p className="text-xs font-mono text-indigo-300 mt-1">{instructorInfo.role}</p>
                  <div className="mt-4 inline-flex items-center px-3.5 py-1 rounded-full bg-purple-950/70 border border-purple-400/40 text-purple-200 text-xs font-mono">
                    <Sparkles className="w-3.5 h-3.5 mr-1 text-amber-400" />
                    <span>실용 지식 & AI 디렉팅 메인 강사</span>
                  </div>
                </div>
              </div>

              {/* Philosophy Quote */}
              <div className="relative z-10 mt-6 p-4 rounded-2xl bg-purple-950/40 border border-purple-400/30 text-slate-200 text-xs italic leading-relaxed text-center">
                {instructorInfo.philosophy}
              </div>
            </div>
          </div>

          {/* Right: 3 Top Stat Cards + 1 Middle Credential Card + 1 Bottom Refund Assurance Card */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
            
            {/* Top Row: 3 Smaller 3D Jelly Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="jelly-3d-card p-5 rounded-[1.8rem] text-center">
                <div className="relative z-10">
                  <Users className="w-6 h-6 text-purple-300 mx-auto mb-2 drop-shadow-[0_0_8px_rgba(168,85,247,0.5)]" />
                  <div className="font-mono text-2xl font-bold text-amber-300">3,400+ 명</div>
                  <div className="text-xs text-slate-300 mt-1">누적 수강생</div>
                </div>
              </div>

              <div className="jelly-3d-card p-5 rounded-[1.8rem] text-center">
                <div className="relative z-10">
                  <BookOpen className="w-6 h-6 text-blue-300 mx-auto mb-2 drop-shadow-[0_0_8px_rgba(96,165,250,0.5)]" />
                  <div className="font-mono text-2xl font-bold text-indigo-200">120+ 회</div>
                  <div className="text-xs text-slate-300 mt-1">기업/기관 출강</div>
                </div>
              </div>

              <div className="jelly-3d-card p-5 rounded-[1.8rem] text-center col-span-2 sm:col-span-1">
                <div className="relative z-10">
                  <Award className="w-6 h-6 text-amber-400 mx-auto mb-2 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]" />
                  <div className="font-mono text-2xl font-bold text-emerald-300">4.98 / 5.0</div>
                  <div className="text-xs text-slate-300 mt-1">평균 강의 평점</div>
                </div>
              </div>
            </div>

            {/* Middle Row: 1 Medium-Wide 3D Jelly Card (Credentials) */}
            <div className="jelly-3d-card p-6 sm:p-7 rounded-[2.2rem] space-y-4">
              <div className="relative z-10">
                <h4 className="font-mono text-sm font-bold text-purple-200 uppercase tracking-wider flex items-center space-x-2 mb-4">
                  <ShieldCheck className="w-4.5 h-4.5 text-amber-400" />
                  <span>검증된 이력 & 공식 라이선스</span>
                </h4>

                <div className="space-y-3">
                  {instructorInfo.credentials.map((cred, idx) => (
                    <div key={idx} className="flex items-start space-x-3 text-xs sm:text-sm text-slate-100">
                      <CheckCircle className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
                      <span className="font-medium">{cred}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom Row: 1 Thin-Wide 3D Jelly Card (100% Refund Assurance) */}
            <div className="jelly-3d-card p-5 rounded-[1.8rem] flex items-center justify-between">
              <div className="relative z-10">
                <h5 className="font-bold text-sm text-amber-300 flex items-center space-x-1.5">
                  <span>🛡️ 100% 안심 수강 보장</span>
                </h5>
                <p className="text-xs text-slate-200 mt-1">온라인 강의는 첫 강 시청 전까지 조건 없이 100% 환불해 드립니다.</p>
              </div>
              <span className="relative z-10 text-3xl drop-shadow-[0_0_12px_rgba(251,191,36,0.6)]">🛡️</span>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
}
