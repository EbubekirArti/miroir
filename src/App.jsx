import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import Cursor from './components/Cursor'
import Landing from './landing/Landing'
import './lib/gsap'

const Studio = lazy(() => import('./studio/Studio'))
// Polices des calques texte (chargées avec le studio)
const loadFonts = () => Promise.all([
  import('@fontsource/bebas-neue'), import('@fontsource/anton'), import('@fontsource/permanent-marker'), import('@fontsource/pacifico'),
  import('@fontsource-variable/caveat'), import('@fontsource-variable/playfair-display'), import('@fontsource-variable/space-grotesk'),
  import('@fontsource-variable/inter-tight/wght-italic.css').catch(() => null),
])

function StudioRoute() {
  useEffect(() => { loadFonts() }, [])
  return (
    <Suspense fallback={<div className="grid h-[100svh] place-items-center bg-ink font-mono text-xs tracking-widest text-mute uppercase">Chargement du studio…</div>}>
      <Studio />
    </Suspense>
  )
}

export default function App() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <>
      <Cursor />
      <Routes>
        <Route path="/studio" element={<StudioRoute />} />
        <Route path="*" element={<Landing />} />
      </Routes>
    </>
  )
}
