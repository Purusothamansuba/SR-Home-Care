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

  async createRazorpayOrder(payload) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase is not configured.')
    }

    const { data, error } = await supabase.functions.invoke('create-razorpay-order', {
      body: payload,
    })

    if (error) {
      throw new Error(error.message || 'Unable to create order.')
    }
    if (data?.error) {
      throw new Error(data.error)
    }

    return data
  },

  async verifyRazorpayPayment(payload) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase is not configured.')
    }

    const { data, error } = await supabase.functions.invoke('verify-razorpay-payment', {
      body: payload,
    })

    if (error) {
      throw new Error(error.message || 'Payment signature verification failed.')
    }
    if (data?.error) {
      throw new Error(data.error)
    }

    return data
  },
}
