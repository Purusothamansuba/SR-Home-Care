import { useEffect, useMemo, useState } from 'react'
import { RefreshCw, Search } from 'lucide-react'
import { adminService } from '../services/adminService'
import { useTranslation } from '../hooks/useTranslation'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import { formatDate } from '../utils/format'

export default function AdminCustomers() {
  const { t } = useTranslation()
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

  const load = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await adminService.getCustomers()
      setCustomers(data)
    } catch (err) {
      setError(err.message || 'Failed to load customers.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return customers
    return customers.filter((c) => {
      const text = `${c.full_name || ''} ${c.email || ''} ${c.phone || c.mobile || ''}`.toLowerCase()
      return text.includes(q)
    })
  }, [customers, searchQuery])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-charcoal">
            {t.admin.nav.customers}
          </h1>
          <p className="mt-1 text-xs text-muted-brown">
            {customers.length} registered customer profiles
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-brown" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, phone..."
              className="input-field w-56 py-1.5 pl-8 pr-3 text-xs sm:w-64"
            />
          </div>
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : filteredCustomers.length === 0 ? (
        <div className="card-surface p-8 text-center text-sm text-muted-brown">
          {customers.length === 0
            ? 'No customer profiles found yet.'
            : 'No customers match your search.'}
        </div>
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sandal bg-cream/60 text-xs uppercase text-muted-brown">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sandal">
              {filteredCustomers.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-semibold text-charcoal">
                    {c.full_name || '—'}
                  </td>
                  <td className="px-4 py-3 text-muted-brown">{c.email || '—'}</td>
                  <td className="px-4 py-3">
                    {c.phone || c.mobile ? (
                      <a
                        href={`tel:${c.phone || c.mobile}`}
                        className="font-medium text-orange hover:underline"
                      >
                        {c.phone || c.mobile}
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-brown">
                    {formatDate(c.created_at)}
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
