import { useEffect, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { adminService } from '../services/adminService'
import { useTranslation } from '../hooks/useTranslation'
import { LoadingSpinner } from '../components/common/LoadingSpinner'

export default function AdminInventory() {
  const { t } = useTranslation()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [adjustments, setAdjustments] = useState({})
  const [savingId, setSavingId] = useState(null)

  const load = async () => {
    try {
      setLoading(true)
      const data = await adminService.getAllProducts()
      setProducts(data)
    } catch (err) {
      setError(err.message || 'Failed to load inventory.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const rows = products.flatMap((p) =>
    (p.product_variants || []).map((v) => ({
      ...v,
      productName: p.name_en,
    }))
  )

  const handleAdjust = async (variantId) => {
    const nextStock = adjustments[variantId]
    if (nextStock === undefined || nextStock === '') return
    try {
      setSavingId(variantId)
      setError('')
      await adminService.adjustInventory(variantId, Number(nextStock))
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-charcoal">
          {t.admin.nav.inventory}
        </h1>
        <p className="mt-1 text-sm text-muted-brown">
          Stock by product variant. Adjustments use the protected backend Edge Function.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : rows.length === 0 ? (
        <div className="card-surface p-8 text-center text-sm text-muted-brown">
          No product variants found.
        </div>
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sandal bg-cream/60 text-xs uppercase text-muted-brown">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Variant / Size</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Current Stock</th>
                <th className="px-4 py-3 text-right">Adjust Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sandal">
              {rows.map((row) => {
                const isLow = (row.stock ?? 0) <= 5
                return (
                  <tr key={row.id}>
                    <td className="px-4 py-3 font-semibold text-charcoal">
                      {row.productName}
                    </td>
                    <td className="px-4 py-3">
                      {row.variant_name_en} {row.variant_name_ta ? `(${row.variant_name_ta})` : ''}
                    </td>
                    <td className="px-4 py-3 text-muted-brown">
                      {row.sku || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold ${
                          isLow
                            ? 'bg-orange-light text-orange'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {isLow && <AlertTriangle className="h-3 w-3" />}
                        {row.stock ?? 0}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          placeholder={String(row.stock ?? 0)}
                          value={adjustments[row.id] ?? ''}
                          onChange={(e) =>
                            setAdjustments({
                              ...adjustments,
                              [row.id]: e.target.value,
                            })
                          }
                          className="input-field w-24 py-1 text-xs"
                        />
                        <button
                          type="button"
                          disabled={savingId === row.id}
                          onClick={() => handleAdjust(row.id)}
                          className="btn-secondary px-2.5 py-1 text-xs"
                        >
                          {savingId === row.id ? 'Saving...' : 'Update'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
