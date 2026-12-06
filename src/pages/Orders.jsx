import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Package, ArrowRight } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useTranslation } from '../hooks/useTranslation'
import { orderService } from '../services/orderService'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import { EmptyState } from '../components/common/EmptyState'
import { formatCurrency, formatDate } from '../utils/format'

export default function Orders() {
  const { user } = useAuth()
  const { t } = useTranslation()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      if (!user) return
      try {
        setLoading(true)
        const data = await orderService.getCustomerOrders(user.id)
        if (active) setOrders(data)
      } catch (err) {
        if (active) setError(err.message || 'Unable to load orders.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [user])

  return (
    <div className="container-app py-8 sm:py-12">
      <h1 className="mb-6 text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
        {t.account.orders}
      </h1>

      {loading ? (
        <LoadingSpinner />
      ) : error ? (
        <EmptyState icon={Package} title={error} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title={t.account.noOrders}
          action={
            <Link to="/shop" className="btn-primary">
              {t.cart.continueShopping}
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="card-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-charcoal">
                    {t.account.orderNumber} {order.order_number}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-brown">
                    {t.account.orderDate}: {formatDate(order.created_at)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span className="rounded-md bg-sandal-light px-2.5 py-1 text-charcoal">
                    {order.order_status || 'pending'}
                  </span>
                  <span className="rounded-md bg-cream-dark px-2.5 py-1 text-muted-brown">
                    {order.payment_method?.toUpperCase()} · {order.payment_status || 'pending'}
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  <span className="text-base font-extrabold text-charcoal">
                    {formatCurrency(order.total ?? order.total_amount)}
                  </span>
                  <Link
                    to={`/orders/${order.order_number}`}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <span>{t.account.viewDetails}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
