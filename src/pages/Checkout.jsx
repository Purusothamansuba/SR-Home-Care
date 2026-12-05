import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, CheckCircle2, Lock, ShoppingBag } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useCartStore } from '../store/cartStore'
import { useTranslation } from '../hooks/useTranslation'
import { authService } from '../services/authService'
import { deliveryService } from '../services/deliveryService'
import { orderService } from '../services/orderService'
import { EmptyState } from '../components/common/EmptyState'
import { formatCurrency } from '../utils/format'

export default function Checkout() {
  const { user, profile, isAuthenticated } = useAuth()
  const { t, localize } = useTranslation()
  const items = useCartStore((state) => state.items)

  const subtotal = items.reduce(
    (sum, i) => sum + (Number(i.price) || 0) * (i.quantity || 0),
    0
  )

  const [savedAddresses, setSavedAddresses] = useState([])
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    address_line_1: '',
    address_line_2: '',
    area: '',
    city: '',
    district: '',
    pincode: '',
    state: 'Tamil Nadu',
  })

  const [deliveryResult, setDeliveryResult] = useState(null)
  const [checkingDelivery, setCheckingDelivery] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('upi')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [backendNotice, setBackendNotice] = useState(false)

  useEffect(() => {
    if (!user) return
    setForm((prev) => ({
      ...prev,
      full_name: prev.full_name || profile?.full_name || user.user_metadata?.full_name || '',
      phone: prev.phone || profile?.phone || profile?.mobile || '',
    }))
    authService
      .getAddresses(user.id)
      .then((list) => {
        setSavedAddresses(list)
        const def = list.find((a) => a.is_default) || list[0]
        if (def) {
          setForm({
            full_name: def.full_name || '',
            phone: def.phone || def.mobile || '',
            address_line_1: def.address_line_1 || def.address_line1 || '',
            address_line_2: def.address_line_2 || def.address_line2 || '',
            area: def.area || '',
            city: def.city || '',
            district: def.district || '',
            pincode: def.pincode || '',
            state: 'Tamil Nadu',
          })
        }
      })
      .catch(() => {})
  }, [user, profile])

  if (items.length === 0) {
    return (
      <div className="container-app py-12">
        <EmptyState
          icon={ShoppingBag}
          title={t.cart.emptyTitle}
          description={t.cart.emptyDesc}
          action={
            <Link to="/shop" className="btn-primary">
              {t.cart.continueShopping}
            </Link>
          }
        />
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="container-app py-12">
        <EmptyState
          icon={Lock}
          title={t.checkout.loginRequiredTitle}
          description={t.checkout.loginRequiredDesc}
          action={
            <Link to="/login" state={{ from: '/checkout' }} className="btn-primary">
              {t.nav.login}
            </Link>
          }
        />
      </div>
    )
  }

  const handleSelectSavedAddress = (addr) => {
    setForm({
      full_name: addr.full_name || '',
      phone: addr.phone || addr.mobile || '',
      address_line_1: addr.address_line_1 || addr.address_line1 || '',
      address_line_2: addr.address_line_2 || addr.address_line2 || '',
      area: addr.area || '',
      city: addr.city || '',
      district: addr.district || '',
      pincode: addr.pincode || '',
      state: 'Tamil Nadu',
    })
    setDeliveryResult(null)
  }

  const handleCheckDelivery = async (e) => {
    e.preventDefault()
    try {
      setCheckingDelivery(true)
      setSubmitError('')
      const res = await deliveryService.verifyDelivery({
        district: form.district,
        pincode: form.pincode,
        state: 'Tamil Nadu',
        subtotal,
      })
      setDeliveryResult(res)
      if (res.serviceable && !res.codAvailable) {
        setPaymentMethod('upi')
      }
    } catch (err) {
      setSubmitError(err.message || 'Unable to verify delivery zone.')
    } finally {
      setCheckingDelivery(false)
    }
  }

  const handlePlaceOrder = async () => {
    if (!deliveryResult?.serviceable) return
    try {
      setSubmitting(true)
      setSubmitError('')
      setBackendNotice(false)
      await orderService.createOrder({
        address: form,
        paymentMethod,
        items: items.map((i) => ({
          variantId: i.variantId,
          quantity: i.quantity,
        })),
      })
    } catch (err) {
      setBackendNotice(true)
      setSubmitError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const canPlaceOrder =
    deliveryResult?.serviceable &&
    deliveryResult?.meetsMinOrder !== false &&
    ((paymentMethod === 'upi' && deliveryResult.upiAvailable) ||
      (paymentMethod === 'cod' && deliveryResult.codAvailable))

  return (
    <div className="container-app py-8 sm:py-12">
      <h1 className="mb-6 text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
        {t.checkout.title}
      </h1>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Address & Delivery */}
        <div className="space-y-6 lg:col-span-7">
          {savedAddresses.length > 0 && (
            <div className="card-surface p-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal">
                {t.checkout.savedAddresses}
              </h2>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => handleSelectSavedAddress(addr)}
                    className="rounded-lg border border-sandal-dark bg-cream/60 p-3 text-left text-xs transition-colors hover:border-orange"
                  >
                    <p className="font-bold text-charcoal">{addr.full_name}</p>
                    <p className="text-muted-brown">
                      {addr.area}, {addr.district} - {addr.pincode}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleCheckDelivery} className="card-surface p-6">
            <h2 className="text-lg font-bold text-charcoal">
              {t.checkout.shippingAddress}
            </h2>
            <p className="mt-1 text-xs text-muted-brown">
              {t.checkout.tamilNaduOnly}
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-charcoal">
                  {t.checkout.fullName}
                </label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-charcoal">
                  {t.checkout.mobile}
                </label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="input-field"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-charcoal">
                  {t.checkout.addressLine1}
                </label>
                <input
                  type="text"
                  required
                  value={form.address_line_1}
                  onChange={(e) =>
                    setForm({ ...form, address_line_1: e.target.value })
                  }
                  className="input-field"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-charcoal">
                  {t.checkout.addressLine2}
                </label>
                <input
                  type="text"
                  value={form.address_line_2}
                  onChange={(e) =>
                    setForm({ ...form, address_line_2: e.target.value })
                  }
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-charcoal">
                  {t.checkout.area}
                </label>
                <input
                  type="text"
                  required
                  value={form.area}
                  onChange={(e) => setForm({ ...form, area: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-charcoal">
                  {t.checkout.city}
                </label>
                <input
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-charcoal">
                  {t.checkout.district}
                </label>
                <input
                  type="text"
                  required
                  value={form.district}
                  onChange={(e) => {
                    setForm({ ...form, district: e.target.value })
                    setDeliveryResult(null)
                  }}
                  placeholder="e.g. Kanchipuram"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-charcoal">
                  {t.checkout.pincode}
                </label>
                <input
                  type="text"
                  required
                  pattern="[0-9]{6}"
                  value={form.pincode}
                  onChange={(e) => {
                    setForm({ ...form, pincode: e.target.value })
                    setDeliveryResult(null)
                  }}
                  placeholder="6-digit PIN"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-charcoal">
                  {t.checkout.state}
                </label>
                <input
                  type="text"
                  value="Tamil Nadu"
                  disabled
                  className="input-field"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={checkingDelivery}
              className="btn-secondary mt-5 w-full sm:w-auto"
            >
              {checkingDelivery
                ? t.checkout.checkingDelivery
                : t.checkout.checkDelivery}
            </button>
          </form>

          {/* Delivery Verification Status & Payment Method */}
          {deliveryResult && (
            <div className="card-surface p-6">
              <h2 className="text-lg font-bold text-charcoal">
                {t.checkout.deliveryStatus}
              </h2>

              {deliveryResult.serviceable ? (
                <div className="mt-3 space-y-4">
                  <div className="flex items-start gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{t.checkout.serviceable}</span>
                  </div>

                  {deliveryResult.meetsMinOrder === false && (
                    <div className="flex items-start gap-2 rounded-lg bg-orange-light/60 p-3 text-sm text-charcoal">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-orange" />
                      <span>
                        {t.checkout.minOrderNotMet} (
                        {formatCurrency(deliveryResult.minOrderAmount)})
                      </span>
                    </div>
                  )}

                  <div>
                    <h3 className="mb-2 text-sm font-bold text-charcoal">
                      {t.checkout.paymentMethod}
                    </h3>
                    <div className="space-y-2">
                      {deliveryResult.upiAvailable && (
                        <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-sandal-dark p-3">
                          <input
                            type="radio"
                            name="payment_method"
                            checked={paymentMethod === 'upi'}
                            onChange={() => setPaymentMethod('upi')}
                            className="text-orange focus:ring-orange"
                          />
                          <span className="text-sm font-semibold text-charcoal">
                            {t.checkout.upi}
                          </span>
                        </label>
                      )}

                      {deliveryResult.codAvailable ? (
                        <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-sandal-dark p-3">
                          <input
                            type="radio"
                            name="payment_method"
                            checked={paymentMethod === 'cod'}
                            onChange={() => setPaymentMethod('cod')}
                            className="text-orange focus:ring-orange"
                          />
                          <span className="text-sm font-semibold text-charcoal">
                            {t.checkout.cod}
                          </span>
                        </label>
                      ) : (
                        <p className="text-xs text-muted-brown">
                          {t.checkout.codUnavailable}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{deliveryResult.reason || t.checkout.notServiceable}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5">
          <div className="card-surface sticky top-24 p-6">
            <h2 className="text-lg font-bold text-charcoal">
              {t.checkout.orderSummary}
            </h2>

            <div className="mt-4 divide-y divide-sandal">
              {items.map((item) => (
                <div
                  key={item.variantId}
                  className="flex items-center justify-between py-2.5 text-sm"
                >
                  <div>
                    <p className="font-semibold text-charcoal">
                      {localize(item.name_en, item.name_ta)}
                    </p>
                    <p className="text-xs text-muted-brown">
                      {localize(item.variantName, item.variantName_ta) || item.size} × {item.quantity}
                    </p>
                  </div>
                  <span className="font-semibold text-charcoal">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2 border-t border-sandal pt-4 text-sm">
              <div className="flex justify-between text-muted-brown">
                <span>{t.cart.subtotal}</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-muted-brown">
                <span>{t.checkout.deliveryCharge}</span>
                <span>
                  {deliveryResult?.serviceable
                    ? formatCurrency(deliveryResult.deliveryCharge)
                    : '—'}
                </span>
              </div>
              <div className="flex justify-between border-t border-sandal pt-2 text-base font-extrabold text-charcoal">
                <span>{t.checkout.totalPayable}</span>
                <span>
                  {deliveryResult?.serviceable
                    ? formatCurrency(deliveryResult.totalAmount)
                    : formatCurrency(subtotal)}
                </span>
              </div>
            </div>

            {backendNotice && (
              <div className="mt-4 rounded-lg border border-orange/40 bg-orange-light/50 p-3.5 text-xs text-charcoal">
                <p className="font-bold">{t.checkout.backendPendingTitle}</p>
                <p className="mt-1 leading-relaxed text-muted-brown">
                  {t.checkout.backendPendingDesc}
                </p>
                {submitError && (
                  <p className="mt-1 font-medium text-red-700">{submitError}</p>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handlePlaceOrder}
              disabled={!canPlaceOrder || submitting}
              className="btn-primary mt-5 w-full py-3 text-base"
            >
              {submitting ? t.checkout.placingOrder : t.checkout.placeOrder}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
