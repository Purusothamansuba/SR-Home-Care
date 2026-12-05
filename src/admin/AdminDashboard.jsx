import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ShoppingCart,
  Clock,
  CheckCircle2,
  IndianRupee,
  Package,
  AlertTriangle,
} from 'lucide-react'
import { adminService } from '../services/adminService'
import { useTranslation } from '../hooks/useTranslation'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import { formatCurrency } from '../utils/format'

export default function AdminDashboard() {
  const { t } = useTranslation()
  const [metrics, setMetrics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      try {
        setLoading(true)
        const data = await adminService.getDashboardMetrics()
        if (active) setMetrics(data)
      } catch (err) {
        if (active) setError(err.message || 'Failed to load dashboard metrics.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  if (loading) return <LoadingSpinner />

  const cards = [
    {
      label: t.admin.metrics.totalOrders,
      value: metrics?.totalOrders ?? 0,
      icon: ShoppingCart,
    },
    {
      label: t.admin.metrics.pendingOrders,
      value: metrics?.pendingOrders ?? 0,
      icon: Clock,
    },
    {
      label: t.admin.metrics.deliveredOrders,
      value: metrics?.deliveredOrders ?? 0,
      icon: CheckCircle2,
    },
    {
      label: t.admin.metrics.collectedRevenue,
      value: formatCurrency(metrics?.collectedRevenue ?? 0),
      icon: IndianRupee,
    },
    {
      label: t.admin.metrics.activeProducts,
      value: metrics?.activeProducts ?? 0,
      icon: Package,
    },
    {
      label: t.admin.metrics.lowStockProducts,
      value: metrics?.lowStockVariants ?? 0,
      icon: AlertTriangle,
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-charcoal">
          {t.admin.nav.dashboard}
        </h1>
        <p className="mt-1 text-sm text-muted-brown">
          Live store metrics from Supabase
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <div key={card.label} className="card-surface p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-brown">
                  {card.label}
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sandal-light text-orange">
                  <Icon className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-extrabold text-charcoal">
                {card.value}
              </p>
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          to="/admin/products"
          className="card-surface p-5 transition-shadow hover:shadow-card"
        >
          <h2 className="font-bold text-charcoal">{t.admin.nav.products}</h2>
          <p className="mt-1 text-xs text-muted-brown">
            Add products, variants (500 ml, 1 L, 5 L), pricing, and images.
          </p>
        </Link>
        <Link
          to="/admin/orders"
          className="card-surface p-5 transition-shadow hover:shadow-card"
        >
          <h2 className="font-bold text-charcoal">{t.admin.nav.orders}</h2>
          <p className="mt-1 text-xs text-muted-brown">
            Review orders, update fulfilment status, and record COD collection.
          </p>
        </Link>
        <Link
          to="/admin/delivery"
          className="card-surface p-5 transition-shadow hover:shadow-card"
        >
          <h2 className="font-bold text-charcoal">{t.admin.nav.delivery}</h2>
          <p className="mt-1 text-xs text-muted-brown">
            Configure Tamil Nadu districts, PIN codes, charges, and minimum order rules.
          </p>
        </Link>
      </div>
    </div>
  )
}
