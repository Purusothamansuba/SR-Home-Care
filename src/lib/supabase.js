import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || ''
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() || ''

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey)

if (!isSupabaseConfigured) {
  console.error(
    '[Supabase] Missing environment variables: ensure VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY are set in .env'
  )
}

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null

export const PRODUCT_IMAGES_BUCKET = 'product-images'
export const PRODUCT_PLACEHOLDER_PATH = '/assets/placeholders/product-placeholder.webp'

/**
 * Simple connection test that fetches rows from the existing `categories` table.
 */
export async function testSupabaseConnection() {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      categories: [],
      error:
        'Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY in .env.',
    }
  }

  const { data, error } = await supabase
    .from('categories')
    .select('id, slug, name_en, name_ta, is_active')
    .order('display_order', { ascending: true })

  if (error) {
    return {
      ok: false,
      categories: [],
      error: error.message,
    }
  }

  return {
    ok: true,
    categories: data || [],
    error: null,
  }
}

/**
 * Resolves a stored image path from `product_images` into a displayable URL.
 * Supports local `/assets/...` paths or Supabase Storage `product-images` paths.
 */
export function getProductImageUrl(storagePath) {
  if (!storagePath) return PRODUCT_PLACEHOLDER_PATH
  if (storagePath.startsWith('/assets/')) return storagePath
  if (storagePath.startsWith('http://') || storagePath.startsWith('https://')) {
    return storagePath
  }
  if (!supabase) return PRODUCT_PLACEHOLDER_PATH
  const { data } = supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(storagePath)
  return data?.publicUrl || PRODUCT_PLACEHOLDER_PATH
}
