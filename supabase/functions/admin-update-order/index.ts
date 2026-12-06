import { corsHeaders, jsonResponse } from '../_shared/razorpay.ts'
import { requireAdmin } from '../_shared/admin.ts'

// CHECK: verify allowed values match the `orders.order_status` CHECK constraint in migrations
const ALLOWED_ORDER_STATUSES = new Set([
  'pending',
  'confirmed',
  'processing',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
])

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405)
  }

  try {
    const auth = await requireAdmin(req)
    if (!auth.ok) return auth.response
    const { adminClient } = auth.ctx

    const body = await req.json()
    const orderId = String(body?.orderId ?? '').trim()
    const orderStatus = String(body?.orderStatus ?? '').trim().toLowerCase()

    if (!orderId) {
      return jsonResponse({ error: 'orderId is required.' }, 400)
    }

    if (!ALLOWED_ORDER_STATUSES.has(orderStatus)) {
      return jsonResponse({ error: `Invalid orderStatus: ${orderStatus}` }, 400)
    }

    const { data: existingOrder, error: lookupErr } = await adminClient
      .from('orders')
      .select('id, order_number, order_status')
      .eq('id', orderId)
      .maybeSingle()

    if (lookupErr) {
      return jsonResponse({ error: lookupErr.message }, 500)
    }
    if (!existingOrder) {
      return jsonResponse({ error: 'Order not found.' }, 404)
    }

    const now = new Date().toISOString()

    // CHECK: confirm `orders` has `updated_at` column
    const { data: updatedOrder, error: updateErr } = await adminClient
      .from('orders')
      .update({
        order_status: orderStatus,
        updated_at: now,
      })
      .eq('id', orderId)
      .select('id, order_number, order_status, payment_status, updated_at')
      .single()

    if (updateErr) {
      return jsonResponse({ error: updateErr.message }, 500)
    }

    return jsonResponse({
      ok: true,
      order: updatedOrder,
    })
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Server error' }, 500)
  }
})
