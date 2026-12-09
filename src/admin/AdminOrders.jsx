import { Fragment, useEffect, useMemo, useState } from 'react'
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'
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

function isOrderPaid(order) {
  const status = (order.payment_status || '').toLowerCase()
  return status === 'paid' || status === 'collected'
}

function isOrderUnpaid(order) {
  const status = (order.payment_status || '').toLowerCase()
  return status === 'pending' || status === 'unpaid' || status === 'failed' || !status
}

function getOrderAddressInfo(order) {
  const addr = order.delivery_address || order.address_snapshot || {}
  const name = order.customer_name || addr.full_name || '—'
  const phone = order.customer_phone || addr.phone || addr.mobile || ''
  const line1 = addr.address_line_1 || addr.address_line1 || ''
  const line2 = addr.address_line_2 || addr.address_line2 || ''
  const area = addr.area || ''
  const city = addr.city || ''
  const district = addr.district || order.delivery_district || ''
  const state = addr.state || 'Tamil Nadu'
  const pincode = addr.pincode || order.delivery_pincode || ''

  const streetPart = [line1, line2].filter(Boolean).join(', ')
  const localityPart = [area, city].filter(Boolean).join(', ')
  const regionPart = [district, state].filter(Boolean).join(', ')
  const regionWithPin = pincode
    ? `${regionPart}${regionPart ? ' - ' : ''}${pincode}`
    : regionPart

  const lines = [streetPart, localityPart, regionWithPin].filter(Boolean)
  const fullText = [name !== '—' ? name : '', phone, ...lines]
    .filter(Boolean)
    .join('\n')

  return {
    name,
    phone,
    streetPart,
    localityPart,
    regionWithPin,
    district,
    pincode,
    lines,
    fullText,
  }
}

function getPaymentBadgeClass(status) {
  switch ((status || '').toLowerCase()) {
    case 'paid':
    case 'collected':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200'
    case 'failed':
      return 'bg-red-50 text-red-700 border-red-200'
    case 'refunded':
      return 'bg-gray-100 text-gray-700 border-gray-200'
    default:
      return 'bg-amber-50 text-amber-800 border-amber-200'
  }
}

function getFulfilmentBadgeClass(status) {
  switch ((status || '').toLowerCase()) {
    case 'delivered':
      return 'bg-emerald-50 text-emerald-700'
    case 'shipped':
      return 'bg-sky-50 text-sky-700'
    case 'processing':
    case 'confirmed':
      return 'bg-orange-light/70 text-orange'
    case 'cancelled':
      return 'bg-red-50 text-red-700'
    default:
      return 'bg-sandal-light text-charcoal'
  }
}

