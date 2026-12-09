import { useState } from 'react'
import { CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react'
import {
  isSupabaseConfigured,
  PRODUCT_IMAGES_BUCKET,
  testSupabaseConnection,
} from '../lib/supabase'
import { deliveryService } from '../services/deliveryService'
import { useAuth } from '../hooks/useAuth'
import { useTranslation } from '../hooks/useTranslation'

export default function AdminSettings() {
  const { t } = useTranslation()
  const { user, isAdmin } = useAuth()
  const [runningChecks, setRunningChecks] = useState(false)
  const [diagResult, setDiagResult] = useState(null)

  const requiredEdgeFunctions = [
    {
      name: 'calculate-delivery',
      purpose:
        'Authoritative server-side delivery zone check, minimum order check, and delivery fee calculation.',
    },
    {
      name: 'create-razorpay-order',
      purpose:
        'Validates stock, computes authoritative totals, creates order & order_items, and initiates Razorpay UPI / COD.',
    },
    {
      name: 'verify-razorpay-payment',
      purpose:
        'Verifies Razorpay Checkout signature, marks order paid/confirmed idempotently, and decrements stock.',
    },
    {
      name: 'razorpay-webhook',
      purpose:
        'Verifies Razorpay x-razorpay-signature webhook events (payment.captured, order.paid, payment.failed).',
    },
    {
      name: 'admin-update-order',
      purpose: 'Protected fulfilment status update for authorized admin_users.',
    },
    {
      name: 'admin-record-cod',
      purpose:
        'Protected COD payment collection recording for authorized admin_users.',
    },
    {
      name: 'admin-adjust-stock',
      purpose: 'Protected variant stock adjustment for authorized admin_users.',
    },
  ]

  const runDiagnostics = async () => {
    setRunningChecks(true)
    try {
      const [dbStatus, deliveryProbe] = await Promise.all([
        testSupabaseConnection(),
        deliveryService
          .verifyDelivery({
            district: 'Kanchipuram',
            pincode: '631501',
            state: 'Tamil Nadu',
            subtotal: 500,
          })
          .catch((err) => ({ error: err.message })),
      ])

      setDiagResult({
        dbOk: dbStatus.ok,
        dbMessage: dbStatus.ok
          ? `Connected (${dbStatus.categories.length} categories loaded)`
          : dbStatus.error,
        deliveryFnOk: Boolean(deliveryProbe && deliveryProbe.serverVerified),
        deliveryMessage: deliveryProbe?.error
          ? deliveryProbe.error
          : deliveryProbe?.serverVerified
          ? 'calculate-delivery responded authoritatively'
          : 'Edge Function did not respond (using client fallback)',
      })
    } finally {
      setRunningChecks(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-charcoal">
          {t.admin.nav.settings}
        </h1>
        <button
          type="button"
          onClick={runDiagnostics}
          disabled={runningChecks}
          className="btn-secondary text-xs"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${runningChecks ? 'animate-spin' : ''}`} />
          <span>{runningChecks ? 'Checking...' : 'Run System Diagnostics'}</span>
        </button>
      </div>

      <div className="card-surface space-y-4 p-6">
        <h2 className="text-lg font-bold text-charcoal">
          Supabase Connection Status
        </h2>
        <div className="flex items-center gap-2 text-sm">
          {isSupabaseConfigured ? (
            <>
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              <span className="font-medium text-emerald-800">
                Supabase environment variables configured. Storage bucket:{' '}
                <code>{PRODUCT_IMAGES_BUCKET}</code>
              </span>
            </>
          ) : (
            <>
              <AlertCircle className="h-5 w-5 text-orange" />
              <span className="font-medium text-charcoal">
                Missing <code>VITE_SUPABASE_URL</code> or{' '}
                <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>.
              </span>
            </>
          )}
        </div>
        <p className="text-xs text-muted-brown">
          Signed in as <strong className="text-charcoal">{user?.email || '—'}</strong> ·
          Admin membership: <strong className="text-charcoal">{isAdmin ? 'Verified' : 'No'}</strong>
        </p>

        {diagResult && (
          <div className="grid grid-cols-1 gap-3 border-t border-sandal pt-4 text-xs sm:grid-cols-2">
            <div
              className={`rounded-lg border p-3 ${
                diagResult.dbOk
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}
            >
              <p className="font-bold">PostgreSQL Query Check</p>
              <p className="mt-1">{diagResult.dbMessage}</p>
            </div>
            <div
              className={`rounded-lg border p-3 ${
                diagResult.deliveryFnOk
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              <p className="font-bold">Edge Function Check (calculate-delivery)</p>
              <p className="mt-1">{diagResult.deliveryMessage}</p>
            </div>
          </div>
        )}
      </div>

      <div className="card-surface space-y-4 p-6">
        <h2 className="text-lg font-bold text-charcoal">
          Backend Edge Functions
        </h2>
        <p className="text-sm text-muted-brown">
          To keep pricing, inventory, and payments secure under RLS, these 7 Supabase
          Edge Functions power checkout, webhooks, and admin operations:
        </p>
        <ul className="divide-y divide-sandal text-sm">
          {requiredEdgeFunctions.map((fn) => (
            <li key={fn.name} className="py-3">
              <p className="font-mono font-semibold text-charcoal">{fn.name}</p>
              <p className="mt-0.5 text-xs text-muted-brown">{fn.purpose}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
