import React, { useState } from 'react';
import { Star, MessageSquareQuote, CheckCircle, PenSquare, Upload, X, Image as ImageIcon, Sparkles, Check } from 'lucide-react';
import { reviewsData, coursesData } from '../data/courses';

export default function MarqueeReviews() {
  const [reviews, setReviews] = useState(reviewsData);
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [course, setCourse] = useState(coursesData[0]?.title || 'ChatGPT & Claude 비즈니스');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [submittedMessage, setSubmittedMessage] = useState('');

  // Duplicate array for seamless infinite marquee effect
  const marqueeItems = [...reviews, ...reviews];

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPhoto(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const removePhoto = () => {
    setPhoto(null);
    setPhotoPreview(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      alert('후기 내용을 입력해 주세요.');
      return;
    }

    const today = new Date();
    const formattedDate = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, '0')}.${String(today.getDate()).padStart(2, '0')}`;

    const newReview = {
      id: Date.now(),
      name: name.trim() || '수강생',
      course: course,
      rating: rating,
      date: formattedDate,
      comment: comment.trim(),
      tag: '실시간 작성 후기',
      photoUrl: photoPreview || null
    };

    setReviews([newReview, ...reviews]);

    // Reset Form & Show Success Notice
    setName('');
    setComment('');
    setPhoto(null);
    setPhotoPreview(null);
    setRating(5);
    setIsFormOpen(false);

    setSubmittedMessage('후기가 성공적으로 등록되었습니다! 감사합니다.');
    setTimeout(() => {
      setSubmittedMessage('');
    }, 4000);
  };

  return (
    <section id="reviews" className="py-24 relative overflow-hidden bg-[#090d16]/95 border-t border-indigo-500/20">
      
      {/* Section Header */}
      <div className="max-w-7xl mx-auto px-4 text-center mb-12">
        <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-mono mb-4">
          <MessageSquareQuote className="w-4 h-4 text-amber-400" />
          <span>REAL STUDENT OUTCOMES & REVIEWS</span>
        </div>
        <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
          수강생들의 <span className="bg-clip-text text-transparent bg-gradient-to-r from-amber-300 via-indigo-300 to-purple-300">수강 후기와 실전 결과물</span>
        </h2>
        <p className="mt-4 text-slate-400 text-sm sm:text-base max-w-xl mx-auto font-light">
          직접 배우고 실무에 바로 적용한 사람들의 진짜 목소리를 확인하세요.
        </p>

        {/* Action Button to Open Form */}
        <div className="mt-8">
          <button
            onClick={() => setIsFormOpen(!isFormOpen)}
            className="inline-flex items-center space-x-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 via-indigo-600 to-blue-600 hover:from-amber-400 hover:to-blue-500 text-slate-950 hover:text-white font-bold text-sm shadow-xl shadow-amber-500/10 hover:shadow-indigo-500/30 transition-all duration-300 transform hover:-translate-y-0.5 active:scale-95"
          >
            <PenSquare className="w-4 h-4" />
            <span>{isFormOpen ? '작성 폼 닫기' : '수강 후기 작성하기'}</span>
          </button>
        </div>

        {/* Success Alert Toast */}
        {submittedMessage && (
          <div className="mt-6 max-w-md mx-auto p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs sm:text-sm font-medium flex items-center justify-center space-x-2 animate-bounce">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{submittedMessage}</span>
          </div>
        )}
      </div>

      {/* Expandable Review Submission Form */}
      {isFormOpen && (
        <div className="max-w-2xl mx-auto px-4 mb-16 animate-fadeIn">
          <div className="glass-card p-6 sm:p-8 rounded-3xl border border-amber-500/40 shadow-2xl relative overflow-hidden bg-[#101626]/90 backdrop-blur-xl">
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
            
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-indigo-500/20">
              <h3 className="text-lg sm:text-xl font-bold text-white flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-amber-400" />
                <span>수강 후기 작성</span>
              </h3>
              <button
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 rounded-xl border border-slate-700 text-slate-400 hover:text-white hover:border-slate-500 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 text-left">
              
              {/* 1. Star Rating Selection */}
              <div>
                <label className="block text-xs font-mono font-bold text-indigo-300 mb-2 uppercase tracking-wider">
                  1. 별점 체크
                </label>
                <div className="flex items-center space-x-3 bg-indigo-950/40 p-3.5 rounded-2xl border border-indigo-500/20">
                  <div className="flex items-center space-x-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="p-1 focus:outline-none transition-transform hover:scale-125"
                      >
                        <Star
                          className={`w-7 h-7 transition-colors ${
                            star <= (hoverRating || rating)
                              ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]'
                              : 'text-slate-600'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <span className="text-sm font-mono font-bold text-amber-300 ml-2">
                    {rating}.0 / 5.0
                  </span>
                </div>
              </div>

              {/* 2. Course Selection & Author Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono font-bold text-indigo-300 mb-1.5 uppercase tracking-wider">
                    수강한 클래스
                  </label>
                  <select
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-indigo-950/60 border border-indigo-500/30 text-white text-xs sm:text-sm focus:outline-none focus:border-amber-400"
                  >
                    {coursesData.map((c) => (
                      <option key={c.id} value={c.title} className="bg-[#090d16] text-white">
                        [{c.categoryName}] {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-indigo-300 mb-1.5 uppercase tracking-wider">
                    작성자 이름 (닉네임)
                  </label>
                  <input
                    type="text"
                    placeholder="예: 김지니 수강생"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-indigo-950/60 border border-indigo-500/30 text-white text-xs sm:text-sm placeholder-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {/* 3. Photo Attachment */}
              <div>
                <label className="block text-xs font-mono font-bold text-indigo-300 mb-1.5 uppercase tracking-wider">
                  2. 사진 첨부 (선택)
                </label>
                
                {!photoPreview ? (
                  <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-indigo-500/30 hover:border-amber-400/60 rounded-2xl cursor-pointer bg-indigo-950/30 hover:bg-indigo-950/50 transition-all duration-200 group">
                    <div className="flex flex-col items-center justify-center pt-2 pb-3">
                      <Upload className="w-6 h-6 text-indigo-400 group-hover:text-amber-300 mb-1 transition-colors" />
                      <p className="text-xs text-slate-300">
                        <span className="font-semibold text-amber-300">클릭하여 이미지 업로드</span> 또는 드래그 앤 드롭
                      </p>
                      <p className="text-[10px] text-slate-500 mt-1 font-mono">PNG, JPG, GIF 지원 (최대 5MB)</p>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="relative inline-block mt-2">
                    <img
                      src={photoPreview}
                      alt="첨부사진 미리보기"
                      className="w-24 h-24 object-cover rounded-2xl border-2 border-amber-400/50 shadow-md"
                    />
                    <button
                      type="button"
                      onClick={removePhoto}
                      className="absolute -top-2 -right-2 bg-rose-600 hover:bg-rose-500 text-white p-1 rounded-full shadow-lg transition-transform hover:scale-110"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <span className="block text-[10px] font-mono text-emerald-400 mt-1 flex items-center space-x-1">
                      <ImageIcon className="w-3 h-3" />
                      <span>사진이 첨부되었습니다</span>
                    </span>
                  </div>
                )}
              </div>

              {/* 4. Review Text */}
              <div>
                <label className="block text-xs font-mono font-bold text-indigo-300 mb-1.5 uppercase tracking-wider">
                  3. 후기 내용
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="강의를 듣고 어떤 점이 도움이 되었는지, 실무에 어떻게 활용하셨는지 솔직한 후기를 남겨주세요!"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl bg-indigo-950/60 border border-indigo-500/30 text-white text-xs sm:text-sm placeholder-slate-500 focus:outline-none focus:border-amber-400 leading-relaxed"
                />
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-indigo-600 to-blue-600 hover:from-amber-400 hover:to-blue-500 text-slate-950 font-bold text-sm shadow-lg shadow-indigo-500/20 transition-all transform active:scale-95"
                >
                  후기 등록하기 ✨
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Infinite Marquee Track */}
      <div className="flex w-full overflow-hidden select-none mask-gradient">
        <div className="flex animate-marquee space-x-6">
          {marqueeItems.map((rev, idx) => (
            <div
              key={idx}
              className="w-[320px] sm:w-[380px] shrink-0 glass-card p-6 rounded-3xl border border-indigo-500/30 flex flex-col justify-between space-y-4 hover:border-amber-500/50 transition-all duration-300"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-1">
                    {[...Array(rev.rating)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">{rev.date}</span>
                </div>

                <p className="text-slate-200 text-xs sm:text-sm leading-relaxed font-light italic">
                  "{rev.comment}"
                </p>

                {/* Photo preview in review card if attached */}
                {rev.photoUrl && (
                  <div className="mt-3 overflow-hidden rounded-xl border border-indigo-500/30 max-h-36">
                    <img
                      src={rev.photoUrl}
                      alt="수강생 첨부사진"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-indigo-500/15 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-white flex items-center space-x-1">
                    <span>{rev.name}</span>
                    <CheckCircle className="w-3.5 h-3.5 text-indigo-400" />
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono line-clamp-1">{rev.course}</div>
                </div>

                <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-mono">
                  {rev.tag}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

    </section>
  );
}
