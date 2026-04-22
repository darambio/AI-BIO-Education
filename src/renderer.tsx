import { jsxRenderer } from 'hono/jsx-renderer'

export const renderer = jsxRenderer(({ children, title }) => {
  return (
    <html lang="ko">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>{title ? `${title} | AI-BIO LMS` : 'AI-BIO 융합 교육 LMS'}</title>
        <meta name="description" content="바이오 전공자를 위한 AI 융합 교육 프로그램. AlphaFold, CRISPR-AI, 바이오데이터베이스를 실전 Python 실습으로 학습하세요." />
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;600;700;900&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
        <link href="/static/style.css" rel="stylesheet" />
        <script dangerouslySetInnerHTML={{ __html: `
          tailwind.config = {
            theme: {
              extend: {
                colors: {
                  primary: '#1B3A5C',
                  secondary: '#2E6B9E',
                  accent: '#E8F4FD',
                  'accent-strong': '#D4E6F1',
                  'dark-text': '#2C3E50',
                  'brand-green': '#27AE60',
                  'brand-orange': '#E67E22',
                },
                fontFamily: {
                  sans: ['Noto Sans KR', 'system-ui', 'sans-serif'],
                  mono: ['JetBrains Mono', 'monospace'],
                }
              }
            }
          }
        ` }} />
      </head>
      <body class="font-sans text-dark-text bg-slate-50 antialiased">
        {children}
      </body>
    </html>
  )
})
