import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Package } from 'lucide-react'
import { HeroSection } from '../components/home/HeroSection'
import { CategorySection } from '../components/home/CategorySection'
import { FeaturedProductsSection } from '../components/home/FeaturedProductsSection'
import { WhyChooseSection } from '../components/home/WhyChooseSection'
import { DeliveryInfoSection } from '../components/home/DeliveryInfoSection'
import { ProductCard } from '../components/products/ProductCard'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import { EmptyState } from '../components/common/EmptyState'
import { productService } from '../services/productService'
import { useTranslation } from '../hooks/useTranslation'

export default function Home() {
  const { t } = useTranslation()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      try {
        setLoading(true)
        const data = await productService.getActiveProducts({ limit: 12 })
        if (active) setProducts(data)
      } catch (err) {
        if (active) setError(err.message || t.shop.errorLoading)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [t.shop.errorLoading])

  const featuredProducts = products.filter((p) => p.is_featured)
  const previewProducts = products.slice(0, 8)

  return (
    <div>
      <HeroSection />

      <CategorySection />

      <FeaturedProductsSection products={featuredProducts} />

      {/* Product Catalogue Preview */}
      <section className="py-12 sm:py-16">
        <div className="container-app">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
                {t.home.catalogueTitle}
              </h2>
              <p className="mt-1 text-sm text-muted-brown sm:text-base">
                {t.home.catalogueSubtitle}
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

          {loading ? (
            <LoadingSpinner label={t.shop.loading} />
          ) : error ? (
            <EmptyState
              icon={Package}
              title={t.shop.errorLoading}
              description={error}
            />
          ) : previewProducts.length === 0 ? (
            <EmptyState
              icon={Package}
              title={t.shop.noProductsTitle}
              description={t.shop.noProductsDesc}
              action={
                <Link to="/shop" className="btn-secondary">
                  {t.home.viewAllProducts}
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
              {previewProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      <WhyChooseSection />

      <DeliveryInfoSection />
    </div>
  )
}
