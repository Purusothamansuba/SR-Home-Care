import { supabase, isSupabaseConfigured } from '../lib/supabase'

async function invokeAuthenticatedFunction(fnName, payload, fallbackMessage) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.')
  }

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession()

  if (sessionError || !session?.access_token) {
    throw new Error('Your session has expired. Please sign in again to continue.')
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
    return invokeAuthenticatedFunction(
      'create-razorpay-order',
      payload,
      'Unable to create order.'
    )
  },

  async verifyRazorpayPayment(payload) {
    return invokeAuthenticatedFunction(
      'verify-razorpay-payment',
      payload,
      'Payment signature verification failed.'
    )
  },
}
