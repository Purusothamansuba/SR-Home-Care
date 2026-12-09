import { supabase, PRODUCT_IMAGES_BUCKET } from '../lib/supabase'

async function invokeAdminFunction(fnName, payload, fallbackMessage) {
  if (!supabase) throw new Error('Supabase not configured')

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession()

  if (sessionError || !session?.access_token) {
    throw new Error('Your session has expired. Please sign in again.')
  }

  const { data, error } = await supabase.functions.invoke(fnName, {
    body: payload,
    headers: {
      Authorization: `Bearer ${session.access_token}`,
    },
  })

  if (error) {
    let detailedMessage = error.message || fallbackMessage
    if (error.context && typeof error.context.json === 'function') {
      try {
        const errBody = await error.context.json()
        if (errBody?.error) detailedMessage = errBody.error
      } catch {
        // Ignore non-JSON error body
      }
    }
    throw new Error(detailedMessage)
  }

  if (data?.error) {
    throw new Error(data.error)
  }

  return data
}

export const adminService = {
  async getDashboardMetrics(dateRange = 'all') {
    if (!supabase) {
      return {
        totalOrders: 0,
        pendingOrders: 0,
        deliveredOrders: 0,
        cancelledOrders: 0,
        collectedRevenue: 0,
        upiRevenue: 0,
        codRevenue: 0,
        pendingCodRevenue: 0,
        upiOrdersCount: 0,
        codOrdersCount: 0,
        activeProducts: 0,
        lowStockVariants: 0,
        recentOrders: [],
        lowStockItems: [],
      }
    }

    const [ordersRes, paymentsRes, productsRes, variantsRes] = await Promise.all([
      supabase
        .from('orders')
        .select(
          'id, order_number, customer_name, customer_phone, delivery_district, delivery_pincode, total, order_status, payment_status, payment_method, created_at'
        )
        .order('created_at', { ascending: false }),
      supabase.from('payments').select('amount, status, method, created_at'),
      supabase.from('products').select('id, name_en, is_active'),
      supabase
        .from('product_variants')
        .select('id, product_id, variant_name_en, sku, stock, is_active'),
    ])

    const allOrders = ordersRes.data || []
    const allPayments = paymentsRes.data || []
    const products = productsRes.data || []
    const variants = variantsRes.data || []

    let cutoffMs = null
    const now = new Date()
    if (dateRange === 'today') {
      cutoffMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
    } else if (dateRange === '7d') {
      cutoffMs = now.getTime() - 7 * 24 * 60 * 60 * 1000
    } else if (dateRange === '30d') {
      cutoffMs = now.getTime() - 30 * 24 * 60 * 60 * 1000
    }

    const inRange = (row) => {
      if (cutoffMs === null) return true
      const ts = row?.created_at ? new Date(row.created_at).getTime() : 0
      return ts >= cutoffMs
    }

    const orders = allOrders.filter(inRange)
    const payments = allPayments.filter(inRange)

    const productNameMap = new Map(products.map((p) => [p.id, p.name_en]))

    const totalOrders = orders.length
    const pendingOrders = orders.filter((o) =>
      ['pending', 'confirmed', 'processing'].includes(
        (o.order_status || '').toLowerCase()
      )
    ).length
    const deliveredOrders = orders.filter(
      (o) => (o.order_status || '').toLowerCase() === 'delivered'
    ).length
    const cancelledOrders = orders.filter(
      (o) => (o.order_status || '').toLowerCase() === 'cancelled'
    ).length

    const collectedPayments = payments.filter((p) =>
      ['captured', 'paid', 'collected'].includes((p.status || '').toLowerCase())
    )
    const collectedRevenue = collectedPayments.reduce(
      (sum, p) => sum + (Number(p.amount) || 0),
      0
    )
    const upiRevenue = collectedPayments
      .filter((p) => (p.method || '').toLowerCase() === 'upi')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
    const codRevenue = collectedPayments
      .filter((p) => (p.method || '').toLowerCase() === 'cod')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)

    const pendingCodRevenue = orders
      .filter(
        (o) =>
          (o.payment_method || '').toLowerCase() === 'cod' &&
          (o.order_status || '').toLowerCase() !== 'cancelled' &&
          !['paid', 'collected'].includes((o.payment_status || '').toLowerCase())
      )
      .reduce((sum, o) => sum + (Number(o.total) || 0), 0)

    const upiOrdersCount = orders.filter(
      (o) => (o.payment_method || '').toLowerCase() === 'upi'
    ).length
    const codOrdersCount = orders.filter(
      (o) => (o.payment_method || '').toLowerCase() === 'cod'
    ).length

    const activeProducts = products.filter((p) => p.is_active !== false).length
    const lowStockList = variants
      .filter((v) => v.is_active !== false && (v.stock ?? 0) <= 5)
      .sort((a, b) => (a.stock ?? 0) - (b.stock ?? 0))
      .map((v) => ({
        ...v,
        productName: productNameMap.get(v.product_id) || 'Product',
      }))

    return {
      totalOrders,
      pendingOrders,
      deliveredOrders,
      cancelledOrders,
      collectedRevenue,
      upiRevenue,
      codRevenue,
      pendingCodRevenue,
      upiOrdersCount,
      codOrdersCount,
      activeProducts,
      lowStockVariants: lowStockList.length,
      recentOrders: orders.slice(0, 5),
      lowStockItems: lowStockList.slice(0, 6),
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

  async deleteCategory(categoryId) {
    if (!supabase) throw new Error('Supabase not configured')
    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', categoryId)
    if (error) throw error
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
   * Order status updates, COD collection recording & stock adjustments must go through
   * protected backend Edge Functions (`admin-update-order` / `admin-record-cod` / `admin-adjust-stock`).
   */
  async updateOrderStatus(orderId, orderStatus) {
    return invokeAdminFunction(
      'admin-update-order',
      { orderId, orderStatus },
      'Protected backend function (admin-update-order) is not deployed.'
    )
  },

  async recordCodCollection(orderId) {
    return invokeAdminFunction(
      'admin-record-cod',
      { orderId },
      'Protected backend function (admin-record-cod) is not deployed.'
    )
  },

  async adjustInventory(variantId, newStock, reason = '') {
    return invokeAdminFunction(
      'admin-adjust-stock',
      { variantId, newStock, reason },
      'Protected backend function (admin-adjust-stock) is not deployed.'
    )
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
