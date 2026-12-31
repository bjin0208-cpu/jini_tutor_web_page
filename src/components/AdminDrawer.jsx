import React, { useState } from 'react';
import { X, Settings, Plus, Edit, Trash2, ShoppingBag, Layers, Image, Video, Upload, MessageSquare, AlertTriangle, Star, Send, ChevronDown, ChevronUp } from 'lucide-react';
const HomeVisualPreview = React.lazy(() => import('./HomeVisualPreview'));

export default function AdminDrawer({ courses, setCourses, reviews, setReviews, accessAvailable = true, onClose }) {
  const [activeTab, setActiveTab] = useState('courses'); // courses, reviews, orders
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorActivation, setEditorActivation] = useState(0);
  const [editorDirty, setEditorDirty] = useState(false);
  const confirmEditorExit = () => !editorDirty || window.confirm('편집 내용을 저장하지 않았습니다. 종료하면 작업 내용이 사라질 수 있습니다. 종료할까요?');
  const closeEditor = () => { if (!confirmEditorExit()) return; setEditorOpen(false); setEditorDirty(false); setActiveTab('courses'); };
  const closeDashboard = () => { if (editorOpen && !confirmEditorExit()) return; onClose(); };
  const [newTitle, setNewTitle] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCategory, setNewCategory] = useState('ai');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [editingCourseId, setEditingCourseId] = useState(null);
  // Review management state
  const [replyingToId, setReplyingToId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [expandedReplyId, setExpandedReplyId] = useState(null);
  const [flaggedIds, setFlaggedIds] = useState(new Set());

  const handleThumbnailChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setThumbnailUrl(url);
    }
  };

  const handleVideoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setVideoUrl(url);
    }
  };

  const handleEditCourse = (course) => {
    setEditingCourseId(course.id);
    setNewTitle(course.title);
    setNewPrice(course.price.toString());
    setNewCategory(course.category);
    setThumbnailUrl(course.thumbnail || '');
    setVideoUrl(course.sampleVideo || course.sampleVideoUrl || '');
  };

  const handleCancelEdit = () => {
    setEditingCourseId(null);
    setNewTitle('');
    setNewPrice('');
    setNewCategory('ai');
    setThumbnailUrl('');
    setVideoUrl('');
  };

  const handleAddCourse = () => {
    if (!newTitle) return alert('강의 제목을 입력하세요.');
    
    if (editingCourseId) {
      // Edit Mode
      setCourses(courses.map(c => {
        if (c.id === editingCourseId) {
          const updatedPrice = Number(newPrice) || 89000;
          return {
            ...c,
            title: newTitle,
            category: newCategory,
            categoryName: newCategory === 'ai' ? 'AI 활용' : newCategory === 'canva' ? '캔바 활용' : newCategory === 'organize' ? '정리력' : '수공예',
            price: updatedPrice,
            discountPrice: updatedPrice * 0.8,
            thumbnail: thumbnailUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80',
            sampleVideo: videoUrl.startsWith('blob:') ? videoUrl : undefined,
            sampleVideoUrl: videoUrl.startsWith('blob:') ? undefined : videoUrl || 'https://www.youtube.com/embed/dQw4w9WgXcQ'
          };
        }
        return c;
      }));
      setEditingCourseId(null);
      setNewTitle('');
      setNewPrice('');
      setNewCategory('ai');
      setThumbnailUrl('');
      setVideoUrl('');
      alert('클래스 정보가 수정되었습니다!');
    } else {
      // Add Mode
      const newCourse = {
        id: Date.now(),
        title: newTitle,
        category: newCategory,
        categoryName: newCategory === 'ai' ? 'AI 활용' : newCategory === 'canva' ? '캔바 활용' : newCategory === 'organize' ? '정리력' : '수공예',
        type: 'online',
        typeName: '온라인 동영상',
        instructor: '지니 튜터',
        rating: 5.0,
        reviewsCount: 1,
        studentsCount: 0,
        price: Number(newPrice) || 89000,
        discountPrice: (Number(newPrice) || 89000) * 0.8,
        thumbnail: thumbnailUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80',
        description: '새로 등록된 클래스입니다.',
        sampleVideo: videoUrl.startsWith('blob:') ? videoUrl : undefined,
        sampleVideoUrl: videoUrl.startsWith('blob:') ? undefined : videoUrl || 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        features: ['신규 개설 강좌']
      };

      setCourses([newCourse, ...courses]);
      setNewTitle('');
      setNewPrice('');
      setNewCategory('ai');
      setThumbnailUrl('');
      setVideoUrl('');
      alert('새 클래스가 등록되었습니다!');
    }
  };

  const handleDeleteCourse = (id) => {
    if (confirm('이 클래스를 삭제하시겠습니까?')) {
      setCourses(courses.filter(c => c.id !== id));
      if (editingCourseId === id) {
        handleCancelEdit();
      }
    }
  };

  return (
    <div className="jt-readable-dark fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm animate-fadeIn">
      <div className={`w-full ${activeTab === 'home-preview' ? 'max-w-[1600px]' : 'max-w-xl'} bg-[#090d16] border-l border-indigo-500/30 h-full overflow-y-auto p-6 sm:p-8 space-y-6 shadow-2xl`}>
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-indigo-500/20 pb-4">
          <div className="flex items-center space-x-2">
            <Settings className="w-5 h-5 text-indigo-400" />
            <h3 className="text-xl font-bold text-white font-mono">
              ADMIN DASHBOARD (어드민 관제탑)
            </h3>
          </div>
          <button type="button" aria-label="관리자 화면 닫기" onClick={closeDashboard} className="p-2 rounded-lg bg-slate-800 text-slate-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="flex flex-wrap gap-2 border-b border-indigo-500/20 pb-3 font-mono text-xs">
          <button type="button" onClick={() => { setEditorOpen(true); setEditorActivation(value => value + 1); setActiveTab('home-preview'); }} className={`px-3 py-2 rounded-xl ${activeTab === 'home-preview' ? 'bg-indigo-600 text-white' : 'bg-indigo-950/40 text-slate-400'}`}>메인 화면 관리 (시험)</button>
          <button
            onClick={() => setActiveTab('courses')}
            className={`px-3 py-2 rounded-xl flex items-center space-x-1.5 ${
              activeTab === 'courses' ? 'bg-indigo-600 text-white' : 'bg-indigo-950/40 text-slate-400'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>강의 등록 & CRUD ({courses.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('reviews')}
            className={`px-3 py-2 rounded-xl flex items-center space-x-1.5 ${
              activeTab === 'reviews' ? 'bg-rose-600 text-white' : 'bg-indigo-950/40 text-slate-400'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>후기 관리 ({reviews?.length || 0})</span>
            {flaggedIds.size > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-900 text-[10px] font-bold">{flaggedIds.size}</span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('orders')}
            className={`px-3 py-2 rounded-xl flex items-center space-x-1.5 ${
              activeTab === 'orders' ? 'bg-indigo-600 text-white' : 'bg-indigo-950/40 text-slate-400'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>수강/주문 현황</span>
          </button>
        </div>

        {editorOpen && <div hidden={activeTab !== 'home-preview'}><React.Suspense fallback={<p>시각 편집기를 불러오는 중입니다.</p>}><HomeVisualPreview active={activeTab === 'home-preview' && accessAvailable} activationKey={editorActivation} onDirtyChange={setEditorDirty} onExit={closeEditor} /></React.Suspense></div>}
        {/* Courses CRUD Tab */}
        {activeTab === 'courses' && (
          <div className="space-y-6">
            
            {/* New Course / Edit Course Form */}
            <div className="p-4 rounded-2xl bg-indigo-950/60 border border-indigo-500/30 space-y-4">
              <h4 className="text-xs font-mono font-bold text-amber-300 flex items-center space-x-1">
                {editingCourseId ? (
                  <>
                    <Edit className="w-4 h-4" />
                    <span>클래스 정보 수정</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span>새 클래스 즉시 등록</span>
                  </>
                )}
              </h4>

              <div className="space-y-1.5">
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="강의 제목 입력"
                  className="w-full bg-[#090d16] border border-indigo-500/30 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="bg-[#090d16] border border-indigo-500/30 rounded-xl px-3 py-2 text-xs text-slate-300 font-mono"
                >
                  <option value="ai">AI 활용</option>
                  <option value="canva">캔바 활용</option>
                  <option value="organize">정리력</option>
                  <option value="handicraft">수공예</option>
                </select>

                <input
                  type="number"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="가격(원)"
                  className="bg-[#090d16] border border-indigo-500/30 rounded-xl px-3 py-2 text-xs text-white font-mono"
                />
              </div>

              {/* Photo Upload Area */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-300 flex items-center space-x-1">
                  <Image className="w-3.5 h-3.5 text-indigo-400" />
                  <span>대표 사진 (썸네일 이미지)</span>
                </label>
                <div className="grid grid-cols-5 gap-2 items-center">
                  <div className="col-span-3">
                    <input
                      type="text"
                      value={thumbnailUrl.startsWith('blob:') ? '로컬 파일이 첨부됨' : thumbnailUrl}
                      onChange={(e) => setThumbnailUrl(e.target.value)}
                      placeholder="이미지 URL 입력 또는 파일 선택"
                      disabled={thumbnailUrl.startsWith('blob:')}
                      className="w-full bg-[#090d16] border border-indigo-500/30 rounded-xl px-3 py-2 text-xs text-white disabled:text-indigo-300 disabled:bg-indigo-950/20"
                    />
                  </div>
                  <label className="col-span-2 cursor-pointer py-2 px-3 rounded-xl bg-indigo-950/60 border border-indigo-500/30 hover:border-indigo-400/60 transition-colors text-center text-[11px] font-bold text-indigo-300 flex items-center justify-center space-x-1.5">
                    <Upload className="w-3 h-3" />
                    <span>파일 선택</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleThumbnailChange}
                      className="hidden"
                    />
                  </label>
                </div>
                {thumbnailUrl && (
                  <div className="relative mt-2 rounded-xl overflow-hidden aspect-[16/9] border border-indigo-500/20 bg-slate-900 group">
                    <img src={thumbnailUrl} alt="Thumbnail Preview" className="w-full h-full object-cover" />
                    <button
                      onClick={() => setThumbnailUrl('')}
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/60 hover:bg-black/80 text-slate-300 hover:text-white text-[10px] font-mono transition-colors"
                    >
                      삭제
                    </button>
                  </div>
                )}
              </div>

              {/* Video Upload Area */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-300 flex items-center space-x-1">
                  <Video className="w-3.5 h-3.5 text-indigo-400" />
                  <span>맛보기 동영상</span>
                </label>
                <div className="grid grid-cols-5 gap-2 items-center">
                  <div className="col-span-3">
                    <input
                      type="text"
                      value={videoUrl.startsWith('blob:') ? '로컬 비디오가 첨부됨' : videoUrl}
                      onChange={(e) => setVideoUrl(e.target.value)}
                      placeholder="유튜브 URL 입력 또는 파일 선택"
                      disabled={videoUrl.startsWith('blob:')}
                      className="w-full bg-[#090d16] border border-indigo-500/30 rounded-xl px-3 py-2 text-xs text-white disabled:text-indigo-300 disabled:bg-indigo-950/20"
                    />
                  </div>
                  <label className="col-span-2 cursor-pointer py-2 px-3 rounded-xl bg-indigo-950/60 border border-indigo-500/30 hover:border-indigo-400/60 transition-colors text-center text-[11px] font-bold text-indigo-300 flex items-center justify-center space-x-1.5">
                    <Upload className="w-3 h-3" />
                    <span>파일 선택</span>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handleVideoChange}
                      className="hidden"
                    />
                  </label>
                </div>
                {videoUrl && (
                  <div className="relative mt-2 p-2 rounded-xl border border-indigo-500/20 bg-indigo-950/30 flex items-center justify-between text-xs text-slate-300 font-mono">
                    <span className="truncate pr-4 flex items-center space-x-1">
                      <Video className="w-3.5 h-3.5 text-amber-400" />
                      <span className="truncate">{videoUrl.startsWith('blob:') ? '첨부된 로컬 비디오.mp4' : videoUrl}</span>
                    </span>
                    <button
                      onClick={() => setVideoUrl('')}
                      className="p-1 rounded bg-black/40 hover:bg-black/60 text-slate-400 hover:text-white text-[10px]"
                    >
                      삭제
                    </button>
                  </div>
                )}
              </div>

              {editingCourseId ? (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={handleAddCourse}
                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs font-mono"
                  >
                    수정 완료
                  </button>
                  <button
                    onClick={handleCancelEdit}
                    className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs font-mono"
                  >
                    수정 취소
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleAddCourse}
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs font-mono"
                >
                  + 신규 클래스 등록하기
                </button>
              )}
            </div>

            {/* Existing Course List */}
            <div className="space-y-3">
              {courses.map((item) => (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-xl border transition-all flex items-center justify-between text-xs ${
                    editingCourseId === item.id
                      ? 'bg-indigo-950/80 border-indigo-500/50 shadow-glass-glow'
                      : 'bg-indigo-950/30 border-indigo-500/20'
                  }`}
                >
                  <div className="space-y-1 min-w-0 flex-1 pr-3">
                    <div className="font-bold text-white line-clamp-1">{item.title}</div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      [{item.categoryName}] | {item.discountPrice.toLocaleString()}원 | 수강생 {item.studentsCount}명
                    </div>
                  </div>

                  <div className="flex items-center space-x-1.5 shrink-0">
                    <button
                      onClick={() => handleEditCourse(item)}
                      className={`p-2 rounded-lg transition-colors ${
                        editingCourseId === item.id
                          ? 'bg-amber-500/25 text-amber-300 hover:bg-amber-500/45'
                          : 'bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20'
                      }`}
                      title="클래스 수정"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteCourse(item.id)}
                      className="p-2 rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/40 transition-colors"
                      title="클래스 삭제"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}

        {/* Reviews Management Tab */}
        {activeTab === 'reviews' && (
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300 font-mono flex items-center space-x-2">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>악성 댓글·홍보글은 🚩표시 후 삭제하세요. 관리자 답글은 수강생에게 노출됩니다.</span>
            </div>

            {(!reviews || reviews.length === 0) && (
              <div className="text-center py-8 text-slate-500 text-xs font-mono">등록된 후기가 없습니다.</div>
            )}

            {(reviews || []).map((rev) => {
              const isFlagged = flaggedIds.has(rev.id);
              const isReplying = replyingToId === rev.id;
              const isExpanded = expandedReplyId === rev.id;
              return (
                <div
                  key={rev.id}
                  className={`rounded-xl border p-3.5 text-xs space-y-2 transition-all ${
                    isFlagged
                      ? 'bg-amber-500/10 border-amber-500/40'
                      : 'bg-indigo-950/30 border-indigo-500/20'
                  }`}
                >
                  {/* Review header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center space-x-1.5">
                        {isFlagged && (
                          <span className="text-amber-400 text-[10px] font-bold font-mono bg-amber-500/15 px-1.5 py-0.5 rounded">🚩 신고됨</span>
                        )}
                        <span className="font-bold text-white">{rev.name}</span>
                        <span className="text-slate-500 font-mono text-[10px]">{rev.date}</span>
                      </div>
                      <div className="text-[11px] text-indigo-300 font-mono line-clamp-1">{rev.course}</div>
                      <div className="flex items-center space-x-0.5">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className={`w-3 h-3 ${i < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-700'}`} />
                        ))}
                      </div>
                    </div>
                    {/* Action buttons */}
                    <div className="flex items-center space-x-1 shrink-0">
                      <button
                        onClick={() => {
                          setFlaggedIds(prev => {
                            const next = new Set(prev);
                            if (next.has(rev.id)) next.delete(rev.id); else next.add(rev.id);
                            return next;
                          });
                        }}
                        title={isFlagged ? '신고 해제' : '악성/홍보 신고'}
                        className={`p-1.5 rounded-lg transition-colors ${
                          isFlagged ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/40' : 'bg-slate-800 text-slate-400 hover:text-amber-300'
                        }`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          setReplyingToId(isReplying ? null : rev.id);
                          setReplyText(rev.adminReply || '');
                        }}
                        title="관리자 답글 달기"
                        className={`p-1.5 rounded-lg transition-colors ${
                          rev.adminReply ? 'bg-indigo-500/20 text-indigo-300' : 'bg-slate-800 text-slate-400 hover:text-indigo-300'
                        }`}
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`"${rev.name}"님의 후기를 삭제하시겠습니까?`)) {
                            setReviews(prev => prev.filter(r => r.id !== rev.id));
                          }
                        }}
                        title="후기 삭제"
                        className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300 hover:bg-rose-500/35 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Review body */}
                  <p className="text-slate-300 leading-relaxed line-clamp-3 text-[11px]">"{rev.comment}"</p>

                  {/* Admin reply input */}
                  {isReplying && (
                    <div className="mt-2 space-y-2 pt-2 border-t border-indigo-500/15">
                      <textarea
                        rows={3}
                        value={replyText}
                        onChange={e => setReplyText(e.target.value)}
                        placeholder="관리자 답글을 입력하세요..."
                        className="w-full bg-[#090d16] border border-indigo-500/30 rounded-xl px-3 py-2 text-xs text-white resize-none focus:outline-none focus:border-indigo-400"
                      />
                      <div className="flex space-x-2">
                        <button
                          onClick={() => {
                            if (!replyText.trim()) return;
                            setReviews(prev => prev.map(r =>
                              r.id === rev.id ? { ...r, adminReply: replyText.trim() } : r
                            ));
                            setReplyingToId(null);
                            setReplyText('');
                          }}
                          className="flex-1 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] font-mono flex items-center justify-center space-x-1"
                        >
                          <Send className="w-3 h-3" />
                          <span>답글 저장</span>
                        </button>
                        {rev.adminReply && (
                          <button
                            onClick={() => {
                              setReviews(prev => prev.map(r =>
                                r.id === rev.id ? { ...r, adminReply: null } : r
                              ));
                              setReplyingToId(null);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/40 font-bold text-[11px] font-mono"
                          >
                            답글 삭제
                          </button>
                        )}
                        <button
                          onClick={() => { setReplyingToId(null); setReplyText(''); }}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-400 font-bold text-[11px] font-mono"
                        >
                          취소
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Existing admin reply preview */}
                  {rev.adminReply && !isReplying && (
                    <div className="mt-1.5 p-2.5 rounded-xl bg-indigo-950/60 border border-indigo-500/20 text-[11px]">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-indigo-400 font-bold font-mono">🔮 관리자 답글</span>
                        <button
                          onClick={() => setExpandedReplyId(isExpanded ? null : rev.id)}
                          className="text-slate-500 hover:text-slate-300"
                        >
                          {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>
                      </div>
                      <p className={`text-slate-300 leading-relaxed ${isExpanded ? '' : 'line-clamp-2'}`}>{rev.adminReply}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Orders Status Tab */}
        {activeTab === 'orders' && (
          <div className="space-y-3 font-mono text-xs">
            <div className="p-4 rounded-xl bg-indigo-950/40 border border-indigo-500/20 space-y-2">
              <div className="flex justify-between font-bold text-white">
                <span>주문 #2026-0804-001</span>
                <span className="text-emerald-400">결제완료 (`/v1/payments/confirm`)</span>
              </div>
              <p className="text-slate-300">상품: ChatGPT & Claude 비즈니스 마스터</p>
              <p className="text-slate-400 text-[11px]">구매자: kim***@naver.com | 금액: 69,000원</p>
            </div>

            <div className="p-4 rounded-xl bg-indigo-950/40 border border-indigo-500/20 space-y-2">
              <div className="flex justify-between font-bold text-white">
                <span>주문 #2026-0804-002</span>
                <span className="text-amber-400">1개월 이용권 수강 중 (D-30)</span>
              </div>
              <p className="text-slate-300">상품: 1개월 무제한 전 과목 자유 이용권</p>
              <p className="text-slate-400 text-[11px]">구매자: park***@gmail.com | 금액: 49,000원</p>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
