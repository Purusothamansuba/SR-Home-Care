import { supabase, isSupabaseConfigured } from '../lib/supabase'

export const orderService = {
  async getCustomerOrders(userId) {
    if (!isSupabaseConfigured || !supabase || !userId) return []
    const { data, error } = await supabase
      .from('orders')
      .select(`
        *,
        order_items (*)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data || []
  },

  async getOrderByNumber(userId, orderNumber) {
    if (!isSupabaseConfigured || !supabase || !userId || !orderNumber) return null
    const { data, error } = await supabase
      .from('orders')
      .select(`
        *,
        order_items (*),
        payments (*)
      `)
      .eq('user_id', userId)
      .eq('order_number', orderNumber)
      .maybeSingle()
    if (error) throw error
    return data
  },

  /**
   * Orders must only be created via a protected Supabase Edge Function
   * (`create-order`) which validates stock, recalculates totals, checks
   * delivery zones, and initiates Razorpay / COD records server-side.
   */
  async createOrder(payload) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase is not configured.')
    }

    const { data, error } = await supabase.functions.invoke('create-order', {
      body: payload,
    })

    if (error) {
      throw new Error(
        error.message ||
          'Protected backend function (create-order) is not available yet.'
      )
    }

    return data
  },
}
