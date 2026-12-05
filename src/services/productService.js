import { supabase, isSupabaseConfigured } from '../lib/supabase'

const PRODUCT_SELECT = `
  id,
  slug,
  category_id,
  name_en,
  name_ta,
  description_en,
  description_ta,
  source_type,
  is_active,
  is_featured,
  created_at,
  categories (
    id,
    slug,
    name_en,
    name_ta
  ),
  product_variants (
    id,
    variant_name_en,
    variant_name_ta,
    price,
    stock,
    sku,
    is_active
  ),
  product_images (
    id,
    image_path,
    is_primary,
    display_order
  )
`

export function normalizeProduct(raw) {
  if (!raw) return null
  const variants = (raw.product_variants || []).filter((v) => v.is_active !== false)
  const images = [...(raw.product_images || [])].sort((a, b) => {
    if (a.is_primary && !b.is_primary) return -1
    if (!a.is_primary && b.is_primary) return 1
    return (a.display_order ?? 0) - (b.display_order ?? 0)
  })

  const pricedVariants = variants.filter(
    (v) => v.price !== null && v.price !== undefined && !Number.isNaN(Number(v.price))
  )
  const startingPrice =
    pricedVariants.length > 0
      ? Math.min(...pricedVariants.map((v) => Number(v.price)))
      : null

  const availableVariants = variants.filter((v) => (v.stock ?? 0) > 0)

  return {
    ...raw,
    category: raw.categories || null,
    variants,
    allVariants: raw.product_variants || [],
    availableVariants,
    images,
    primaryImage: images[0]?.image_path || null,
    startingPrice,
    hasAvailableVariant: availableVariants.length > 0,
  }
}

export const productService = {
  async getCategories() {
    if (!isSupabaseConfigured || !supabase) return []
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true })
    if (error) throw error
    return data || []
  },

  async getActiveProducts({ featuredOnly = false, categorySlug = null, limit = null } = {}) {
    if (!isSupabaseConfigured || !supabase) return []
    let query = supabase
      .from('products')
      .select(PRODUCT_SELECT)
      .eq('is_active', true)
      .order('created_at', { ascending: false })

    if (featuredOnly) {
      query = query.eq('is_featured', true)
    }

    if (limit) {
      query = query.limit(limit)
    }

    const { data, error } = await query
    if (error) throw error

    let normalized = (data || []).map(normalizeProduct)

    if (categorySlug) {
      normalized = normalized.filter(
        (p) => p.category?.slug?.toLowerCase() === categorySlug.toLowerCase()
      )
    }

    return normalized
  },

  async getProductBySlug(slug) {
    if (!isSupabaseConfigured || !supabase || !slug) return null
    const { data, error } = await supabase
      .from('products')
      .select(PRODUCT_SELECT)
      .eq('slug', slug)
      .eq('is_active', true)
      .maybeSingle()
    if (error) throw error
    return normalizeProduct(data)
  },

  async getRelatedProducts(categoryId, excludeProductId, limit = 4) {
    if (!isSupabaseConfigured || !supabase || !categoryId) return []
    const { data, error } = await supabase
      .from('products')
      .select(PRODUCT_SELECT)
      .eq('is_active', true)
      .eq('category_id', categoryId)
      .neq('id', excludeProductId)
      .limit(limit)
    if (error) throw error
    return (data || []).map(normalizeProduct)
  },
}
