import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, CheckCircle2, AlertCircle } from 'lucide-react'
import { adminService } from '../services/adminService'
import { deliveryService } from '../services/deliveryService'
import { useTranslation } from '../hooks/useTranslation'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import { formatCurrency } from '../utils/format'

const EMPTY_ZONE = {
  id: null,
  district: '',
  pincode: '',
  delivery_charge: 0,
  min_order_amount: 0,
  upi_allowed: true,
  cod_allowed: false,
  is_active: true,
}

export default function AdminDelivery() {
  const { t } = useTranslation()
  const [zones, setZones] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState(EMPTY_ZONE)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [testForm, setTestForm] = useState({
    district: 'Kanchipuram',
    pincode: '631501',
    subtotal: '500',
  })
  const [testingDelivery, setTestingDelivery] = useState(false)
  const [testResult, setTestResult] = useState(null)

  const load = async () => {
    try {
      setLoading(true)
      const data = await adminService.getAllDeliveryZones()
      setZones(data)
    } catch (err) {
      setError(err.message || 'Failed to load delivery zones.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    try {
      setSaving(true)
      setError('')
      await adminService.saveDeliveryZone({
        ...form,
        pincode: form.pincode.trim() || null,
        delivery_charge: Number(form.delivery_charge) || 0,
        min_order_amount: Number(form.min_order_amount) || 0,
      })
      setForm(EMPTY_ZONE)
      setShowForm(false)
      await load()
    } catch (err) {
      setError(err.message || 'Failed to save delivery zone.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    try {
      await adminService.deleteDeliveryZone(id)
      await load()
    } catch (err) {
      setError(err.message || 'Failed to delete zone.')
    }
  }

  const handleTestDelivery = async (e) => {
    e.preventDefault()
    try {
      setTestingDelivery(true)
      setError('')
      const result = await deliveryService.verifyDelivery({
        district: testForm.district,
        pincode: testForm.pincode,
        state: 'Tamil Nadu',
        subtotal: Number(testForm.subtotal) || 0,
      })
      setTestResult(result)
    } catch (err) {
      setError(err.message || 'Delivery check failed.')
    } finally {
      setTestingDelivery(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-charcoal">
            {t.admin.nav.delivery}
          </h1>
          <p className="mt-1 text-sm text-muted-brown">
            Configure Tamil Nadu delivery zones, charges, and payment rules.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm(EMPTY_ZONE)
            setShowForm((p) => !p)
          }}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" />
          <span>Add Delivery Zone</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSave} className="card-surface p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium">District</label>
              <input
                type="text"
                required
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                placeholder="e.g. Kanchipuram"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">
                PIN Code (Optional)
              </label>
              <input
                type="text"
                value={form.pincode || ''}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                placeholder="Leave blank for whole district"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">
                Delivery Charge (₹)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={form.delivery_charge}
                onChange={(e) =>
                  setForm({ ...form, delivery_charge: e.target.value })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">
                Minimum Order Amount (₹)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={form.min_order_amount}
                onChange={(e) =>
                  setForm({ ...form, min_order_amount: e.target.value })
                }
                className="input-field"
              />
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-6 sm:col-span-2">
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={form.upi_allowed}
                  onChange={(e) =>
                    setForm({ ...form, upi_allowed: e.target.checked })
                  }
                />
                UPI Available
              </label>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={form.cod_allowed}
                  onChange={(e) =>
                    setForm({ ...form, cod_allowed: e.target.checked })
                  }
                />
                COD Available
              </label>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) =>
                    setForm({ ...form, is_active: e.target.checked })
                  }
                />
                Active
              </label>
            </div>
          </div>

          <div className="mt-5 flex gap-3">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save Zone'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : zones.length === 0 ? (
        <div className="card-surface p-8 text-center text-sm text-muted-brown">
          No delivery zones configured yet.
        </div>
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sandal bg-cream/60 text-xs uppercase text-muted-brown">
              <tr>
                <th className="px-4 py-3">District</th>
                <th className="px-4 py-3">PIN Code</th>
                <th className="px-4 py-3">Charge</th>
                <th className="px-4 py-3">Min Order</th>
                <th className="px-4 py-3">Payments</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sandal">
              {zones.map((zone) => (
                <tr key={zone.id}>
                  <td className="px-4 py-3 font-semibold text-charcoal">
                    {zone.district}
                  </td>
                  <td className="px-4 py-3 text-muted-brown">
                    {zone.pincode || 'All'}
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {formatCurrency(zone.delivery_charge)}
                  </td>
                  <td className="px-4 py-3">
                    {formatCurrency(zone.min_order_amount)}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {zone.upi_allowed ? 'UPI ' : ''}
                    {zone.cod_allowed ? '· COD' : ''}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-semibold ${
                        zone.is_active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {zone.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setForm({ ...zone, pincode: zone.pincode || '' })
                          setShowForm(true)
                        }}
                        className="rounded p-1.5 text-charcoal hover:bg-cream"
                        aria-label="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(zone.id)}
                        className="rounded p-1.5 text-red-600 hover:bg-red-50"
                        aria-label="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Live Delivery Calculator Test (uses calculate-delivery Edge Function) */}
      <div className="card-surface p-6 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-charcoal">
            Test Delivery Zone Calculator
          </h2>
          <p className="mt-1 text-xs text-muted-brown">
            Calls the <code>calculate-delivery</code> Edge Function to verify delivery charge,
            minimum order, and UPI/COD eligibility for any Tamil Nadu address.
          </p>
        </div>

        <form
          onSubmit={handleTestDelivery}
          className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end"
        >
          <div>
            <label className="mb-1 block text-xs font-medium">District</label>
            <input
              type="text"
              required
              value={testForm.district}
              onChange={(e) => setTestForm({ ...testForm, district: e.target.value })}
              className="input-field text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">PIN Code</label>
            <input
              type="text"
              required
              value={testForm.pincode}
              onChange={(e) => setTestForm({ ...testForm, pincode: e.target.value })}
              className="input-field text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Subtotal (₹)</label>
            <input
              type="number"
              min="0"
              value={testForm.subtotal}
              onChange={(e) => setTestForm({ ...testForm, subtotal: e.target.value })}
              className="input-field text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={testingDelivery}
            className="btn-secondary text-xs"
          >
            {testingDelivery ? 'Testing...' : 'Run Check'}
          </button>
        </form>

        {testResult && (
          <div
            className={`rounded-lg border p-3 text-xs ${
              testResult.serviceable
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            <div className="flex items-center gap-2 font-bold">
              {testResult.serviceable ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <AlertCircle className="h-4 w-4" />
              )}
              <span>
                {testResult.serviceable ? 'Serviceable' : testResult.reason || 'Not serviceable'}
              </span>
              <span className="ml-auto rounded bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-charcoal">
                {testResult.serverVerified ? 'Edge Function Verified' : 'Client Fallback'}
              </span>
            </div>
            {testResult.serviceable && (
              <p className="mt-1.5">
                Charge: <strong>{formatCurrency(testResult.deliveryCharge)}</strong> · Min Order:{' '}
                <strong>{formatCurrency(testResult.minOrderAmount)}</strong> · UPI:{' '}
                <strong>{testResult.upiAvailable ? 'Yes' : 'No'}</strong> · COD:{' '}
                <strong>{testResult.codAvailable ? 'Yes' : 'No'}</strong> · Total:{' '}
                <strong>{formatCurrency(testResult.totalAmount)}</strong>
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
