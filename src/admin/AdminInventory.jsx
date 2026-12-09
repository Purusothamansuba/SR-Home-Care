import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, RefreshCw, Search } from 'lucide-react'
import { adminService } from '../services/adminService'
import { useTranslation } from '../hooks/useTranslation'
import { LoadingSpinner } from '../components/common/LoadingSpinner'

export default function AdminInventory() {
  const { t } = useTranslation()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [adjustments, setAdjustments] = useState({})
  const [reasons, setReasons] = useState({})
  const [savingId, setSavingId] = useState(null)
  const [filterMode, setFilterMode] = useState('all') // 'all' | 'low'
  const [searchQuery, setSearchQuery] = useState('')

  const load = async () => {
    try {
      setLoading(true)
      setError('')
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

  const rows = useMemo(
    () =>
      products.flatMap((p) =>
        (p.product_variants || []).map((v) => ({
          ...v,
          productName: p.name_en,
        }))
      ),
    [products]
  )

  const lowStockCount = useMemo(
    () => rows.filter((r) => (r.stock ?? 0) <= 5).length,
    [rows]
  )

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return rows.filter((row) => {
      if (filterMode === 'low' && (row.stock ?? 0) > 5) return false
      if (q) {
        const text = `${row.productName} ${row.variant_name_en} ${row.variant_name_ta || ''} ${row.sku || ''}`.toLowerCase()
        if (!text.includes(q)) return false
      }
      return true
    })
  }, [rows, filterMode, searchQuery])

  const handleAdjust = async (row) => {
    const nextStock = adjustments[row.id]
    if (nextStock === undefined || nextStock === '') return
    const reason = (reasons[row.id] || '').trim()
    try {
      setSavingId(row.id)
      setError('')
      setSuccessMsg('')
      await adminService.adjustInventory(row.id, Number(nextStock), reason)
      setSuccessMsg(
        `Updated stock for ${row.productName} (${row.variant_name_en}) to ${Number(nextStock)}.`
      )
      setAdjustments((prev) => ({ ...prev, [row.id]: '' }))
      setReasons((prev) => ({ ...prev, [row.id]: '' }))
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-charcoal">
            {t.admin.nav.inventory}
          </h1>
          <p className="mt-1 text-sm text-muted-brown">
            Stock by product variant. Adjustments run via the protected{' '}
            <code>admin-adjust-stock</code> Edge Function.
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

      {/* Filters */}
      <div className="card-surface flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
              filterMode === 'all'
                ? 'border-orange bg-orange text-white'
                : 'border-sandal-dark bg-cream/60 text-charcoal'
            }`}
          >
            All Variants ({rows.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('low')}
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
              filterMode === 'low'
                ? 'border-orange bg-orange text-white'
                : 'border-sandal-dark bg-cream/60 text-charcoal'
            }`}
          >
            Low Stock ≤ 5 ({lowStockCount})
          </button>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-brown" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search product, variant, SKU..."
            className="input-field w-56 py-1.5 pl-8 pr-3 text-xs sm:w-64"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {successMsg}
        </div>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : filteredRows.length === 0 ? (
        <div className="card-surface p-8 text-center text-sm text-muted-brown">
          No product variants match your filter.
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
              {filteredRows.map((row) => {
                const isLow = (row.stock ?? 0) <= 5
                return (
                  <tr key={row.id}>
                    <td className="px-4 py-3 font-semibold text-charcoal">
                      {row.productName}
                    </td>
                    <td className="px-4 py-3">
                      {row.variant_name_en}{' '}
                      {row.variant_name_ta ? `(${row.variant_name_ta})` : ''}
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
                      <div className="inline-flex flex-wrap items-center justify-end gap-2">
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
                          className="input-field w-20 py-1 text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Reason (optional)"
                          value={reasons[row.id] ?? ''}
                          onChange={(e) =>
                            setReasons({
                              ...reasons,
                              [row.id]: e.target.value,
                            })
                          }
                          className="input-field w-36 py-1 text-xs"
                        />
                        <button
                          type="button"
                          disabled={
                            savingId === row.id ||
                            adjustments[row.id] === undefined ||
                            adjustments[row.id] === ''
                          }
                          onClick={() => handleAdjust(row)}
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
