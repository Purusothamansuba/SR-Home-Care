import { useEffect, useState } from 'react'
import { adminService } from '../services/adminService'
import { useTranslation } from '../hooks/useTranslation'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import { formatDate } from '../utils/format'

export default function AdminCustomers() {
  const { t } = useTranslation()
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      try {
        setLoading(true)
        const data = await adminService.getCustomers()
        if (active) setCustomers(data)
      } catch (err) {
        if (active) setError(err.message || 'Failed to load customers.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-charcoal">
        {t.admin.nav.customers}
      </h1>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : customers.length === 0 ? (
        <div className="card-surface p-8 text-center text-sm text-muted-brown">
          No customer profiles found yet.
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
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-semibold text-charcoal">
                    {c.full_name || '—'}
                  </td>
                  <td className="px-4 py-3 text-muted-brown">{c.email || '—'}</td>
                  <td className="px-4 py-3">{c.phone || c.mobile || '—'}</td>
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
