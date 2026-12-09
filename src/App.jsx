import { useEffect, useRef, lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import ScrollToTop from './components/ScrollToTop'
import { Footer } from './components/Sections'
import HomePage from './pages/HomePage'
const AboutPage = lazy(() => import('./pages/AboutPage'))
const FAQPage = lazy(() => import('./pages/FAQPage'))
const ProjectDetailPage = lazy(() => import('./pages/ProjectDetailPage'))

function StarfieldBackground() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const ctx = canvas.getContext('2d')
    const isTouch = window.matchMedia('(pointer: coarse)').matches
    const mouse = { x: -9999, y: -9999 }
    let particles = []
    let raf = null
    let width = 0
    let height = 0
    let started = false
    let resizeTimer = null

    const colors = [
      [255, 255, 255, 0.9],
      [180, 210, 255, 0.75],
      [255, 200, 150, 0.65],
      [200, 230, 255, 0.55],
      [255, 220, 180, 0.5],
    ]

    const setSize = () => {
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = width
      canvas.height = height
    }

    const build = () => {
      // far fewer particles on phones: it is decorative, and the main thread is precious there
      const max = isTouch ? 35 : 120
      const count = Math.min(max, Math.floor((width * height) / 12000))
      particles = Array.from({ length: count }, () => ({
        baseX: Math.random() * width,
        baseY: Math.random() * height,
        x: 0,
        y: 0,
        r: Math.random() * 1.6 + 0.4,
        vx: (Math.random() - 0.5) * 0.15,
        vy: (Math.random() - 0.5) * 0.15,
        c: colors[Math.floor(Math.random() * colors.length)],
        twinkle: Math.random() * Math.PI * 2,
      }))
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      for (const p of particles) {
        p.baseX += p.vx
        p.baseY += p.vy
        if (p.baseX < 0) p.baseX = width
        if (p.baseX > width) p.baseX = 0
        if (p.baseY < 0) p.baseY = height
        if (p.baseY > height) p.baseY = 0

        let x = p.baseX
        let y = p.baseY
        if (!isTouch) {
          const dx = p.baseX - mouse.x
          const dy = p.baseY - mouse.y
          const dist = Math.sqrt(dx * dx + dy * dy) || 1
          const push = Math.max(0, 1 - dist / 280) * 28
          x += (dx / dist) * push
          y += (dy / dist) * push
        }

        p.twinkle += 0.02
        const a = p.c[3] * (0.55 + 0.45 * Math.sin(p.twinkle))
        ctx.beginPath()
        ctx.arc(x, y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(${p.c[0]},${p.c[1]},${p.c[2]},${a})`
        ctx.fill()
      }
      raf = requestAnimationFrame(draw)
    }

    const stop = () => {
      if (raf) cancelAnimationFrame(raf)
      raf = null
    }
    const run = () => {
      if (started && !raf) raf = requestAnimationFrame(draw)
    }

    // Mobile browsers fire "resize" whenever the URL bar collapses while scrolling.
    // Only rebuild when the width really changes, and debounce.
    const onResize = () => {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        if (window.innerWidth === width) return
        setSize()
        build()
      }, 200)
    }
    const onMove = (e) => {
      mouse.x = e.clientX
      mouse.y = e.clientY
    }
    const onVisibility = () => (document.hidden ? stop() : run())

    setSize()
    build()
    window.addEventListener('resize', onResize)
    if (!isTouch) window.addEventListener('mousemove', onMove, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)

    // Don't compete with first paint / LCP: start animating once the browser is idle
    const begin = () => {
      started = true
      run()
    }
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(begin, { timeout: 2500 })
      : setTimeout(begin, 1500)

    return () => {
      window.cancelIdleCallback ? window.cancelIdleCallback(idle) : clearTimeout(idle)
      clearTimeout(resizeTimer)
      stop()
      window.removeEventListener('resize', onResize)
      window.removeEventListener('mousemove', onMove)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    />
  )
}

/** Scroll to top on route change; honour hash anchors on home */
function RouteScrollManager() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      const id = hash.replace('#', '')
      // Wait a tick for home sections to mount
      requestAnimationFrame(() => {
        const el = document.getElementById(id)
        if (el) el.scrollIntoView({ behavior: 'smooth' })
        else window.scrollTo(0, 0)
      })
    } else {
      window.scrollTo(0, 0)
    }
  }, [pathname, hash])

  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <div
        style={{
          fontFamily: "'Inter', sans-serif",
          background: '#0a0a0a',
          color: '#f0f0f0',
          overflowX: 'hidden',
          position: 'relative',
        }}
      >
        <StarfieldBackground />

        <div style={{ position: 'relative', zIndex: 1 }}>
          <RouteScrollManager />
          <Navbar />
          <Suspense fallback={<div style={{ minHeight: '100vh' }} />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/faq" element={<FAQPage />} />
              <Route path="/projects/:slug" element={<ProjectDetailPage />} />
            </Routes>
          </Suspense>
          <Footer />
          <ScrollToTop />
        </div>
      </div>
    </BrowserRouter>
  )
}
