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
    const variantId = String(body?.variantId ?? '').trim()
    const parsedStock = Number(body?.newStock)
    const reason = String(body?.reason ?? '').trim()

    if (!variantId) {
      return jsonResponse({ error: 'variantId is required.' }, 400)
    }

    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      return jsonResponse({ error: 'newStock must be a non-negative integer.' }, 400)
    }

    const { data: existingVariant, error: lookupErr } = await adminClient
      .from('product_variants')
      .select('id, stock')
      .eq('id', variantId)
      .maybeSingle()

    if (lookupErr) {
      return jsonResponse({ error: lookupErr.message }, 500)
    }
    if (!existingVariant) {
      return jsonResponse({ error: 'Product variant not found.' }, 404)
    }

    // CHECK: if `product_variants` has `updated_at`, or if an inventory audit table (e.g. `inventory_logs`) exists, update/insert `reason` and `user.id` here
    const { data: updatedVariant, error: updateErr } = await adminClient
      .from('product_variants')
      .update({ stock: parsedStock })
      .eq('id', variantId)
      .select('id, stock')
      .single()

    if (updateErr) {
      return jsonResponse({ error: updateErr.message }, 500)
    }

    return jsonResponse({
      ok: true,
      variant: updatedVariant,
      previousStock: existingVariant.stock ?? 0,
      newStock: parsedStock,
      reason: reason || null,
    })
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Server error' }, 500)
  }
})
