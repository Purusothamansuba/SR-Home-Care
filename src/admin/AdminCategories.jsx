import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { adminService } from '../services/adminService'
import { useTranslation } from '../hooks/useTranslation'
import { LoadingSpinner } from '../components/common/LoadingSpinner'

const EMPTY_CAT = {
  id: null,
  slug: '',
  name_en: '',
  name_ta: '',
  display_order: 0,
  is_active: true,
}

export default function AdminCategories() {
  const { t } = useTranslation()
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState(EMPTY_CAT)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    try {
      setLoading(true)
      const data = await adminService.getAllCategories()
      setCategories(data)
    } catch (err) {
      setError(err.message || 'Failed to load categories.')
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
      await adminService.saveCategory({
        ...form,
        display_order: Number(form.display_order) || 0,
      })
      setForm(EMPTY_CAT)
      setShowForm(false)
      await load()
    } catch (err) {
      setError(err.message || 'Failed to save category.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (categoryId) => {
    try {
      setError('')
      await adminService.deleteCategory(categoryId)
      await load()
    } catch (err) {
      setError(err.message || 'Failed to delete category (ensure no products are linked).')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-charcoal">
          {t.admin.nav.categories}
        </h1>
        <button
          type="button"
          onClick={() => {
            setForm(EMPTY_CAT)
            setShowForm((p) => !p)
          }}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" />
          <span>Add Category</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSave} className="card-surface p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Slug</label>
              <input
                type="text"
                required
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="home-care"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Display Order</label>
              <input
                type="number"
                value={form.display_order}
                onChange={(e) =>
                  setForm({ ...form, display_order: e.target.value })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">English Name</label>
              <input
                type="text"
                required
                value={form.name_en}
                onChange={(e) => setForm({ ...form, name_en: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Tamil Name</label>
              <input
                type="text"
                value={form.name_ta}
                onChange={(e) => setForm({ ...form, name_ta: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                id="cat_active"
                type="checkbox"
                checked={form.is_active}
                onChange={(e) =>
                  setForm({ ...form, is_active: e.target.checked })
                }
                className="h-4 w-4"
              />
              <label htmlFor="cat_active" className="text-sm font-medium">
                Active
              </label>
            </div>
          </div>

          <div className="mt-4 flex gap-3">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save Category'}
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
      ) : categories.length === 0 ? (
        <div className="card-surface p-8 text-center text-sm text-muted-brown">
          No categories found in Supabase.
        </div>
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sandal bg-cream/60 text-xs uppercase text-muted-brown">
              <tr>
                <th className="px-4 py-3">Name (EN / TA)</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sandal">
              {categories.map((cat) => (
                <tr key={cat.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-charcoal">{cat.name_en}</p>
                    {cat.name_ta && (
                      <p className="text-xs text-muted-brown">{cat.name_ta}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-brown">{cat.slug}</td>
                  <td className="px-4 py-3">{cat.display_order}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-semibold ${
                        cat.is_active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {cat.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setForm(cat)
                          setShowForm(true)
                        }}
                        className="inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold text-charcoal hover:bg-cream"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(cat.id)}
                        className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                        aria-label="Delete category"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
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
