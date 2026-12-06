import { corsHeaders, jsonResponse } from '../_shared/razorpay.ts'
import { requireAdmin } from '../_shared/admin.ts'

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

    if (!orderId) {
      return jsonResponse({ error: 'orderId is required.' }, 400)
    }

    const { data: order, error: orderErr } = await adminClient
      .from('orders')
      .select('id, order_number, payment_method, payment_status, order_status')
      .eq('id', orderId)
      .maybeSingle()

    if (orderErr) {
      return jsonResponse({ error: orderErr.message }, 500)
    }
    if (!order) {
      return jsonResponse({ error: 'Order not found.' }, 404)
    }

    if (String(order.payment_method ?? '').toLowerCase() !== 'cod') {
      return jsonResponse(
        { error: 'Only Cash on Delivery orders can be marked as COD collected.' },
        400
      )
    }

    const currentStatus = String(order.payment_status ?? '').toLowerCase()
    if (currentStatus === 'paid' || currentStatus === 'collected') {
      return jsonResponse({
        ok: true,
        alreadyRecorded: true,
        order,
      })
    }

    const now = new Date().toISOString()

    // CHECK: confirm `orders.payment_status` CHECK constraint allows 'paid' (or expects 'collected')
    const { data: updatedOrder, error: updateOrderErr } = await adminClient
      .from('orders')
      .update({
        payment_status: 'paid',
        updated_at: now,
      })
      .eq('id', order.id)
      .select('id, order_number, payment_method, payment_status, order_status, updated_at')
      .single()

    if (updateOrderErr) {
      return jsonResponse({ error: updateOrderErr.message }, 500)
    }

    const { data: existingPayment, error: payLookupErr } = await adminClient
      .from('payments')
      .select('id, status')
      .eq('order_id', order.id)
      .maybeSingle()

    if (payLookupErr) {
      return jsonResponse({ error: payLookupErr.message }, 500)
    }

    if (existingPayment) {
      // CHECK: confirm `payments.status` CHECK constraint allows 'collected' (or expects 'paid'/'captured')
      const { error: payUpdateErr } = await adminClient
        .from('payments')
        .update({
          status: 'collected',
          updated_at: now,
        })
        .eq('id', existingPayment.id)

      if (payUpdateErr) {
        return jsonResponse({ error: payUpdateErr.message }, 500)
      }
    }

    return jsonResponse({
      ok: true,
      order: updatedOrder,
    })
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Server error' }, 500)
  }
})
