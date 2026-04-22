import { jsxRenderer } from 'hono/jsx-renderer'

export const renderer = jsxRenderer(({ children, title }) => {
  return (
    <html lang="ko">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="theme-color" content="#1B3A5C" />
        <title>{title ? `${title} | AI-BIO LMS` : 'AI-BIO 융합 교육 LMS'}</title>
        <meta name="description" content="바이오 전공자를 위한 AI 융합 교육 프로그램. AlphaFold, CRISPR-AI, 바이오데이터베이스를 실전 Python 실습으로 학습하세요." />

        {/* Open Graph */}
        <meta property="og:type" content="website" />
        <meta property="og:title" content="AI-BIO 융합 교육 LMS" />
        <meta property="og:description" content="바이오 전공자를 위한 AI 융합 교육 프로그램" />

        {/* Fonts — preconnect for performance */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;600;700;900&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />

        {/* Font Awesome */}
        <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet" />

        {/* Compiled Tailwind + Design System */}
        <link href="/static/tailwind.css" rel="stylesheet" />
        <link href="/static/style.css" rel="stylesheet" />

        {/* Dark mode bootstrap — run before body to avoid flash */}
        <script dangerouslySetInnerHTML={{ __html: `
          (function() {
            try {
              var saved = localStorage.getItem('theme');
              var sys = window.matchMedia('(prefers-color-scheme: dark)').matches;
              if (saved === 'dark' || (!saved && sys)) {
                document.documentElement.classList.add('dark');
              }
            } catch(e) {}
          })();
        ` }} />
      </head>
      <body>
        {children}
      </body>
    </html>
  )
})
