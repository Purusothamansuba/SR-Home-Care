import { Link } from 'react-router-dom'
import { BrandLogo } from '../common/BrandLogo'
import { LanguageToggle } from '../common/LanguageToggle'
import { useTranslation } from '../../hooks/useTranslation'

export function Footer() {
  const { t } = useTranslation()

  return (
    <footer className="border-t border-sandal-dark/60 bg-sandal-light/40 text-charcoal">
      <div className="container-app py-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-3">
            <BrandLogo />
            <p className="text-sm font-semibold text-charcoal">{t.brand.name}</p>
            <p className="text-sm leading-relaxed text-muted-brown">
              {t.footer.description}
            </p>
            <div className="pt-1">
              <LanguageToggle />
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-charcoal">
              {t.footer.quickLinks}
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-brown">
              <li>
                <Link to="/" className="hover:text-orange">
                  {t.nav.home}
                </Link>
              </li>
              <li>
                <Link to="/shop" className="hover:text-orange">
                  {t.nav.shop}
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-orange">
                  {t.nav.cart}
                </Link>
              </li>
              <li>
                <Link to="/orders" className="hover:text-orange">
                  {t.nav.orders}
                </Link>
              </li>
              <li>
                <Link to="/account" className="hover:text-orange">
                  {t.nav.account}
                </Link>
              </li>
            </ul>
          </div>

          {/* Categories 
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-charcoal">
              {t.footer.categories}
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-brown">
              <li>
                <Link to="/category/home-care" className="hover:text-orange">
                  {t.home.homeCareTitle}
                </Link>
              </li>
              <li>
                <Link to="/category/pooja-items" className="hover:text-orange">
                  {t.home.poojaItemsTitle}
                </Link>
              </li>
            </ul>
          </div>
          */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-charcoal">
              Contact Us
            </h3>
            <ul className="mt-3 space-y-3 text-sm text-muted-brown">
              <li>
                <p className="font-semibold text-charcoal">Phone</p>
                <a href="tel:+919171838339" className="hover:text-orange">
                  +91 91718 38339
                </a>
              </li>
              <li>
                <p className="font-semibold text-charcoal">Email</p>
                <a href="mailto:srhomecare96@gmail.com" className="break-all hover:text-orange">
                  srhomecare96@gmail.com
                </a>
              </li>
            </ul>
          </div>

          {/* Delivery Rules */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-charcoal">
              {t.footer.delivery}
            </h3>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted-brown">
              <li>{t.footer.kanchipuramRule}</li>
              <li>{t.footer.otherTnRule}</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-sandal-dark/50 pt-6 text-center text-xs text-muted-brown sm:flex sm:items-center sm:justify-between sm:text-left">
          <p>
            © {new Date().getFullYear()} {t.footer.rights}
          </p>
          <p className="mt-1 sm:mt-0">{t.brand.tagline}</p>
        </div>
      </div>
    </footer>
  )
}
