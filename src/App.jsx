import React, { useEffect, useState } from 'react';
import useAdminAuth from './hooks/useAdminAuth';
import Header from './components/Header';
import PasswordRecovery from './components/PasswordRecovery';
import JTWith from './components/JTWith';
import TextSizeControl from './components/TextSizeControl';
import Hero from './components/Hero';
import InstructorSection from './components/InstructorSection';
import AlbumGrid from './components/AlbumGrid';
import FreeSampleBanner from './components/FreeSampleBanner';
import MarqueeReviews from './components/MarqueeReviews';
import FaqSection from './components/FaqSection';
import CtaSection from './components/CtaSection';
import Footer from './components/Footer';

// Modals & Drawers
import SampleModal from './components/SampleModal';
import PaymentModal from './components/PaymentModal';
import MyPageModal from './components/MyPageModal';
const AdminDrawer = React.lazy(() => import('./components/AdminDrawer'));
import AuthModal from './components/AuthModal';
import RefundPolicyModal from './components/RefundPolicyModal';

import { coursesData, reviewsData } from './data/courses';

function isRecoveryLanding() {
  const hash = new URLSearchParams(window.location.hash.slice(1));
  return window.location.pathname === '/reset-password' || hash.get('type') === 'recovery' || hash.has('error_code');
}

export default function App() {
  const [recovering, setRecovering] = useState(isRecoveryLanding);
  if (recovering) return <><TextSizeControl /><PasswordRecovery onFinish={() => { window.history.replaceState(null, '', '/'); setRecovering(false); }} /></>;
  return <><TextSizeControl /><Homepage /></>;
}