export default function AdminOrders() {
  const { t } = useTranslation()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionMessage, setActionMessage] = useState('')

  const [paymentFilter, setPaymentFilter] = useState('all') // 'all' | 'paid' | 'unpaid'
  const [fulfilmentFilter, setFulfilmentFilter] = useState('all')
  const [methodFilter, setMethodFilter] = useState('all') // 'all' | 'upi' | 'cod'
  const [searchQuery, setSearchQuery] = useState('')

  const [expandedOrderId, setExpandedOrderId] = useState(null)
  const [updatingOrderId, setUpdatingOrderId] = useState(null)
  const [recordingCodId, setRecordingCodId] = useState(null)
  const [copiedOrderId, setCopiedOrderId] = useState(null)

  const load = async () => {
    try {
      setLoading(true)
      setError('')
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

  const counts = useMemo(() => {
    const paid = orders.filter(isOrderPaid).length
    const unpaid = orders.filter(isOrderUnpaid).length
    const byFulfilment = {}
    for (const st of ORDER_STATUSES) {
      byFulfilment[st] = orders.filter(
        (o) => (o.order_status || 'pending').toLowerCase() === st
      ).length
    }
    return {
      total: orders.length,
      paid,
      unpaid,
      byFulfilment,
    }
  }, [orders])

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return orders.filter((order) => {
      if (paymentFilter === 'paid' && !isOrderPaid(order)) return false
      if (paymentFilter === 'unpaid' && !isOrderUnpaid(order)) return false

      if (
        fulfilmentFilter !== 'all' &&
        (order.order_status || 'pending').toLowerCase() !== fulfilmentFilter
      ) {
        return false
      }

      if (
        methodFilter !== 'all' &&
        (order.payment_method || '').toLowerCase() !== methodFilter
      ) {
        return false
      }

      if (q) {
        const info = getOrderAddressInfo(order)
        const haystack = [
          order.order_number,
          info.name,
          info.phone,
          info.lines.join(' '),
          order.payment_method,
          order.order_status,
          order.payment_status,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }

      return true
    })
  }, [orders, paymentFilter, fulfilmentFilter, methodFilter, searchQuery])

  const filteredTotal = useMemo(
    () =>
      filteredOrders.reduce(
        (sum, o) => sum + (Number(o.total ?? o.total_amount) || 0),
        0
      ),
    [filteredOrders]
  )

  const hasActiveFilters =
    paymentFilter !== 'all' ||
    fulfilmentFilter !== 'all' ||
    methodFilter !== 'all' ||
    searchQuery.trim() !== ''

  const clearFilters = () => {
    setPaymentFilter('all')
    setFulfilmentFilter('all')
    setMethodFilter('all')
    setSearchQuery('')
  }

  const handleStatusChange = async (orderId, nextStatus) => {
    try {
      setUpdatingOrderId(orderId)
      setError('')
      setActionMessage('')
      await adminService.updateOrderStatus(orderId, nextStatus)
      setActionMessage(`Order status updated to "${nextStatus}".`)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setUpdatingOrderId(null)
    }
  }

  const handleRecordCod = async (orderId) => {
    try {
      setRecordingCodId(orderId)
      setError('')
      setActionMessage('')
      await adminService.recordCodCollection(orderId)
      setActionMessage('COD collection recorded.')
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setRecordingCodId(null)
    }
  }

  const handleCopyAddress = async (orderId, text) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedOrderId(orderId)
      setTimeout(() => {
        setCopiedOrderId((prev) => (prev === orderId ? null : prev))
      }, 2000)
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-charcoal">{t.admin.nav.orders}</h1>
          <p className="mt-1 text-sm text-muted-brown">
            View customer phone &amp; delivery address, filter by payment or fulfilment,
            and manage orders via protected Edge Functions.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="btn-secondary px-3 py-2 text-xs"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="card-surface space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Payment Paid / Unpaid Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-brown">
              Payment:
            </span>
            {[
              { key: 'all', label: 'All', count: counts.total },
              { key: 'paid', label: 'Paid', count: counts.paid },
              { key: 'unpaid', label: 'Unpaid', count: counts.unpaid },
            ].map((pill) => {
              const active = paymentFilter === pill.key
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setPaymentFilter(pill.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-orange bg-orange text-white'
                      : 'border-sandal-dark bg-cream/60 text-charcoal hover:border-orange'
                  }`}
                >
                  <span>{pill.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                      active ? 'bg-white/20 text-white' : 'bg-white text-muted-brown'
                    }`}
                  >
                    {pill.count}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Search + Method + Fulfilment Dropdowns */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-brown" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Order #, name, phone, PIN..."
                className="input-field w-52 py-1.5 pl-8 pr-3 text-xs sm:w-60"
              />
            </div>

            <select
              aria-label="Filter by fulfilment status"
              value={fulfilmentFilter}
              onChange={(e) => setFulfilmentFilter(e.target.value)}
              className="input-field w-auto py-1.5 text-xs"
            >
              <option value="all">Fulfilment: All ({counts.total})</option>
              {ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st.charAt(0).toUpperCase() + st.slice(1)} ({counts.byFulfilment[st] ?? 0})
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by payment method"
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="input-field w-auto py-1.5 text-xs"
            >
              <option value="all">Method: All</option>
              <option value="upi">UPI (Razorpay)</option>
              <option value="cod">COD</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-orange hover:bg-orange-light/50"
              >
                <X className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Fulfilment Quick Pills */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-sandal pt-3">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-muted-brown">
            Fulfilment:
          </span>
          <button
            type="button"
            onClick={() => setFulfilmentFilter('all')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              fulfilmentFilter === 'all'
                ? 'bg-charcoal text-white'
                : 'bg-cream text-charcoal hover:bg-sandal-light'
            }`}
          >
            All
          </button>
          {ORDER_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFulfilmentFilter(st)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                fulfilmentFilter === st
                  ? 'bg-charcoal text-white'
                  : 'bg-cream text-charcoal hover:bg-sandal-light'
              }`}
            >
              {st} ({counts.byFulfilment[st] ?? 0})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sandal pt-2.5 text-xs text-muted-brown">
          <span>
            Showing <strong className="text-charcoal">{filteredOrders.length}</strong> of{' '}
            <strong className="text-charcoal">{orders.length}</strong> orders
          </span>
          <span>
            Filtered total:{' '}
            <strong className="text-charcoal">{formatCurrency(filteredTotal)}</strong>
          </span>
        </div>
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
      ) : filteredOrders.length === 0 ? (
        <div className="card-surface p-8 text-center text-sm text-muted-brown">
          <p>No orders match the selected filters.</p>
          <button
            type="button"
            onClick={clearFilters}
            className="btn-secondary mt-3 px-3 py-1.5 text-xs"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sandal bg-cream/60 text-xs uppercase text-muted-brown">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Customer &amp; Delivery Address</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Fulfilment</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sandal">
              {filteredOrders.map((order) => {
                const info = getOrderAddressInfo(order)
                const isExpanded = expandedOrderId === order.id
                const isPaid = isOrderPaid(order)
                const itemCount = (order.order_items || []).reduce(
                  (sum, item) => sum + (Number(item.quantity) || 0),
                  0
                )

                return (
                  <Fragment key={order.id}>
                    <tr className="align-top hover:bg-cream/30">
                      <td className="px-4 py-3">
                        <p className="font-bold text-charcoal">{order.order_number}</p>
                        <p className="mt-0.5 text-xs text-muted-brown">
                          {itemCount} {itemCount === 1 ? 'item' : 'items'}
                        </p>
                      </td>

                      <td className="min-w-[240px] max-w-xs px-4 py-3">
                        <p className="font-semibold text-charcoal">{info.name}</p>
                        {info.phone ? (
                          <a
                            href={`tel:${info.phone}`}
                            className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-orange hover:underline"
                          >
                            <Phone className="h-3 w-3 shrink-0" />
                            <span>{info.phone}</span>
                          </a>
                        ) : (
                          <p className="mt-0.5 text-xs text-muted-brown">No phone</p>
                        )}

                        {info.lines.length > 0 ? (
                          <div className="mt-1.5 flex items-start gap-1 text-xs text-muted-brown">
                            <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-charcoal/70" />
                            <div className="leading-relaxed">
                              {info.lines.map((line, idx) => (
                                <p key={idx}>{line}</p>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <p className="mt-1 text-xs text-muted-brown">
                            Address not available
                          </p>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-brown">
                        {formatDateTime(order.created_at)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 font-bold text-charcoal">
                        {formatCurrency(order.total ?? order.total_amount)}
                      </td>

                      <td className="px-4 py-3 text-xs">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold uppercase ${getPaymentBadgeClass(
                            order.payment_status
                          )}`}
                        >
                          {order.payment_method} · {order.payment_status || 'pending'}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <select
                            aria-label={`Fulfilment status for ${order.order_number}`}
                            value={order.order_status || 'pending'}
                            disabled={updatingOrderId === order.id}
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
                          <span
                            className={`inline-block w-fit rounded px-1.5 py-0.5 text-[10px] font-semibold capitalize ${getFulfilmentBadgeClass(
                              order.order_status
                            )}`}
                          >
                            {updatingOrderId === order.id
                              ? 'Updating...'
                              : order.order_status || 'pending'}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-col items-end gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedOrderId(isExpanded ? null : order.id)
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-sandal-dark px-2.5 py-1 text-xs font-semibold text-charcoal hover:bg-cream"
                          >
                            <span>{isExpanded ? 'Hide' : 'Details'}</span>
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>

                          {order.payment_method === 'cod' && !isPaid && (
                            <button
                              type="button"
                              disabled={recordingCodId === order.id}
                              onClick={() => handleRecordCod(order.id)}
                              className="btn-secondary px-2.5 py-1 text-xs"
                            >
                              {recordingCodId === order.id
                                ? 'Recording...'
                                : 'Record COD'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-cream/40">
                        <td colSpan={7} className="px-4 py-4">
                          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                            {/* Delivery & Contact Details */}
                            <div className="rounded-lg border border-sandal bg-white p-4 lg:col-span-5">
                              <div className="flex items-center justify-between gap-2">
                                <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal">
                                  Delivery &amp; Contact Details
                                </h3>
                                {info.fullText && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopyAddress(order.id, info.fullText)
                                    }
                                    className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-orange hover:bg-orange-light/50"
                                  >
                                    {copiedOrderId === order.id ? (
                                      <>
                                        <Check className="h-3.5 w-3.5" />
                                        <span>Copied</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-3.5 w-3.5" />
                                        <span>Copy</span>
                                      </>
                                    )}
                                  </button>
                                )}
                              </div>
                              <div className="mt-2.5 space-y-1 text-xs text-charcoal">
                                <p className="text-sm font-bold">{info.name}</p>
                                {info.phone && (
                                  <p>
                                    <span className="text-muted-brown">Phone: </span>
                                    <a
                                      href={`tel:${info.phone}`}
                                      className="font-semibold text-orange hover:underline"
                                    >
                                      {info.phone}
                                    </a>
                                  </p>
                                )}
                                {info.lines.map((line, idx) => (
                                  <p key={idx} className="text-muted-brown">
                                    {line}
                                  </p>
                                ))}
                                {order.notes && (
                                  <p className="mt-2 rounded bg-cream p-2 text-muted-brown">
                                    <strong className="text-charcoal">Notes:</strong>{' '}
                                    {order.notes}
                                  </p>
                                )}
                              </div>

                              {/* Payment Gateway Record */}
                              {(order.payments || []).length > 0 && (
                                <div className="mt-4 border-t border-sandal pt-3 text-xs">
                                  <p className="font-bold uppercase tracking-wider text-charcoal">
                                    Payment Records
                                  </p>
                                  <div className="mt-1.5 space-y-1 text-muted-brown">
                                    {order.payments.map((p) => (
                                      <div key={p.id}>
                                        <p>
                                          Gateway: <strong className="text-charcoal">{p.gateway || p.method}</strong> · Status:{' '}
                                          <strong className="text-charcoal">{p.status}</strong> · {formatCurrency(p.amount)}
                                        </p>
                                        {p.gateway_order_id && (
                                          <p className="font-mono text-[11px]">
                                            RZP Order: {p.gateway_order_id}
                                          </p>
                                        )}
                                        {p.gateway_payment_id && (
                                          <p className="font-mono text-[11px]">
                                            RZP Payment: {p.gateway_payment_id}
                                          </p>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Order Items & Totals */}
                            <div className="rounded-lg border border-sandal bg-white p-4 lg:col-span-7">
                              <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal">
                                Order Items
                              </h3>
                              <div className="mt-2.5 divide-y divide-sandal text-xs">
                                {(order.order_items || []).map((item) => (
                                  <div
                                    key={item.id}
                                    className="flex items-center justify-between gap-3 py-2"
                                  >
                                    <div>
                                      <p className="font-semibold text-charcoal">
                                        {item.product_name_en || item.product_name}
                                      </p>
                                      <p className="text-muted-brown">
                                        {item.variant_name_en || item.variant_name} ·{' '}
                                        {formatCurrency(item.unit_price)} × {item.quantity}
                                      </p>
                                    </div>
                                    <span className="font-bold text-charcoal">
                                      {formatCurrency(item.line_total)}
                                    </span>
                                  </div>
                                ))}
                              </div>

                              <div className="mt-3 space-y-1 border-t border-sandal pt-3 text-xs">
                                <div className="flex justify-between text-muted-brown">
                                  <span>Subtotal</span>
                                  <span>{formatCurrency(order.subtotal)}</span>
                                </div>
                                <div className="flex justify-between text-muted-brown">
                                  <span>Delivery Charge</span>
                                  <span>{formatCurrency(order.delivery_charge)}</span>
                                </div>
                                <div className="flex justify-between text-sm font-extrabold text-charcoal">
                                  <span>Total</span>
                                  <span>
                                    {formatCurrency(order.total ?? order.total_amount)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
