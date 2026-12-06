import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Package } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useTranslation } from '../hooks/useTranslation'
import { orderService } from '../services/orderService'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import { EmptyState } from '../components/common/EmptyState'
import { formatCurrency, formatDateTime } from '../utils/format'

export default function OrderDetails() {
  const { orderNumber } = useParams()
  const { user } = useAuth()
  const { t, localize } = useTranslation()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      if (!user) return
      try {
        setLoading(true)
        const data = await orderService.getOrderByNumber(user.id, orderNumber)
        if (active) setOrder(data)
      } catch (err) {
        if (active) setError(err.message || t.account.orderNotFound)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [user, orderNumber, t.account.orderNotFound])

  if (loading) return <LoadingSpinner fullPage />

  if (error || !order) {
    return (
      <div className="container-app py-12">
        <EmptyState
          icon={Package}
          title={t.account.orderNotFound}
          description={error}
          action={
            <Link to="/orders" className="btn-primary">
              {t.account.orders}
            </Link>
          }
        />
      </div>
    )
  }

  const addr = order.delivery_address || order.address_snapshot || {}

  return (
    <div className="container-app py-8 sm:py-12">
      <Link
        to="/orders"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-brown hover:text-charcoal"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{t.account.orders}</span>
      </Link>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-charcoal">
            {t.account.orderNumber} {order.order_number}
          </h1>
          <p className="mt-1 text-sm text-muted-brown">
            {formatDateTime(order.created_at)}
          </p>
        </div>
        <div className="flex gap-2 text-xs font-semibold">
          <span className="rounded-md bg-sandal-light px-3 py-1.5 text-charcoal">
            {t.account.orderStatus}: {order.order_status}
          </span>
          <span className="rounded-md bg-cream-dark px-3 py-1.5 text-charcoal">
            {t.account.paymentStatus}: {order.payment_status}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="card-surface p-6 lg:col-span-8">
          <h2 className="text-lg font-bold text-charcoal">
            {t.account.orderItems}
          </h2>
          <div className="mt-4 divide-y divide-sandal">
            {(order.order_items || []).map((item) => (
              <div key={item.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-semibold text-charcoal">
                    {localize(item.product_name_en, item.product_name_ta) || item.product_name}
                  </p>
                  <p className="text-xs text-muted-brown">
                    {item.variant_name_en || item.variant_name} × {item.quantity}
                  </p>
                </div>
                <span className="font-bold text-charcoal">
                  {formatCurrency(item.line_total)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-2 border-t border-sandal pt-4 text-sm">
            <div className="flex justify-between text-muted-brown">
              <span>{t.cart.subtotal}</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-muted-brown">
              <span>{t.checkout.deliveryCharge}</span>
              <span>{formatCurrency(order.delivery_charge)}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-charcoal">
              <span>{t.account.total}</span>
              <span>{formatCurrency(order.total ?? order.total_amount)}</span>
            </div>
          </div>
        </div>

        <div className="card-surface p-6 lg:col-span-4">
          <h2 className="text-lg font-bold text-charcoal">
            {t.account.deliverySummary}
          </h2>
          <div className="mt-3 space-y-1 text-sm text-muted-brown">
            <p className="font-semibold text-charcoal">
              {order.customer_name || addr.full_name}
            </p>
            <p>{order.customer_phone || addr.phone}</p>
            <p>{addr.address_line_1 || addr.address_line1}</p>
            {(addr.address_line_2 || addr.address_line2) && (
              <p>{addr.address_line_2 || addr.address_line2}</p>
            )}
            <p>
              {addr.area}, {addr.city}
            </p>
            <p>
              {addr.district}, {addr.state || 'Tamil Nadu'} - {addr.pincode}
            </p>
          </div>
          <div className="mt-4 border-t border-sandal pt-4 text-sm">
            <p className="font-medium text-charcoal">
              {t.account.paymentMethod}: {order.payment_method?.toUpperCase()}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
