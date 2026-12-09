import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ShoppingCart,
  Clock,
  CheckCircle2,
  IndianRupee,
  Package,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react'
import { adminService } from '../services/adminService'
import { useTranslation } from '../hooks/useTranslation'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import { formatCurrency, formatDateTime } from '../utils/format'

export default function AdminDashboard() {
  const { t } = useTranslation()
  const [dateRange, setDateRange] = useState('all') // 'all' | 'today' | '7d' | '30d'
  const [metrics, setMetrics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      try {
        setLoading(true)
        const data = await adminService.getDashboardMetrics(dateRange)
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
  }, [dateRange])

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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-charcoal">
            {t.admin.nav.dashboard}
          </h1>
          <p className="mt-1 text-sm text-muted-brown">
            Live store metrics and payment-method analytics from Supabase
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'all', label: 'All Time' },
            { key: 'today', label: 'Today' },
            { key: '7d', label: 'Last 7 Days' },
            { key: '30d', label: 'Last 30 Days' },
          ].map((range) => (
            <button
              key={range.key}
              type="button"
              onClick={() => setDateRange(range.key)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                dateRange === range.key
                  ? 'border-orange bg-orange text-white'
                  : 'border-sandal-dark bg-white text-charcoal hover:border-orange'
              }`}
            >
              {range.label}
            </button>
          ))}
        </div>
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

      {/* Payment-Method Analytics */}
      <div className="card-surface p-5">
        <h2 className="font-bold text-charcoal">Payment-Method Analytics</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-sandal bg-cream/50 p-4">
            <p className="text-xs font-medium text-muted-brown">
              UPI Collected (Razorpay)
            </p>
            <p className="mt-1 text-xl font-extrabold text-charcoal">
              {formatCurrency(metrics?.upiRevenue ?? 0)}
            </p>
            <p className="mt-1 text-xs text-muted-brown">
              {metrics?.upiOrdersCount ?? 0} UPI orders in range
            </p>
          </div>
          <div className="rounded-lg border border-sandal bg-cream/50 p-4">
            <p className="text-xs font-medium text-muted-brown">
              COD Collected
            </p>
            <p className="mt-1 text-xl font-extrabold text-emerald-700">
              {formatCurrency(metrics?.codRevenue ?? 0)}
            </p>
            <p className="mt-1 text-xs text-muted-brown">
              {metrics?.codOrdersCount ?? 0} COD orders in range
            </p>
          </div>
          <div className="rounded-lg border border-sandal bg-cream/50 p-4">
            <p className="text-xs font-medium text-muted-brown">
              Pending COD Collection
            </p>
            <p className="mt-1 text-xl font-extrabold text-orange">
              {formatCurrency(metrics?.pendingCodRevenue ?? 0)}
            </p>
            <p className="mt-1 text-xs text-muted-brown">
              Cancelled orders: {metrics?.cancelledOrders ?? 0}
            </p>
          </div>
        </div>
      </div>

      {/* Recent Orders & Low Stock Alerts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="card-surface p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-charcoal">Recent Orders</h2>
            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-orange hover:underline"
            >
              <span>Manage All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {(metrics?.recentOrders || []).length === 0 ? (
            <p className="mt-4 text-xs text-muted-brown">No orders yet.</p>
          ) : (
            <div className="mt-3 divide-y divide-sandal text-xs">
              {metrics.recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <div>
                    <p className="font-bold text-charcoal">
                      {order.order_number} · {order.customer_name}
                    </p>
                    <p className="text-muted-brown">
                      {order.customer_phone || '—'} · {order.delivery_district}{' '}
                      {order.delivery_pincode ? `- ${order.delivery_pincode}` : ''} ·{' '}
                      {formatDateTime(order.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-cream px-2 py-0.5 font-semibold uppercase text-charcoal">
                      {order.payment_method} · {order.payment_status}
                    </span>
                    <span className="rounded bg-sandal-light px-2 py-0.5 font-semibold capitalize text-charcoal">
                      {order.order_status}
                    </span>
                    <span className="font-bold text-charcoal">
                      {formatCurrency(order.total)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card-surface p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-charcoal">Low Stock Alerts (≤ 5)</h2>
            <Link
              to="/admin/inventory"
              className="inline-flex items-center gap-1 text-xs font-semibold text-orange hover:underline"
            >
              <span>Adjust Stock</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {(metrics?.lowStockItems || []).length === 0 ? (
            <p className="mt-4 text-xs text-emerald-700">
              All active variants have healthy stock.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-sandal text-xs">
              {metrics.lowStockItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 py-2.5"
                >
                  <div>
                    <p className="font-semibold text-charcoal">{item.productName}</p>
                    <p className="text-muted-brown">
                      {item.variant_name_en} {item.sku ? `(${item.sku})` : ''}
                    </p>
                  </div>
                  <span className="rounded bg-orange-light px-2 py-0.5 font-bold text-orange">
                    {item.stock ?? 0} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Navigation */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
            Filter paid/unpaid orders, view delivery addresses, and record COD.
          </p>
        </Link>
        <Link
          to="/admin/delivery"
          className="card-surface p-5 transition-shadow hover:shadow-card"
        >
          <h2 className="font-bold text-charcoal">{t.admin.nav.delivery}</h2>
          <p className="mt-1 text-xs text-muted-brown">
            Configure Tamil Nadu districts, PIN codes, and test delivery rules.
          </p>
        </Link>
        <Link
          to="/admin/customers"
          className="card-surface p-5 transition-shadow hover:shadow-card"
        >
          <h2 className="font-bold text-charcoal">{t.admin.nav.customers}</h2>
          <p className="mt-1 text-xs text-muted-brown">
            View registered customer profiles and contact details.
          </p>
        </Link>
      </div>
    </div>
  )
}
