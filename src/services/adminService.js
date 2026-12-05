import { supabase, PRODUCT_IMAGES_BUCKET } from '../lib/supabase'

export const adminService = {
  async getDashboardMetrics() {
    if (!supabase) {
      return {
        totalOrders: 0,
        pendingOrders: 0,
        deliveredOrders: 0,
        collectedRevenue: 0,
        activeProducts: 0,
        lowStockVariants: 0,
      }
    }

    const [ordersRes, paymentsRes, productsRes, variantsRes] = await Promise.all([
      supabase.from('orders').select('id, order_status'),
      supabase.from('payments').select('amount, status'),
      supabase.from('products').select('id, is_active'),
      supabase.from('product_variants').select('id, stock, is_active'),
    ])

    const orders = ordersRes.data || []
    const payments = paymentsRes.data || []
    const products = productsRes.data || []
    const variants = variantsRes.data || []

    const totalOrders = orders.length
    const pendingOrders = orders.filter((o) =>
      ['pending', 'confirmed', 'processing', 'packed'].includes(
        (o.order_status || '').toLowerCase()
      )
    ).length
    const deliveredOrders = orders.filter(
      (o) => (o.order_status || '').toLowerCase() === 'delivered'
    ).length

    const collectedRevenue = payments
      .filter((p) =>
        ['captured', 'paid', 'collected'].includes((p.status || '').toLowerCase())
      )
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)

    const activeProducts = products.filter((p) => p.is_active !== false).length
    const lowStockVariants = variants.filter(
      (v) => v.is_active !== false && (v.stock ?? 0) <= 5
    ).length

    return {
      totalOrders,
      pendingOrders,
      deliveredOrders,
      collectedRevenue,
      activeProducts,
      lowStockVariants,
    }
  },

  async getAllProducts() {
    if (!supabase) return []
    const { data, error } = await supabase
      .from('products')
      .select(`
        *,
        categories (id, slug, name_en, name_ta),
        product_variants (*),
        product_images (*)
      `)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data || []
  },

  async saveProduct(product) {
    if (!supabase) throw new Error('Supabase not configured')
    const { id, ...fields } = product
    if (id) {
      const { data, error } = await supabase
        .from('products')
        .update(fields)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data
    }
    const { data, error } = await supabase
      .from('products')
      .insert(fields)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async deleteProduct(productId) {
    if (!supabase) throw new Error('Supabase not configured')
    const { error } = await supabase.from('products').delete().eq('id', productId)
    if (error) throw error
  },

  async saveVariant(variant) {
    if (!supabase) throw new Error('Supabase not configured')
    const { id, ...fields } = variant
    if (id) {
      const { data, error } = await supabase
        .from('product_variants')
        .update(fields)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data
    }
    const { data, error } = await supabase
      .from('product_variants')
      .insert(fields)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async deleteVariant(variantId) {
    if (!supabase) throw new Error('Supabase not configured')
    const { error } = await supabase
      .from('product_variants')
      .delete()
      .eq('id', variantId)
    if (error) throw error
  },

  async uploadProductImage(productId, file, { isPrimary = false, displayOrder = 0 } = {}) {
    if (!supabase) throw new Error('Supabase not configured')
    const ext = file.name.split('.').pop() || 'webp'
    const fileName = `${productId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .upload(fileName, file, { upsert: false })
    if (uploadError) throw uploadError

    if (isPrimary) {
      await supabase
        .from('product_images')
        .update({ is_primary: false })
        .eq('product_id', productId)
    }

    const { data, error: dbError } = await supabase
      .from('product_images')
      .insert({
        product_id: productId,
        image_path: fileName,
        is_primary: isPrimary,
        display_order: displayOrder,
      })
      .select()
      .single()

    if (dbError) throw dbError
    return data
  },

  async setPrimaryImage(productId, imageId) {
    if (!supabase) throw new Error('Supabase not configured')
    await supabase
      .from('product_images')
      .update({ is_primary: false })
      .eq('product_id', productId)
    const { error } = await supabase
      .from('product_images')
      .update({ is_primary: true })
      .eq('id', imageId)
    if (error) throw error
  },

  async updateImageOrder(imageId, displayOrder) {
    if (!supabase) throw new Error('Supabase not configured')
    const { error } = await supabase
      .from('product_images')
      .update({ display_order: displayOrder })
      .eq('id', imageId)
    if (error) throw error
  },

  async deleteProductImage(image) {
    if (!supabase) throw new Error('Supabase not configured')
    if (image.image_path && !image.image_path.startsWith('/assets/')) {
      await supabase.storage
        .from(PRODUCT_IMAGES_BUCKET)
        .remove([image.image_path])
    }
    const { error } = await supabase
      .from('product_images')
      .delete()
      .eq('id', image.id)
    if (error) throw error
  },

  async getAllCategories() {
    if (!supabase) return []
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('display_order', { ascending: true })
    if (error) throw error
    return data || []
  },

  async saveCategory(category) {
    if (!supabase) throw new Error('Supabase not configured')
    const { id, ...fields } = category
    if (id) {
      const { data, error } = await supabase
        .from('categories')
        .update(fields)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data
    }
    const { data, error } = await supabase
      .from('categories')
      .insert(fields)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async getAllOrders() {
    if (!supabase) return []
    const { data, error } = await supabase
      .from('orders')
      .select(`
        *,
        order_items (*),
        payments (*)
      `)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data || []
  },

  /**
   * Order status updates & COD collection recording must go through
   * protected backend Edge Functions (`admin-update-order` / `admin-record-cod`).
   */
  async updateOrderStatus(orderId, orderStatus) {
    if (!supabase) throw new Error('Supabase not configured')
    const { data, error } = await supabase.functions.invoke('admin-update-order', {
      body: { orderId, orderStatus },
    })
    if (error) {
      throw new Error(
        error.message ||
          'Protected backend function (admin-update-order) is not deployed.'
      )
    }
    return data
  },

  async recordCodCollection(orderId) {
    if (!supabase) throw new Error('Supabase not configured')
    const { data, error } = await supabase.functions.invoke('admin-record-cod', {
      body: { orderId },
    })
    if (error) {
      throw new Error(
        error.message ||
          'Protected backend function (admin-record-cod) is not deployed.'
      )
    }
    return data
  },

  async adjustInventory(variantId, newStock, reason = '') {
    if (!supabase) throw new Error('Supabase not configured')
    const { data, error } = await supabase.functions.invoke('admin-adjust-stock', {
      body: { variantId, newStock, reason },
    })
    if (error) {
      throw new Error(
        error.message ||
          'Protected backend function (admin-adjust-stock) is not deployed.'
      )
    }
    return data
  },

  async getAllDeliveryZones() {
    if (!supabase) return []
    const { data, error } = await supabase
      .from('delivery_zones')
      .select('*')
      .order('district', { ascending: true })
    if (error) throw error
    return data || []
  },

  async saveDeliveryZone(zone) {
    if (!supabase) throw new Error('Supabase not configured')
    const { id, ...fields } = zone
    if (id) {
      const { data, error } = await supabase
        .from('delivery_zones')
        .update(fields)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data
    }
    const { data, error } = await supabase
      .from('delivery_zones')
      .insert(fields)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async deleteDeliveryZone(zoneId) {
    if (!supabase) throw new Error('Supabase not configured')
    const { error } = await supabase
      .from('delivery_zones')
      .delete()
      .eq('id', zoneId)
    if (error) throw error
  },

  async getCustomers() {
    if (!supabase) return []
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw error
    return data || []
  },
}
