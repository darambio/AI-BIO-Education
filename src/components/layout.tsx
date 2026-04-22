import type { FC } from 'hono/jsx'

interface HeaderProps {
  user?: { id: number; name: string; role: string } | null
  current?: string
}

export const Header: FC<HeaderProps> = ({ user, current }) => {
  const navItem = (href: string, label: string, key: string) => (
    <a href={href} class={`px-3 py-2 rounded-md text-sm font-medium transition ${current === key ? 'text-primary font-bold' : 'text-slate-600 hover:text-primary hover:bg-accent'}`}>{label}</a>
  )
  return (
    <header class="bg-white border-b border-slate-200 sticky top-0 z-50 backdrop-blur-md bg-white/90">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between items-center h-16">
          <div class="flex items-center gap-8">
            <a href="/" class="flex items-center gap-2">
              <div class="w-9 h-9 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white">
                <i class="fa-solid fa-dna"></i>
              </div>
              <div class="leading-tight">
                <div class="font-black text-primary text-sm">AI-BIO</div>
                <div class="text-[10px] text-slate-500 -mt-0.5">융합 교육 LMS</div>
              </div>
            </a>
            <nav class="hidden md:flex items-center gap-1">
              {navItem('/curriculum', '커리큘럼', 'curriculum')}
              {navItem('/instructors', '강사/멘토', 'instructors')}
              {navItem('/community', '커뮤니티', 'community')}
              {navItem('/faq', 'FAQ', 'faq')}
              {user && navItem('/dashboard', '내 학습', 'dashboard')}
              {user?.role === 'admin' && navItem('/admin', '관리자', 'admin')}
            </nav>
          </div>
          <div class="flex items-center gap-2">
            {user ? (
              <>
                <div class="hidden sm:flex items-center gap-2 text-sm text-slate-700">
                  <div class="w-7 h-7 rounded-full bg-gradient-to-br from-secondary to-primary text-white flex items-center justify-center font-bold text-xs">
                    {user.name.charAt(0)}
                  </div>
                  <span class="font-medium">{user.name}</span>
                  {user.role === 'admin' && <span class="text-[10px] bg-brand-orange text-white px-1.5 py-0.5 rounded">ADMIN</span>}
                  {user.role === 'instructor' && <span class="text-[10px] bg-secondary text-white px-1.5 py-0.5 rounded">강사</span>}
                </div>
                <a href="/logout" class="px-3 py-1.5 text-sm text-slate-600 hover:text-red-600">로그아웃</a>
              </>
            ) : (
              <>
                <a href="/login" class="px-4 py-2 text-sm font-medium text-primary hover:bg-accent rounded-md">로그인</a>
                <a href="/register" class="px-4 py-2 text-sm font-bold text-white bg-primary hover:bg-secondary rounded-md">수강신청</a>
              </>
            )}
            <button id="mobile-menu-btn" class="md:hidden p-2 text-slate-600">
              <i class="fa-solid fa-bars"></i>
            </button>
          </div>
        </div>
        <nav id="mobile-menu" class="md:hidden hidden pb-4 flex flex-col gap-1">
          {navItem('/curriculum', '커리큘럼', 'curriculum')}
          {navItem('/instructors', '강사/멘토', 'instructors')}
          {navItem('/community', '커뮤니티', 'community')}
          {navItem('/faq', 'FAQ', 'faq')}
          {user && navItem('/dashboard', '내 학습', 'dashboard')}
          {user?.role === 'admin' && navItem('/admin', '관리자', 'admin')}
        </nav>
      </div>
      <script dangerouslySetInnerHTML={{ __html: `
        document.getElementById('mobile-menu-btn')?.addEventListener('click', () => {
          document.getElementById('mobile-menu').classList.toggle('hidden');
        });
      ` }} />
    </header>
  )
}

export const Footer: FC = () => (
  <footer class="bg-primary text-white/80 mt-16">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div class="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
        <div class="col-span-2">
          <div class="flex items-center gap-2 mb-3">
            <i class="fa-solid fa-dna text-2xl"></i>
            <span class="font-black text-white text-lg">AI-BIO LMS</span>
          </div>
          <p class="text-sm text-white/60 leading-relaxed">
            바이오 전공자를 위한 AI 융합 교육 플랫폼.<br/>
            AlphaFold, CRISPR, 바이오데이터베이스를 실전으로 학습합니다.
          </p>
        </div>
        <div>
          <h4 class="font-bold text-white mb-3 text-sm">학습</h4>
          <ul class="space-y-2 text-sm">
            <li><a href="/curriculum" class="hover:text-white">커리큘럼</a></li>
            <li><a href="/instructors" class="hover:text-white">강사/멘토</a></li>
            <li><a href="/faq" class="hover:text-white">FAQ</a></li>
          </ul>
        </div>
        <div>
          <h4 class="font-bold text-white mb-3 text-sm">커뮤니티</h4>
          <ul class="space-y-2 text-sm">
            <li><a href="/community" class="hover:text-white">Q&A</a></li>
            <li><a href="/community?category=showcase" class="hover:text-white">프로젝트 쇼케이스</a></li>
            <li><a href="/community?category=free" class="hover:text-white">자유게시판</a></li>
          </ul>
        </div>
      </div>
      <div class="border-t border-white/10 pt-6 text-xs text-white/50 flex flex-col md:flex-row justify-between gap-2">
        <div>© 2026 AI-BIO 융합 교육 프로그램. All rights reserved.</div>
        <div>RFP-AIBIO-2026-001 | v1.0 | 개인정보보호법 및 정보통신망법 준수</div>
      </div>
    </div>
  </footer>
)
