import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { ProductCard } from '../products/ProductCard'
import { useTranslation } from '../../hooks/useTranslation'

export function FeaturedProductsSection({ products = [] }) {
  const { t } = useTranslation()

  if (!products || products.length === 0) {
    return null
  }

  return (
    <section className="border-y border-sandal/70 bg-sandal-light/30 py-12 sm:py-16">
      <div className="container-app">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
              {t.home.featuredTitle}
            </h2>
            <p className="mt-1 text-sm text-muted-brown sm:text-base">
              {t.home.featuredSubtitle}
            </p>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange hover:text-orange-hover"
          >
            <span>{t.home.viewAllProducts}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  )
}
