import { Outlet, useLocation } from 'react-router-dom'
import { Header } from './Header'
import { Footer } from './Footer'

export function MainLayout() {
  const { pathname } = useLocation()
  const isHome = pathname === '/'

  return (
    <div className="flex min-h-screen flex-col bg-cream text-charcoal">
      <Header />
      <main className={`flex-1 ${isHome ? '' : 'pt-20 sm:pt-24'}`}>
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
