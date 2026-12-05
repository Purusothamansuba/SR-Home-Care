import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Menu, X, ShoppingBag, Search, User, ShieldCheck } from 'lucide-react'
import { BrandLogo } from '../common/BrandLogo'
import { LanguageToggle } from '../common/LanguageToggle'
import { useCartStore } from '../../store/cartStore'
import { useAuth } from '../../hooks/useAuth'
import { useTranslation } from '../../hooks/useTranslation'

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [lgSearchOpen, setLgSearchOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { isAuthenticated, isAdmin } = useAuth()
  const items = useCartStore((state) => state.items)
  const itemCount = items.reduce((sum, i) => sum + (i.quantity || 0), 0)

  const handleSearch = (e) => {
    e.preventDefault()
    const trimmed = searchTerm.trim()
    setMobileOpen(false)
    setLgSearchOpen(false)
    if (trimmed) {
      navigate(`/shop?q=${encodeURIComponent(trimmed)}`)
    } else {
      navigate('/shop')
    }
  }

  const desktopNavLinkClass = ({ isActive }) =>
    `whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] font-semibold transition-colors duration-150 xl:px-3 xl:text-[15px] ${
      isActive
        ? 'bg-orange-light/85 text-orange'
        : 'text-charcoal hover:bg-white/80 hover:text-orange'
    }`

  const mobileNavLinkClass = ({ isActive }) =>
    `rounded-xl px-3.5 py-2.5 text-[15px] font-semibold transition-colors ${
      isActive
        ? 'bg-orange-light/85 text-orange'
        : 'text-charcoal hover:bg-cream hover:text-orange'
    }`

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 pt-2.5 sm:pt-3.5">
      <div className="container-app">
        <div className="pointer-events-auto rounded-2xl border border-sandal-dark/50 bg-cream/85 px-3.5 shadow-card backdrop-blur-sm sm:px-5">
          <div className="flex h-14 items-center justify-between gap-2 sm:h-16 lg:h-[68px] lg:gap-3">
            {/* Left: Full Brand Logo */}
            <BrandLogo />

            {/* Center: Desktop Navigation */}
            <nav
              className="hidden items-center gap-0.5 rounded-xl border border-sandal/60 bg-white/70 p-1 lg:flex xl:gap-1"
              aria-label="Main navigation"
            >
              <NavLink to="/" end className={desktopNavLinkClass}>
                {t.nav.home}
              </NavLink>
              <NavLink to="/shop" className={desktopNavLinkClass}>
                {t.nav.shop}
              </NavLink>
              <NavLink to="/category/home-care" className={desktopNavLinkClass}>
                {t.nav.homeCare}
              </NavLink>
              <NavLink to="/category/pooja-items" className={desktopNavLinkClass}>
                {t.nav.poojaItems}
              </NavLink>
            </nav>

            {/* Right: Search, Language, Account/Login & Cart */}
            <div className="hidden shrink-0 items-center gap-2 lg:flex xl:gap-2.5">
              {/* Inline search on xl+, compact toggle on lg */}
              <form
                onSubmit={handleSearch}
                className="relative hidden w-44 xl:block 2xl:w-56"
              >
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-brown" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={t.nav.searchPlaceholder}
                  aria-label={t.nav.searchPlaceholder}
                  className="w-full rounded-xl border border-sandal-dark/70 bg-white/90 py-1.5 pl-9 pr-3 text-sm text-charcoal placeholder:text-muted-brown-light transition-colors focus:border-orange focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange/15"
                />
              </form>

              <button
                type="button"
                onClick={() => setLgSearchOpen((prev) => !prev)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sandal-dark/70 bg-white/90 text-charcoal transition-colors hover:border-orange hover:text-orange xl:hidden"
                aria-label={t.nav.searchPlaceholder}
              >
                <Search className="h-4 w-4" />
              </button>

              <LanguageToggle className="shrink-0" />

              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-sandal-dark bg-sandal-light/80 px-2.5 py-1.5 text-xs font-semibold text-charcoal transition-colors hover:bg-sandal-light"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-orange" />
                  <span className="whitespace-nowrap">{t.nav.admin}</span>
                </Link>
              )}

              <Link
                to={isAuthenticated ? '/account' : '/login'}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-sandal-dark/70 bg-white/90 px-3 py-1.5 text-[13px] font-semibold text-charcoal transition-colors hover:border-orange/60 hover:bg-white hover:text-orange xl:px-3.5 xl:text-sm"
              >
                <User className="h-4 w-4 shrink-0" />
                <span>{isAuthenticated ? t.nav.account : t.nav.login}</span>
              </Link>

              <Link
                to="/cart"
                className="relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-charcoal px-3 py-1.5 text-[13px] font-semibold text-white shadow-soft transition-colors hover:bg-charcoal-light xl:px-3.5 xl:text-sm"
                aria-label={t.nav.cart}
              >
                <ShoppingBag className="h-4 w-4 shrink-0" />
                <span>{t.nav.cart}</span>
                {itemCount > 0 && (
                  <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-orange px-1.5 text-xs font-bold text-white">
                    {itemCount}
                  </span>
                )}
              </Link>
            </div>

            {/* Mobile & Tablet Actions */}
            <div className="flex shrink-0 items-center gap-2 lg:hidden">
              <Link
                to="/cart"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sandal-dark/70 bg-white/90 text-charcoal transition-colors hover:border-orange sm:h-10 sm:w-10"
                aria-label={t.nav.cart}
              >
                <ShoppingBag className="h-4 w-4 sm:h-5 sm:w-5" />
                {itemCount > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-orange px-1 text-[11px] font-bold text-white">
                    {itemCount}
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sandal-dark/70 bg-white/90 text-charcoal transition-colors hover:bg-white sm:h-10 sm:w-10"
                aria-label={mobileOpen ? t.nav.close : t.nav.menu}
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? (
                  <X className="h-4 w-4 sm:h-5 sm:w-5" />
                ) : (
                  <Menu className="h-4 w-4 sm:h-5 sm:w-5" />
                )}
              </button>
            </div>
          </div>

          {/* Expandable Search Bar for 1024px–1279px (lg) */}
          {lgSearchOpen && (
            <div className="hidden border-t border-sandal/60 py-3 lg:block xl:hidden">
              <form onSubmit={handleSearch} className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-brown" />
                <input
                  type="search"
                  autoFocus
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={t.nav.searchPlaceholder}
                  className="input-field rounded-xl pl-9"
                />
              </form>
            </div>
          )}

          {/* Mobile & Tablet Slide-down Drawer */}
          {mobileOpen && (
            <div className="border-t border-sandal/60 py-4 lg:hidden">
              <div className="space-y-4">
                <form onSubmit={handleSearch} className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-brown" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={t.nav.searchPlaceholder}
                    className="input-field rounded-xl pl-9"
                  />
                </form>

                <nav className="grid grid-cols-1 gap-1" aria-label="Mobile navigation">
                  <NavLink
                    to="/"
                    end
                    onClick={() => setMobileOpen(false)}
                    className={mobileNavLinkClass}
                  >
                    {t.nav.home}
                  </NavLink>
                  <NavLink
                    to="/shop"
                    onClick={() => setMobileOpen(false)}
                    className={mobileNavLinkClass}
                  >
                    {t.nav.shop}
                  </NavLink>
                  <NavLink
                    to="/category/home-care"
                    onClick={() => setMobileOpen(false)}
                    className={mobileNavLinkClass}
                  >
                    {t.nav.homeCare}
                  </NavLink>
                  <NavLink
                    to="/category/pooja-items"
                    onClick={() => setMobileOpen(false)}
                    className={mobileNavLinkClass}
                  >
                    {t.nav.poojaItems}
                  </NavLink>
                  <NavLink
                    to={isAuthenticated ? '/orders' : '/login'}
                    onClick={() => setMobileOpen(false)}
                    className={mobileNavLinkClass}
                  >
                    {t.nav.orders}
                  </NavLink>
                  <NavLink
                    to={isAuthenticated ? '/account' : '/login'}
                    onClick={() => setMobileOpen(false)}
                    className={mobileNavLinkClass}
                  >
                    {isAuthenticated ? t.nav.account : t.nav.login}
                  </NavLink>
                  {isAdmin && (
                    <NavLink
                      to="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl bg-sandal-light/70 px-3.5 py-2.5 text-[15px] font-semibold text-charcoal"
                    >
                      {t.nav.admin}
                    </NavLink>
                  )}
                </nav>

                <div className="flex items-center justify-between border-t border-sandal/60 pt-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-brown">
                    Language
                  </span>
                  <LanguageToggle />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
