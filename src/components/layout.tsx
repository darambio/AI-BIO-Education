import type { FC } from 'hono/jsx'

interface HeaderProps {
  user?: { id: number; name: string; role: string } | null
  current?: string
}

export const Header: FC<HeaderProps> = ({ user, current }) => {
  const navItem = (href: string, label: string, key: string) => {
    const active = current === key
    return (
      <a
        href={href}
        class={`px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
          active
            ? 'text-primary dark:text-secondary-300 font-bold bg-accent dark:bg-primary-900/50'
            : 'text-slate-600 dark:text-slate-300 hover:text-primary dark:hover:text-secondary-300 hover:bg-accent/60 dark:hover:bg-slate-800/60'
        }`}
      >
        {label}
      </a>
    )
  }

  const mobileNavItem = (href: string, label: string, icon: string, key: string) => {
    const active = current === key
    return (
      <a
        href={href}
        class={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition ${
          active
            ? 'text-primary dark:text-secondary-300 bg-accent dark:bg-primary-900/50 font-bold'
            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
      >
        <i class={`fa-solid ${icon} w-5 text-center`}></i>
        {label}
      </a>
    )
  }

  return (
    <header class="glass-nav sticky top-0 z-50">
      <div class="container-wide">
        <div class="flex justify-between items-center h-16">
          {/* Logo + primary nav */}
          <div class="flex items-center gap-8">
            <a href="/" class="flex items-center gap-2.5 group">
              <div class="w-10 h-10 rounded-xl bg-gradient-brand flex items-center justify-center text-white shadow-brand group-hover:scale-105 transition-transform">
                <i class="fa-solid fa-dna text-lg"></i>
              </div>
              <div class="leading-tight">
                <div class="font-black text-primary dark:text-secondary-200 text-sm tracking-tight">AI-BIO</div>
                <div class="text-[10px] text-slate-500 dark:text-slate-400 -mt-0.5">융합 교육 LMS</div>
              </div>
            </a>
            <nav class="hidden md:flex items-center gap-1">
              {navItem('/curriculum', '커리큘럼', 'curriculum')}
              {navItem('/self-study', '자율학습', 'self-study')}
              {navItem('/instructors', '강사/멘토', 'instructors')}
              {navItem('/community', '커뮤니티', 'community')}
              {navItem('/faq', 'FAQ', 'faq')}
              {user && navItem('/dashboard', '내 학습', 'dashboard')}
              {user?.role === 'admin' && navItem('/admin', '관리자', 'admin')}
            </nav>
          </div>

          {/* Right side: theme toggle + auth */}
          <div class="flex items-center gap-2">
            {/* Dark mode toggle */}
            <button
              id="theme-toggle"
              type="button"
              class="w-9 h-9 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition"
              aria-label="테마 전환"
              title="라이트/다크 모드 전환"
            >
              <i class="fa-solid fa-sun text-sm hidden dark:inline"></i>
              <i class="fa-solid fa-moon text-sm dark:hidden"></i>
            </button>

            {user ? (
              <>
                <div class="hidden sm:flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200 pl-2 ml-1 border-l border-slate-200 dark:border-slate-700">
                  <div class="w-8 h-8 rounded-full bg-gradient-brand text-white flex items-center justify-center font-bold text-xs shadow-soft">
                    {user.name.charAt(0)}
                  </div>
                  <span class="font-medium">{user.name}</span>
                  {user.role === 'admin' && <span class="badge-warning">ADMIN</span>}
                  {user.role === 'instructor' && <span class="badge-secondary">강사</span>}
                </div>
                <a href="/logout" class="hidden sm:inline-flex btn-ghost btn-sm">
                  <i class="fa-solid fa-right-from-bracket text-xs"></i>
                  <span>로그아웃</span>
                </a>
              </>
            ) : (
              <>
                <a href="/login" class="hidden sm:inline-flex btn-ghost btn-sm">
                  로그인
                </a>
                <a href="/register" class="hidden sm:inline-flex btn-primary btn-sm">
                  <i class="fa-solid fa-rocket text-xs"></i>
                  수강신청
                </a>
              </>
            )}

            {/* Mobile toggle */}
            <button
              id="mobile-menu-btn"
              type="button"
              class="md:hidden w-9 h-9 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition"
              aria-label="메뉴 열기"
            >
              <i id="mobile-menu-icon" class="fa-solid fa-bars"></i>
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        <nav
          id="mobile-menu"
          class="md:hidden hidden pb-4 pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-1"
        >
          {mobileNavItem('/curriculum', '커리큘럼', 'fa-book', 'curriculum')}
          {mobileNavItem('/self-study', '자율학습', 'fa-rocket', 'self-study')}
          {mobileNavItem('/instructors', '강사/멘토', 'fa-chalkboard-user', 'instructors')}
          {mobileNavItem('/community', '커뮤니티', 'fa-comments', 'community')}
          {mobileNavItem('/faq', 'FAQ', 'fa-circle-question', 'faq')}
          {user && mobileNavItem('/dashboard', '내 학습', 'fa-graduation-cap', 'dashboard')}
          {user?.role === 'admin' && mobileNavItem('/admin', '관리자', 'fa-gear', 'admin')}

          <div class="h-px bg-slate-200 dark:bg-slate-800 my-2"></div>

          {user ? (
            <div class="flex items-center justify-between px-4 py-2">
              <div class="flex items-center gap-2">
                <div class="w-8 h-8 rounded-full bg-gradient-brand text-white flex items-center justify-center font-bold text-xs">
                  {user.name.charAt(0)}
                </div>
                <span class="text-sm font-medium text-slate-700 dark:text-slate-200">{user.name}</span>
              </div>
              <a href="/logout" class="text-sm text-red-600 dark:text-red-400 font-medium">로그아웃</a>
            </div>
          ) : (
            <div class="flex gap-2 px-2 pt-2">
              <a href="/login" class="btn-outline flex-1 justify-center">로그인</a>
              <a href="/register" class="btn-primary flex-1 justify-center">수강신청</a>
            </div>
          )}
        </nav>
      </div>

      <script dangerouslySetInnerHTML={{ __html: `
        // Mobile menu toggle
        (function() {
          var btn = document.getElementById('mobile-menu-btn');
          var menu = document.getElementById('mobile-menu');
          var icon = document.getElementById('mobile-menu-icon');
          if (btn && menu && icon) {
            btn.addEventListener('click', function() {
              var hidden = menu.classList.toggle('hidden');
              icon.className = hidden ? 'fa-solid fa-bars' : 'fa-solid fa-xmark';
            });
          }
        })();

        // Theme toggle
        (function() {
          var btn = document.getElementById('theme-toggle');
          if (!btn) return;
          btn.addEventListener('click', function() {
            var isDark = document.documentElement.classList.toggle('dark');
            try { localStorage.setItem('theme', isDark ? 'dark' : 'light'); } catch(e) {}
          });
        })();
      ` }} />
    </header>
  )
}

export const Footer: FC = () => (
  <footer class="bg-primary-800 dark:bg-slate-950 text-white/80 mt-20 border-t border-white/5">
    <div class="container-wide py-14">
      <div class="grid grid-cols-2 md:grid-cols-4 gap-8 mb-10">
        <div class="col-span-2">
          <div class="flex items-center gap-2.5 mb-4">
            <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-secondary to-primary-400 flex items-center justify-center text-white">
              <i class="fa-solid fa-dna text-lg"></i>
            </div>
            <div>
              <div class="font-black text-white text-lg leading-tight">AI-BIO LMS</div>
              <div class="text-xs text-white/50">융합 교육 플랫폼</div>
            </div>
          </div>
          <p class="text-sm text-white/60 leading-relaxed max-w-md">
            바이오 전공자를 위한 AI 융합 교육 플랫폼.<br />
            AlphaFold, CRISPR, 바이오데이터베이스를 실전으로 학습합니다.
          </p>
          <div class="flex items-center gap-3 mt-5">
            <a href="#" class="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition" aria-label="GitHub">
              <i class="fa-brands fa-github text-white/70 hover:text-white"></i>
            </a>
            <a href="#" class="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition" aria-label="YouTube">
              <i class="fa-brands fa-youtube text-white/70 hover:text-white"></i>
            </a>
            <a href="#" class="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition" aria-label="LinkedIn">
              <i class="fa-brands fa-linkedin-in text-white/70 hover:text-white"></i>
            </a>
          </div>
        </div>

        <div>
          <h4 class="font-bold text-white mb-3 text-sm uppercase tracking-wider">학습</h4>
          <ul class="space-y-2 text-sm">
            <li><a href="/curriculum" class="text-white/60 hover:text-white transition">커리큘럼</a></li>
            <li><a href="/instructors" class="text-white/60 hover:text-white transition">강사/멘토</a></li>
            <li><a href="/faq" class="text-white/60 hover:text-white transition">FAQ</a></li>
            <li><a href="/register" class="text-white/60 hover:text-white transition">수강신청</a></li>
          </ul>
        </div>
        <div>
          <h4 class="font-bold text-white mb-3 text-sm uppercase tracking-wider">커뮤니티</h4>
          <ul class="space-y-2 text-sm">
            <li><a href="/community" class="text-white/60 hover:text-white transition">Q&amp;A</a></li>
            <li><a href="/community?category=showcase" class="text-white/60 hover:text-white transition">프로젝트 쇼케이스</a></li>
            <li><a href="/community?category=free" class="text-white/60 hover:text-white transition">자유게시판</a></li>
          </ul>
        </div>
      </div>

      <div class="border-t border-white/10 pt-6 text-xs text-white/50 flex flex-col md:flex-row justify-between gap-3">
        <div class="flex items-center gap-2">
          <i class="fa-regular fa-copyright"></i>
          2026 AI-BIO 융합 교육 프로그램. All rights reserved.
        </div>
        <div class="flex items-center gap-3 flex-wrap">
          <span class="px-2 py-0.5 rounded bg-white/5">RFP-AIBIO-2026-001</span>
          <span>v1.1.0</span>
          <span>개인정보보호법 · 정보통신망법 준수</span>
        </div>
      </div>
    </div>
  </footer>
)
