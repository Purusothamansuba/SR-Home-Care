import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, Package, RefreshCw } from 'lucide-react'
import { ProductCard } from '../components/products/ProductCard'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import { EmptyState } from '../components/common/EmptyState'
import { productService } from '../services/productService'
import { useTranslation } from '../hooks/useTranslation'

export default function Shop({ fixedCategorySlug = null }) {
  const { t, localize } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()

  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '')
  const [selectedCategory, setSelectedCategory] = useState(
    fixedCategorySlug || searchParams.get('category') || 'all'
  )
  const [sortBy, setSortBy] = useState('featured')
  const [inStockOnly, setInStockOnly] = useState(false)

  useEffect(() => {
    setSelectedCategory(fixedCategorySlug || searchParams.get('category') || 'all')
  }, [fixedCategorySlug, searchParams])

  useEffect(() => {
    const q = searchParams.get('q')
    if (q !== null) setSearchQuery(q)
  }, [searchParams])

  const loadCatalogue = async () => {
    try {
      setLoading(true)
      setError('')
      const [prods, cats] = await Promise.all([
        productService.getActiveProducts(),
        productService.getCategories(),
      ])
      setProducts(prods)
      setCategories(cats)
    } catch (err) {
      setError(err.message || t.shop.errorLoading)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCatalogue()
  }, [])

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    let list = products.filter((p) => {
      if (selectedCategory !== 'all') {
        const catSlug = p.category?.slug?.toLowerCase() || ''
        if (catSlug !== selectedCategory.toLowerCase()) return false
      }

      if (inStockOnly && !p.hasAvailableVariant) {
        return false
      }

      if (query) {
        const en = (p.name_en || '').toLowerCase()
        const ta = (p.name_ta || '').toLowerCase()
        const descEn = (p.description_en || '').toLowerCase()
        const descTa = (p.description_ta || '').toLowerCase()
        const brand = (p.brand || '').toLowerCase()
        const variantMatch = (p.variants || []).some(
          (v) =>
            (v.variant_name_en || '').toLowerCase().includes(query) ||
            (v.variant_name_ta || '').toLowerCase().includes(query)
        )
        if (
          !en.includes(query) &&
          !ta.includes(query) &&
          !descEn.includes(query) &&
          !descTa.includes(query) &&
          !brand.includes(query) &&
          !variantMatch
        ) {
          return false
        }
      }

      return true
    })

    if (sortBy === 'price_asc') {
      list = [...list].sort((a, b) => {
        if (a.startingPrice === null) return 1
        if (b.startingPrice === null) return -1
        return a.startingPrice - b.startingPrice
      })
    } else if (sortBy === 'price_desc') {
      list = [...list].sort((a, b) => {
        if (a.startingPrice === null) return 1
        if (b.startingPrice === null) return -1
        return b.startingPrice - a.startingPrice
      })
    } else if (sortBy === 'name_asc') {
      list = [...list].sort((a, b) =>
        (a.name_en || '').localeCompare(b.name_en || '')
      )
    } else if (sortBy === 'newest') {
      list = [...list].sort(
        (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
      )
    } else {
      list = [...list].sort((a, b) => Number(b.is_featured) - Number(a.is_featured))
    }

    return list
  }, [products, selectedCategory, searchQuery, sortBy, inStockOnly])

  const activeCategoryObj = categories.find(
    (c) => c.slug?.toLowerCase() === selectedCategory.toLowerCase()
  )

  const pageTitle = fixedCategorySlug
    ? activeCategoryObj
      ? localize(activeCategoryObj.name_en, activeCategoryObj.name_ta)
      : fixedCategorySlug === 'home-care'
      ? t.home.homeCareTitle
      : fixedCategorySlug === 'pooja-items'
      ? t.home.poojaItemsTitle
      : t.shop.title
    : t.shop.title

  const handleClearFilters = () => {
    setSearchQuery('')
    if (!fixedCategorySlug) setSelectedCategory('all')
    setSortBy('featured')
    setInStockOnly(false)
    setSearchParams({})
  }

  return (
    <div className="container-app py-8 sm:py-12">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
          {pageTitle}
        </h1>
        <p className="mt-1 text-sm text-muted-brown sm:text-base">
          {t.shop.subtitle}
        </p>
      </div>

      {/* Filters Bar */}
      <div className="card-surface mb-6 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-center">
          {/* Search */}
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-brown" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.shop.searchPlaceholder}
              aria-label={t.shop.searchLabel}
              className="input-field pl-9"
            />
          </div>

          {/* Category Filter (hidden if fixedCategorySlug) */}
          {!fixedCategorySlug && (
            <div className="md:col-span-4">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                aria-label={t.product.category}
                className="input-field"
              >
                <option value="all">{t.shop.allCategories}</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {localize(cat.name_en, cat.name_ta)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Sort */}
          <div className={fixedCategorySlug ? 'md:col-span-7 md:flex md:justify-end' : 'md:col-span-3'}>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label={t.shop.sortBy}
              className="input-field md:max-w-[220px]"
            >
              <option value="featured">{t.shop.sortFeatured}</option>
              <option value="newest">Newest First</option>
              <option value="price_asc">{t.shop.sortPriceAsc}</option>
              <option value="price_desc">{t.shop.sortPriceDesc}</option>
              <option value="name_asc">{t.shop.sortNameAsc}</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-sandal pt-3 text-xs text-muted-brown">
          <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-charcoal">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-sandal-dark text-orange focus:ring-orange"
            />
            <span>In Stock Only</span>
          </label>
          {!loading && (
            <span>
              Showing <strong className="text-charcoal">{filteredProducts.length}</strong>{' '}
              {filteredProducts.length === 1 ? 'product' : 'products'}
            </span>
          )}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <LoadingSpinner label={t.shop.loading} />
      ) : error ? (
        <EmptyState
          icon={Package}
          title={t.shop.errorLoading}
          description={error}
          action={
            <button type="button" onClick={loadCatalogue} className="btn-secondary">
              <RefreshCw className="h-4 w-4" />
              <span>{t.shop.retry}</span>
            </button>
          }
        />
      ) : filteredProducts.length === 0 ? (
        <EmptyState
          icon={Package}
          title={t.shop.noProductsTitle}
          description={t.shop.noProductsDesc}
          action={
            (searchQuery || inStockOnly || (!fixedCategorySlug && selectedCategory !== 'all')) && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="btn-secondary"
              >
                {t.shop.clearFilters}
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  )
}