function Homepage() {
  const auth = useAdminAuth();
  const [courses, setCourses] = useState(coursesData);
  const [reviews, setReviews] = useState(reviewsData);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sampleCourse, setSampleCourse] = useState(null);
  const [paymentItem, setPaymentItem] = useState(null);
  const [isMyPageOpen, setIsMyPageOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isRefundOpen, setIsRefundOpen] = useState(false);

  useEffect(() => {
    if (!auth.loading && !auth.isAdmin) setIsAdminOpen(false);
  }, [auth.loading, auth.isAdmin]);

  const openAdmin = async () => {
    try {
      const access = await auth.refreshAccess();
      if (access.isAdmin) setIsAdminOpen(true);
      else setIsAuthOpen(true);
    } catch (error) { alert(error.message); setIsAuthOpen(true); }
  };
  const handleAuthButton = async () => {
    if (!auth.user) { setIsAuthOpen(true); return; }
    try { await auth.signOut(); setIsAdminOpen(false); }
    catch (error) { alert(error.message); }
  };

  // User purchased courses state
  const [purchases, setPurchases] = useState([
    {
      itemName: 'ChatGPT & Claude 실전 비즈니스 마스터 클래스',
      amount: 69000,
      date: '2026.08.01',
      expiresAt: '2026.09.01'
    }
  ]);

  const handleScrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSuccessPayment = (newPurchase) => {
    setPurchases([newPurchase, ...purchases]);
    setPaymentItem(null);
    setIsMyPageOpen(true);
  };

  // Keep the mounted editor state during revalidation, but hide it until the
  // server has confirmed admin access again. Failed checks still unmount it.
  const adminDrawer = isAdminOpen && (auth.isAdmin || auth.loading) ? (
    <div hidden={auth.loading || !auth.isAdmin}>
      <React.Suspense fallback={<p>관리자 화면을 불러오는 중입니다.</p>}><AdminDrawer courses={courses} setCourses={setCourses} reviews={reviews} setReviews={setReviews} accessAvailable={auth.isAdmin && !auth.loading} onClose={() => setIsAdminOpen(false)} /></React.Suspense>
    </div>
  ) : null;

  const path = window.location.pathname.replace(/\/$/, '') || '/';
  if (path !== '/class') return <><JTWith path={path} onAccount={() => setIsMyPageOpen(true)} onAdmin={openAdmin}/>{isMyPageOpen && <MyPageModal purchases={purchases} onClose={() => setIsMyPageOpen(false)} onRenewPass={() => { setIsMyPageOpen(false); setPaymentItem({ title: '지니튜터클래스 1개월 무제한 전 과목 자유 이용권 갱신', discountPrice: 49000 }); }} />}{paymentItem && <PaymentModal item={paymentItem} onClose={() => setPaymentItem(null)} onSuccessPayment={handleSuccessPayment} />}{adminDrawer}{isAuthOpen && <AuthModal onClose={() => setIsAuthOpen(false)} refreshAccess={auth.refreshAccess} onLoginSuccess={() => setIsAdminOpen(true)} />}</>;

  return (
    <div className="jt-legacy min-h-screen bg-[#0d0720] text-[#f8fafc] flex flex-col font-sans selection:bg-[#6366f1] selection:text-white">
      
      <div className="jt-legacy-notice"><a href="/">← JT WITH 홈</a><span>클래스 소개 화면 · 일부 예시 정보가 포함되어 있습니다.</span></div>
      {/* Top Header */}
      <Header
        onOpenAuth={handleAuthButton}
        isSignedIn={Boolean(auth.user)}
        onOpenMyPage={() => setIsMyPageOpen(true)}
        onOpenAdmin={openAdmin}
        onScrollTo={handleScrollTo}
      />

      {/* Main Content Sections */}
      <main className="flex-1">
        {/* Hero Section with 3D Jelly Category Buttons */}
        <Hero
          onSelectCategory={(catId) => {
            setSelectedCategory(catId);
            handleScrollTo('courses');
          }}
          onScrollToCourses={() => handleScrollTo('courses')}
          onOpenSample={() => setSampleCourse({ title: '지니튜터클래스 1강 무료 맛보기 영상', categoryName: '전체', typeName: '온라인 동영상' })}
        />

        {/* Instructor Verification & Credentials Section */}
        <section id="instructor" className="jt-class-intro"><p>ABOUT JINI TUTOR</p><h2>지니튜터와 함께하는 배움</h2><span>AI, 디자인, 정리와 창작을 함께 살펴보는 공간입니다.</span><a href="/about">JT 소개 자세히 보기 →</a></section>

        {/* Naver Blog Album Grid Category Class Section */}
        <AlbumGrid
          courses={courses}
          showStats={false}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          onOpenSample={(course) => setSampleCourse(course)}
          onOpenPayment={(course) => setPaymentItem(course)}
        />

        {/* Free Sample Banner & 1-Month Pass Promo */}
        <FreeSampleBanner
          onOpenPayment={(item) => setPaymentItem(item)}
          onOpenSample={() => setSampleCourse({ title: '지니튜터클래스 1강 무료 맛보기 영상', categoryName: '전체', typeName: '온라인' })}
        />

        {/* Infinite Marquee Student Reviews */}
        {/* 기존 후기 기능은 보존하며 원본 후기의 사실 확인 전 노출하지 않습니다. */}

        {/* FAQ Accordion */}
        <FaqSection />

        {/* Final Conversion CTA Section */}
        <CtaSection
          onScrollToCourses={() => handleScrollTo('courses')}
          onOpenPayment={(item) => setPaymentItem(item)}
        />
      </main>

      {/* Footer */}
      <Footer onOpenRefundModal={() => setIsRefundOpen(true)} />

      {/* Modals & Drawers */}
      {sampleCourse && (
        <SampleModal
          course={sampleCourse}
          onClose={() => setSampleCourse(null)}
          onOpenPayment={(course) => setPaymentItem(course)}
        />
      )}

      {paymentItem && (
        <PaymentModal
          item={paymentItem}
          onClose={() => setPaymentItem(null)}
          onSuccessPayment={handleSuccessPayment}
        />
      )}

      {isMyPageOpen && (
        <MyPageModal
          purchases={purchases}
          onClose={() => setIsMyPageOpen(false)}
          onRenewPass={() => {
            setIsMyPageOpen(false);
            setPaymentItem({ title: '지니튜터클래스 1개월 무제한 전 과목 자유 이용권 갱신', discountPrice: 49000 });
          }}
        />
      )}

      {adminDrawer}

      {isAuthOpen && (
        <AuthModal
          onClose={() => setIsAuthOpen(false)}
          refreshAccess={auth.refreshAccess}
          onLoginSuccess={() => setIsAdminOpen(true)}
        />
      )}

      {isRefundOpen && (
        <RefundPolicyModal onClose={() => setIsRefundOpen(false)} />
      )}

    </div>
  );
}
