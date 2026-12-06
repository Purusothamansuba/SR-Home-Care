import { useEffect, useState } from 'react'
import { adminService } from '../services/adminService'
import { useTranslation } from '../hooks/useTranslation'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import { formatCurrency, formatDateTime } from '../utils/format'

const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
]

export default function AdminOrders() {
  const { t } = useTranslation()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionMessage, setActionMessage] = useState('')

  const load = async () => {
    try {
      setLoading(true)
      const data = await adminService.getAllOrders()
      setOrders(data)
    } catch (err) {
      setError(err.message || 'Failed to load orders.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleStatusChange = async (orderId, nextStatus) => {
    try {
      setError('')
      setActionMessage('')
      await adminService.updateOrderStatus(orderId, nextStatus)
      setActionMessage('Order status updated.')
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleRecordCod = async (orderId) => {
    try {
      setError('')
      setActionMessage('')
      await adminService.recordCodCollection(orderId)
      setActionMessage('COD collection recorded.')
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-charcoal">{t.admin.nav.orders}</h1>
        <p className="mt-1 text-sm text-muted-brown">
          Fulfilment updates and COD collection run via protected backend Edge Functions.
          Razorpay UPI payments cannot be marked paid from the browser.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {actionMessage && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {actionMessage}
        </div>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : orders.length === 0 ? (
        <div className="card-surface p-8 text-center text-sm text-muted-brown">
          No orders recorded yet.
        </div>
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sandal bg-cream/60 text-xs uppercase text-muted-brown">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Fulfilment</th>
                <th className="px-4 py-3 text-right">COD Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sandal">
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="px-4 py-3 font-bold text-charcoal">
                    {order.order_number}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-charcoal">
                      {order.customer_name || '—'}
                    </p>
                    <p className="text-xs text-muted-brown">
                      {order.customer_phone || '—'}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-brown">
                    {formatDateTime(order.created_at)}
                  </td>
                  <td className="px-4 py-3 font-bold">
                    {formatCurrency(order.total ?? order.total_amount)}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className="font-semibold uppercase">
                      {order.payment_method}
                    </span>{' '}
                    · {order.payment_status}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={order.order_status || 'pending'}
                      onChange={(e) =>
                        handleStatusChange(order.id, e.target.value)
                      }
                      className="input-field py-1 text-xs"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {order.payment_method === 'cod' &&
                    order.payment_status !== 'paid' &&
                    order.payment_status !== 'collected' ? (
                      <button
                        type="button"
                        onClick={() => handleRecordCod(order.id)}
                        className="btn-secondary px-2.5 py-1 text-xs"
                      >
                        Record COD
                      </button>
                    ) : (
                      <span className="text-xs text-muted-brown">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
