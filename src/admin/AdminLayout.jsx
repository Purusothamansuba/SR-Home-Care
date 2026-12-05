import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingCart,
  Boxes,
  Truck,
  Users,
  Settings,
  ArrowLeft,
  Menu,
  X,
  LogOut,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useTranslation } from '../hooks/useTranslation'
import { LanguageToggle } from '../components/common/LanguageToggle'

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user, signOut } = useAuth()
  const { t } = useTranslation()

  const navItems = [
    { to: '/admin', end: true, icon: LayoutDashboard, label: t.admin.nav.dashboard },
    { to: '/admin/products', icon: Package, label: t.admin.nav.products },
    { to: '/admin/categories', icon: FolderTree, label: t.admin.nav.categories },
    { to: '/admin/orders', icon: ShoppingCart, label: t.admin.nav.orders },
    { to: '/admin/inventory', icon: Boxes, label: t.admin.nav.inventory },
    { to: '/admin/delivery', icon: Truck, label: t.admin.nav.delivery },
    { to: '/admin/customers', icon: Users, label: t.admin.nav.customers },
    { to: '/admin/settings', icon: Settings, label: t.admin.nav.settings },
  ]

  const navClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-orange text-white'
        : 'text-charcoal hover:bg-sandal-light/70'
    }`

  const SidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="border-b border-sandal px-4 py-4">
        <p className="text-sm font-extrabold tracking-tight text-charcoal">
          {t.admin.panelTitle}
        </p>
        <p className="mt-0.5 truncate text-xs text-muted-brown">{user?.email}</p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {navItems.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={navClass}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
      </nav>

      <div className="space-y-2 border-t border-sandal p-3">
        <Link
          to="/"
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-charcoal hover:bg-sandal-light/60"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t.admin.nav.backToStore}</span>
        </Link>
        <button
          type="button"
          onClick={signOut}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
        >
          <LogOut className="h-4 w-4" />
          <span>{t.auth.signOut}</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-cream text-charcoal">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-sandal bg-white lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-charcoal/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white shadow-xl">
            <div className="flex justify-end p-2">
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-2 text-charcoal hover:bg-cream"
                aria-label={t.nav.close}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-sandal bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-sandal-dark p-2 text-charcoal lg:hidden"
              aria-label={t.nav.menu}
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-bold text-charcoal lg:hidden">
              {t.admin.panelTitle}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <LanguageToggle />
            <span className="hidden text-xs font-medium text-muted-brown sm:inline">
              {user?.email}
            </span>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
