import { Hono } from 'hono'
import { Header, Footer } from '../components/layout'
import { requireAuth } from '../utils/auth'
import type { Bindings, Variables } from '../types'

export const communityRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>()

const CATEGORIES: Record<string, string> = {
  qna: 'Q&A',
  free: '자유게시판',
  showcase: '프로젝트 쇼케이스',
  notice: '공지사항',
}

// ============ 커뮤니티 목록 ============
communityRoutes.get('/', async (c) => {
  const user = c.get('user')
  const category = c.req.query('category') || 'qna'
  const chapterId = c.req.query('chapter')
  const db = c.env.DB

  let query = `
    SELECT p.*, u.name AS author_name, u.role AS author_role,
      (SELECT COUNT(*) FROM comments WHERE post_id = p.id) AS comment_count,
      ch.chapter_num, ch.title AS chapter_title
    FROM posts p
    JOIN users u ON u.id = p.user_id
    LEFT JOIN chapters ch ON ch.id = p.chapter_id
    WHERE p.category = ?
  `
  const params: any[] = [category]
  if (chapterId) {
    query += ' AND p.chapter_id = ?'
    params.push(parseInt(chapterId))
  }
  query += ' ORDER BY p.is_pinned DESC, p.created_at DESC LIMIT 50'

  const posts = await db.prepare(query).bind(...params).all()

  return c.render(
    <>
      <Header user={user} current="community" />

      <section class="bg-gradient-to-br from-primary to-secondary text-white py-12">
        <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-xs font-bold tracking-widest text-white/60 mb-2">COMMUNITY</div>
          <h1 class="text-3xl md:text-4xl font-black mb-2">커뮤니티</h1>
          <p class="text-white/80">수강생과 강사가 함께 만드는 학습 공간</p>
        </div>
      </section>

      <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 카테고리 탭 */}
        <div class="flex gap-2 mb-6 overflow-x-auto pb-2">
          {Object.entries(CATEGORIES).map(([key, label]) => (
            <a href={`/community?category=${key}`} class={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-bold transition ${category === key ? 'bg-primary text-white' : 'bg-white text-slate-600 border border-slate-200 hover:border-primary'}`}>
              {label}
            </a>
          ))}
        </div>

        {/* 게시글 작성 버튼 */}
        {user && (
          <div class="mb-4 text-right">
            <a href={`/community/new?category=${category}${chapterId ? `&chapter=${chapterId}` : ''}`} class="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white font-bold rounded-lg hover:bg-secondary">
              <i class="fa-solid fa-pen"></i> 글쓰기
            </a>
          </div>
        )}

        {/* 게시글 리스트 */}
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          {(posts.results as any[]).length === 0 ? (
            <div class="p-12 text-center text-slate-500 dark:text-slate-400">
              <i class="fa-solid fa-folder-open text-5xl mb-3 text-slate-300"></i>
              <div>아직 게시글이 없습니다.</div>
            </div>
          ) : (
            <ul class="divide-y divide-slate-100 dark:divide-slate-800">
              {(posts.results as any[]).map(p => (
                <li class="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                  <a href={`/community/post/${p.id}`} class="flex items-center gap-4 p-5">
                    <div class="flex-shrink-0">
                      <div class="w-12 h-12 rounded-full bg-gradient-to-br from-secondary to-primary text-white flex items-center justify-center font-black">
                        {p.author_name.charAt(0)}
                      </div>
                    </div>
                    <div class="flex-1 min-w-0">
                      <div class="flex items-center gap-2 flex-wrap mb-1">
                        {p.is_pinned ? <span class="text-[10px] bg-red-500 text-white px-1.5 py-0.5 rounded"><i class="fa-solid fa-thumbtack"></i> 공지</span> : null}
                        {p.is_solved ? <span class="text-[10px] bg-brand-green text-white px-1.5 py-0.5 rounded"><i class="fa-solid fa-check"></i> 해결</span> : null}
                        {p.chapter_num && (
                          <span class="text-[10px] bg-accent dark:bg-primary-900/30 text-primary px-2 py-0.5 rounded">제{p.chapter_num}장</span>
                        )}
                        {p.author_role === 'instructor' && <span class="text-[10px] bg-secondary text-white px-1.5 py-0.5 rounded">강사</span>}
                        {p.author_role === 'admin' && <span class="text-[10px] bg-brand-orange text-white px-1.5 py-0.5 rounded">ADMIN</span>}
                      </div>
                      <div class="font-bold text-dark-text dark:text-slate-100 truncate">{p.title}</div>
                      <div class="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-1">
                        <span><i class="fa-solid fa-user"></i> {p.author_name}</span>
                        <span><i class="fa-regular fa-clock"></i> {new Date(p.created_at).toLocaleDateString('ko-KR')}</span>
                        <span><i class="fa-regular fa-eye"></i> {p.view_count}</span>
                        <span><i class="fa-regular fa-comment"></i> {p.comment_count}</span>
                      </div>
                    </div>
                    <i class="fa-solid fa-chevron-right text-slate-300"></i>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <Footer />
    </>,
    { title: '커뮤니티' }
  )
})

// ============ 게시글 작성 페이지 ============
communityRoutes.get('/new', requireAuth, async (c) => {
  const user = c.get('user')!
  const category = c.req.query('category') || 'qna'
  const chapterId = c.req.query('chapter')

  const chapters = await c.env.DB.prepare('SELECT id, chapter_num, title FROM chapters ORDER BY chapter_num').all()

  return c.render(
    <>
      <Header user={user} current="community" />
      <div class="max-w-3xl mx-auto px-4 py-8">
        <h1 class="text-3xl font-black text-dark-text dark:text-slate-100 mb-6">새 글 작성</h1>
        <form method="POST" action="/community/new" class="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 space-y-4">
          <div>
            <label class="block text-sm font-bold mb-1">카테고리</label>
            <select name="category" class="w-full px-4 py-2.5 border border-slate-300 dark:border-slate-700 rounded-lg">
              {Object.entries(CATEGORIES).filter(([k]) => k !== 'notice' || user.role === 'admin').map(([k, v]) => (
                <option value={k} selected={k === category}>{v}</option>
              ))}
            </select>
          </div>
          <div>
            <label class="block text-sm font-bold mb-1">관련 챕터 (선택)</label>
            <select name="chapter_id" class="w-full px-4 py-2.5 border border-slate-300 dark:border-slate-700 rounded-lg">
              <option value="">선택 안함</option>
              {(chapters.results as any[]).map(ch => (
                <option value={ch.id} selected={String(ch.id) === chapterId}>제{ch.chapter_num}장. {ch.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label class="block text-sm font-bold mb-1">제목 *</label>
            <input type="text" name="title" required class="w-full px-4 py-2.5 border border-slate-300 dark:border-slate-700 rounded-lg" />
          </div>
          <div>
            <label class="block text-sm font-bold mb-1">내용 *</label>
            <textarea name="content" rows={10} required class="w-full px-4 py-2.5 border border-slate-300 dark:border-slate-700 rounded-lg resize-y" placeholder="궁금한 점이나 공유할 내용을 작성해주세요"></textarea>
          </div>
          <div class="flex gap-2">
            <button type="submit" class="flex-1 bg-primary hover:bg-secondary text-white font-bold py-3 rounded-lg">게시하기</button>
            <a href="/community" class="px-6 py-3 bg-slate-100 dark:bg-slate-800 rounded-lg font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700">취소</a>
          </div>
        </form>
      </div>
      <Footer />
    </>,
    { title: '글쓰기' }
  )
})

communityRoutes.post('/new', requireAuth, async (c) => {
  const user = c.get('user')!
  const body = await c.req.parseBody()
  const category = String(body.category || 'qna')
  const chapterId = body.chapter_id ? parseInt(String(body.chapter_id)) : null
  const title = String(body.title || '').trim()
  const content = String(body.content || '').trim()

  if (!title || !content) return c.redirect('/community/new')

  const result = await c.env.DB.prepare(`
    INSERT INTO posts (user_id, chapter_id, category, title, content) VALUES (?, ?, ?, ?, ?)
  `).bind(user.id, chapterId, category, title, content).run()

  return c.redirect(`/community/post/${result.meta.last_row_id}`)
})

// ============ 게시글 상세 ============
communityRoutes.get('/post/:id', async (c) => {
  const user = c.get('user')
  const postId = parseInt(c.req.param('id'))
  const db = c.env.DB

  // 조회수 증가
  await db.prepare('UPDATE posts SET view_count = view_count + 1 WHERE id = ?').bind(postId).run()

  const post = await db.prepare(`
    SELECT p.*, u.name AS author_name, u.role AS author_role, u.affiliation AS author_affiliation,
      ch.chapter_num, ch.title AS chapter_title
    FROM posts p
    JOIN users u ON u.id = p.user_id
    LEFT JOIN chapters ch ON ch.id = p.chapter_id
    WHERE p.id = ?
  `).bind(postId).first<any>()

  if (!post) return c.render(<div class="p-10 text-center">게시글을 찾을 수 없습니다.</div>)

  const comments = await db.prepare(`
    SELECT c.*, u.name AS author_name, u.role AS author_role
    FROM comments c
    JOIN users u ON u.id = c.user_id
    WHERE c.post_id = ?
    ORDER BY c.is_accepted DESC, c.created_at ASC
  `).bind(postId).all()

  return c.render(
    <>
      <Header user={user} current="community" />
      <div class="max-w-3xl mx-auto px-4 py-8">
        <a href={`/community?category=${post.category}`} class="inline-flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 hover:text-primary mb-4">
          <i class="fa-solid fa-arrow-left"></i> 목록
        </a>

        {/* 본문 */}
        <article class="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 mb-4">
          <div class="flex items-center gap-2 text-xs mb-3 flex-wrap">
            <span class="bg-accent dark:bg-primary-900/30 text-primary px-2 py-0.5 rounded font-bold">{CATEGORIES[post.category]}</span>
            {post.chapter_num && <span class="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded">제{post.chapter_num}장</span>}
            {post.is_solved ? <span class="bg-brand-green text-white px-2 py-0.5 rounded">✓ 해결됨</span> : null}
          </div>
          <h1 class="text-2xl font-black text-dark-text dark:text-slate-100 mb-4">{post.title}</h1>
          <div class="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-slate-800 mb-4">
            <div class="w-10 h-10 rounded-full bg-gradient-to-br from-secondary to-primary text-white flex items-center justify-center font-black">
              {post.author_name.charAt(0)}
            </div>
            <div class="flex-1">
              <div class="flex items-center gap-2">
                <span class="font-bold text-sm">{post.author_name}</span>
                {post.author_role === 'instructor' && <span class="text-[10px] bg-secondary text-white px-1.5 py-0.5 rounded">강사</span>}
                {post.author_role === 'admin' && <span class="text-[10px] bg-brand-orange text-white px-1.5 py-0.5 rounded">ADMIN</span>}
              </div>
              <div class="text-xs text-slate-500 dark:text-slate-400">
                {post.author_affiliation} · {new Date(post.created_at).toLocaleString('ko-KR')} · 조회 {post.view_count}
              </div>
            </div>
          </div>
          <div class="prose prose-slate max-w-none text-sm leading-relaxed whitespace-pre-wrap">{post.content}</div>
        </article>

        {/* 댓글 */}
        <div class="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800">
          <h3 class="font-black text-dark-text dark:text-slate-100 mb-4">
            <i class="fa-regular fa-comment text-primary mr-1"></i> 댓글 {(comments.results as any[]).length}개
          </h3>
          <div class="space-y-4 mb-6">
            {(comments.results as any[]).map((co: any) => (
              <div class={`p-4 rounded-lg border ${co.is_accepted ? 'bg-green-50 border-green-300' : 'bg-slate-50 border-slate-200'}`}>
                <div class="flex items-center gap-2 mb-2">
                  <div class="w-8 h-8 rounded-full bg-gradient-to-br from-secondary to-primary text-white flex items-center justify-center font-black text-xs">
                    {co.author_name.charAt(0)}
                  </div>
                  <span class="font-bold text-sm">{co.author_name}</span>
                  {co.author_role === 'instructor' && <span class="text-[10px] bg-secondary text-white px-1.5 py-0.5 rounded">강사</span>}
                  {co.is_accepted ? <span class="text-[10px] bg-brand-green text-white px-1.5 py-0.5 rounded"><i class="fa-solid fa-check"></i> 채택</span> : null}
                  <span class="text-xs text-slate-400 dark:text-slate-500 ml-auto">{new Date(co.created_at).toLocaleString('ko-KR')}</span>
                </div>
                <div class="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{co.content}</div>
              </div>
            ))}
          </div>

          {user ? (
            <form method="POST" action={`/community/post/${postId}/comment`}>
              <textarea name="content" rows={3} required placeholder="답변이나 의견을 남겨주세요" class="w-full px-4 py-3 border border-slate-300 dark:border-slate-700 rounded-lg resize-none focus:ring-2 focus:ring-primary"></textarea>
              <button type="submit" class="mt-2 px-6 py-2 bg-primary text-white font-bold rounded-lg hover:bg-secondary">
                댓글 작성
              </button>
            </form>
          ) : (
            <div class="text-center p-4 bg-slate-50 dark:bg-slate-950 rounded-lg text-sm text-slate-500 dark:text-slate-400">
              댓글 작성은 <a href="/login" class="text-primary font-bold">로그인</a> 후 가능합니다.
            </div>
          )}
        </div>
      </div>
      <Footer />
    </>,
    { title: post.title }
  )
})

// ============ 댓글 작성 ============
communityRoutes.post('/post/:id/comment', requireAuth, async (c) => {
  const user = c.get('user')!
  const postId = parseInt(c.req.param('id'))
  const body = await c.req.parseBody()
  const content = String(body.content || '').trim()

  if (!content) return c.redirect(`/community/post/${postId}`)

  await c.env.DB.prepare(`
    INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)
  `).bind(postId, user.id, content).run()

  return c.redirect(`/community/post/${postId}#comments`)
})
