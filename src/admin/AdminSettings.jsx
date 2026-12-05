import { CheckCircle2, AlertCircle } from 'lucide-react'
import { isSupabaseConfigured, PRODUCT_IMAGES_BUCKET } from '../lib/supabase'
import { useTranslation } from '../hooks/useTranslation'

export default function AdminSettings() {
  const { t } = useTranslation()

  const requiredEdgeFunctions = [
    {
      name: 'calculate-delivery',
      purpose: 'Authoritative server-side delivery zone check, minimum order check, and delivery fee calculation.',
    },
    {
      name: 'create-order',
      purpose: 'Validates stock, computes authoritative totals, creates order & order_items, and initiates Razorpay / COD.',
    },
    {
      name: 'verify-razorpay-webhook',
      purpose: 'Verifies Razorpay webhook signature and marks UPI payment as captured.',
    },
    {
      name: 'admin-update-order',
      purpose: 'Protected fulfilment status update for authorized admin_users.',
    },
    {
      name: 'admin-record-cod',
      purpose: 'Protected COD payment collection recording for authorized admin_users.',
    },
    {
      name: 'admin-adjust-stock',
      purpose: 'Protected variant stock adjustment with auditability.',
    },
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-charcoal">
        {t.admin.nav.settings}
      </h1>

      <div className="card-surface p-6 space-y-4">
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
      </div>

      <div className="card-surface p-6 space-y-4">
        <h2 className="text-lg font-bold text-charcoal">
          Required Backend Edge Functions
        </h2>
        <p className="text-sm text-muted-brown">
          To keep pricing, inventory, and payments secure under RLS, these Supabase Edge Functions must be deployed:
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
