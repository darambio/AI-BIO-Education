import { Hono } from 'hono'
import { renderer } from './renderer'
import { authMiddleware } from './utils/auth'
import type { Bindings, Variables } from './types'

// Route modules
import { publicRoutes } from './routes/public'
import { authRoutes } from './routes/auth'
import { dashboardRoutes } from './routes/dashboard'
import { lmsRoutes } from './routes/lms'
import { communityRoutes } from './routes/community'
import { adminRoutes } from './routes/admin'
import { apiRoutes } from './routes/api'
import { aiRoutes } from './routes/ai'
import { certificateRoutes } from './routes/certificates'
import { selfStudyRoutes } from './routes/self-study'

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>()

// Global middleware
app.use('*', authMiddleware)
app.use(renderer)

// Mount routes
app.route('/', publicRoutes)
app.route('/', authRoutes)
app.route('/dashboard', dashboardRoutes)
app.route('/learn', lmsRoutes)
app.route('/community', communityRoutes)
app.route('/admin', adminRoutes)
app.route('/api', apiRoutes)
app.route('/api/ai', aiRoutes)
app.route('/certificate', certificateRoutes)
app.route('/self-study', selfStudyRoutes)

// 404
app.notFound((c) => {
  return c.render(
    <div class="min-h-screen flex items-center justify-center">
      <div class="text-center">
        <h1 class="text-6xl font-black text-primary">404</h1>
        <p class="text-slate-600 mt-4">페이지를 찾을 수 없습니다.</p>
        <a href="/" class="inline-block mt-6 px-6 py-3 bg-primary text-white rounded-lg font-medium">홈으로</a>
      </div>
    </div>,
    { title: '404' }
  )
})

export default app
