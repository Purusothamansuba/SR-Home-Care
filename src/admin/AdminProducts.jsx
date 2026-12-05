import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, Star, Upload, X } from 'lucide-react'
import { adminService } from '../services/adminService'
import { getProductImageUrl } from '../lib/supabase'
import { useTranslation } from '../hooks/useTranslation'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import { AssetImage } from '../components/common/AssetImage'
import { formatCurrency } from '../utils/format'

const EMPTY_PRODUCT = {
  id: null,
  slug: '',
  category_id: '',
  name_en: '',
  name_ta: '',
  description_en: '',
  description_ta: '',
  source_type: 'manufactured',
  is_featured: false,
  is_active: true,
}

const EMPTY_VARIANT = {
  id: null,
  variant_name_en: '',
  variant_name_ta: '',
  price: '',
  stock: 0,
  sku: '',
  is_active: true,
}

export default function AdminProducts() {
  const { t } = useTranslation()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [editingProduct, setEditingProduct] = useState(null)
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT)
  const [savingProduct, setSavingProduct] = useState(false)

  const [variantForm, setVariantForm] = useState(EMPTY_VARIANT)
  const [savingVariant, setSavingVariant] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)

  const loadData = async () => {
    try {
      setLoading(true)
      const [prods, cats] = await Promise.all([
        adminService.getAllProducts(),
        adminService.getAllCategories(),
      ])
      setProducts(prods)
      setCategories(cats)
      if (editingProduct) {
        const refreshed = prods.find((p) => p.id === editingProduct.id)
        if (refreshed) setEditingProduct(refreshed)
      }
    } catch (err) {
      setError(err.message || 'Failed to load products.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const openNewProduct = () => {
    setEditingProduct({ id: null, product_variants: [], product_images: [] })
    setProductForm({
      ...EMPTY_PRODUCT,
      category_id: categories[0]?.id || '',
    })
    setVariantForm(EMPTY_VARIANT)
  }

  const openEditProduct = (prod) => {
    setEditingProduct(prod)
    setProductForm({
      id: prod.id,
      slug: prod.slug || '',
      category_id: prod.category_id || '',
      name_en: prod.name_en || '',
      name_ta: prod.name_ta || '',
      description_en: prod.description_en || '',
      description_ta: prod.description_ta || '',
      source_type: prod.source_type || 'manufactured',
      is_featured: Boolean(prod.is_featured),
      is_active: prod.is_active !== false,
    })
    setVariantForm(EMPTY_VARIANT)
  }

  const handleSaveProduct = async (e) => {
    e.preventDefault()
    try {
      setSavingProduct(true)
      setError('')
      const saved = await adminService.saveProduct(productForm)
      await loadData()
      setEditingProduct((prev) => ({
        ...prev,
        ...saved,
      }))
      setProductForm((prev) => ({ ...prev, id: saved.id }))
    } catch (err) {
      setError(err.message || 'Failed to save product.')
    } finally {
      setSavingProduct(false)
    }
  }

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Delete this product?')) return
    try {
      await adminService.deleteProduct(id)
      if (editingProduct?.id === id) setEditingProduct(null)
      await loadData()
    } catch (err) {
      setError(err.message || 'Failed to delete product. Deactivate it instead if orders exist.')
    }
  }

  const handleSaveVariant = async (e) => {
    e.preventDefault()
    if (!editingProduct?.id) return
    try {
      setSavingVariant(true)
      setError('')
      await adminService.saveVariant({
        ...variantForm,
        product_id: editingProduct.id,
        price: variantForm.price === '' ? null : Number(variantForm.price),
        stock: Number(variantForm.stock) || 0,
      })
      setVariantForm(EMPTY_VARIANT)
      await loadData()
    } catch (err) {
      setError(err.message || 'Failed to save variant.')
    } finally {
      setSavingVariant(false)
    }
  }

  const handleDeleteVariant = async (variantId) => {
    try {
      await adminService.deleteVariant(variantId)
      await loadData()
    } catch (err) {
      setError(err.message || 'Cannot delete variant referenced by orders; deactivate it instead.')
    }
  }

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length || !editingProduct?.id) return
    try {
      setUploadingImage(true)
      setError('')
      const existingCount = (editingProduct.product_images || []).length
      for (let i = 0; i < files.length; i++) {
        await adminService.uploadProductImage(editingProduct.id, files[i], {
          isPrimary: existingCount === 0 && i === 0,
          displayOrder: existingCount + i,
        })
      }
      await loadData()
    } catch (err) {
      setError(err.message || 'Image upload failed. Check product-images bucket policies.')
    } finally {
      setUploadingImage(false)
      e.target.value = ''
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-charcoal">
            {t.admin.nav.products}
          </h1>
          <p className="mt-1 text-sm text-muted-brown">
            Manage products, variants, pricing, and product images.
          </p>
        </div>
        <button type="button" onClick={openNewProduct} className="btn-primary">
          <Plus className="h-4 w-4" />
          <span>Add Product</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Product Editor Modal/Panel */}
      {editingProduct && (
        <div className="card-surface p-6 space-y-8">
          <div className="flex items-center justify-between border-b border-sandal pb-4">
            <h2 className="text-lg font-bold text-charcoal">
              {productForm.id ? 'Edit Product' : 'New Product'}
            </h2>
            <button
              type="button"
              onClick={() => setEditingProduct(null)}
              className="rounded-lg p-1.5 text-muted-brown hover:bg-cream"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSaveProduct} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  English Name *
                </label>
                <input
                  type="text"
                  required
                  value={productForm.name_en}
                  onChange={(e) =>
                    setProductForm({ ...productForm, name_en: e.target.value })
                  }
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Tamil Name
                </label>
                <input
                  type="text"
                  value={productForm.name_ta}
                  onChange={(e) =>
                    setProductForm({ ...productForm, name_ta: e.target.value })
                  }
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Slug *</label>
                <input
                  type="text"
                  required
                  value={productForm.slug}
                  onChange={(e) =>
                    setProductForm({ ...productForm, slug: e.target.value })
                  }
                  placeholder="pine-phenyl"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Category *
                </label>
                <select
                  required
                  value={productForm.category_id}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      category_id: e.target.value,
                    })
                  }
                  className="input-field"
                >
                  <option value="">Select category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name_en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Source Type
                </label>
                <select
                  value={productForm.source_type}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      source_type: e.target.value,
                    })
                  }
                  className="input-field"
                >
                  <option value="manufactured">Manufactured (SR Homecare)</option>
                  <option value="sourced">Sourced / Imported</option>
                </select>
              </div>
              <div className="flex items-center gap-6 pt-6">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={productForm.is_active}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        is_active: e.target.checked,
                      })
                    }
                  />
                  Active
                </label>
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={productForm.is_featured}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        is_featured: e.target.checked,
                      })
                    }
                  />
                  Featured
                </label>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium">
                  English Description
                </label>
                <textarea
                  rows={3}
                  value={productForm.description_en}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      description_en: e.target.value,
                    })
                  }
                  className="input-field"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium">
                  Tamil Description
                </label>
                <textarea
                  rows={3}
                  value={productForm.description_ta}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      description_ta: e.target.value,
                    })
                  }
                  className="input-field"
                />
              </div>
            </div>

            <button type="submit" disabled={savingProduct} className="btn-primary">
              {savingProduct ? 'Saving...' : 'Save Product Details'}
            </button>
          </form>

          {/* Variants & Images only available after product has an ID */}
          {productForm.id && (
            <>
              {/* Variants Section */}
              <div className="border-t border-sandal pt-6">
                <h3 className="text-base font-bold text-charcoal">
                  Product Variants
                </h3>

                {(editingProduct.product_variants || []).length > 0 && (
                  <div className="mt-3 overflow-x-auto rounded-lg border border-sandal">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-cream/60 text-muted-brown">
                        <tr>
                          <th className="px-3 py-2">Variant / Size</th>
                          <th className="px-3 py-2">Price</th>
                          <th className="px-3 py-2">Stock</th>
                          <th className="px-3 py-2">SKU</th>
                          <th className="px-3 py-2">Active</th>
                          <th className="px-3 py-2 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sandal">
                        {editingProduct.product_variants.map((v) => (
                          <tr key={v.id}>
                            <td className="px-3 py-2 font-medium">
                              {v.variant_name_en} {v.variant_name_ta ? `(${v.variant_name_ta})` : ''}
                            </td>
                            <td className="px-3 py-2">{formatCurrency(v.price)}</td>
                            <td className="px-3 py-2">{v.stock}</td>
                            <td className="px-3 py-2 text-muted-brown">{v.sku || '—'}</td>
                            <td className="px-3 py-2">{v.is_active ? 'Yes' : 'No'}</td>
                            <td className="px-3 py-2 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  setVariantForm({
                                    id: v.id,
                                    variant_name_en: v.variant_name_en || '',
                                    variant_name_ta: v.variant_name_ta || '',
                                    price: v.price ?? '',
                                    stock: v.stock ?? 0,
                                    sku: v.sku || '',
                                    is_active: v.is_active !== false,
                                  })
                                }
                                className="mr-2 text-xs font-semibold text-orange hover:underline"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteVariant(v.id)}
                                className="text-xs font-semibold text-red-600 hover:underline"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <form
                  onSubmit={handleSaveVariant}
                  className="mt-4 grid grid-cols-1 gap-3 rounded-lg bg-cream/60 p-4 sm:grid-cols-6"
                >
                  <input
                    type="text"
                    required
                    placeholder="Variant EN (e.g. 500 ml)"
                    value={variantForm.variant_name_en}
                    onChange={(e) =>
                      setVariantForm({
                        ...variantForm,
                        variant_name_en: e.target.value,
                      })
                    }
                    className="input-field sm:col-span-1"
                  />
                  <input
                    type="text"
                    placeholder="Variant TA (e.g. 500 மி.லி)"
                    value={variantForm.variant_name_ta}
                    onChange={(e) =>
                      setVariantForm({ ...variantForm, variant_name_ta: e.target.value })
                    }
                    className="input-field sm:col-span-1"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Price (₹)"
                    value={variantForm.price}
                    onChange={(e) =>
                      setVariantForm({ ...variantForm, price: e.target.value })
                    }
                    className="input-field sm:col-span-1"
                  />
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="Stock"
                    value={variantForm.stock}
                    onChange={(e) =>
                      setVariantForm({ ...variantForm, stock: e.target.value })
                    }
                    className="input-field sm:col-span-1"
                  />
                  <input
                    type="text"
                    placeholder="SKU"
                    value={variantForm.sku}
                    onChange={(e) =>
                      setVariantForm({ ...variantForm, sku: e.target.value })
                    }
                    className="input-field sm:col-span-1"
                  />
                  <button
                    type="submit"
                    disabled={savingVariant}
                    className="btn-secondary sm:col-span-1"
                  >
                    {variantForm.id ? 'Update' : 'Add Variant'}
                  </button>
                </form>
              </div>

              {/* Images Section */}
              <div className="border-t border-sandal pt-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-base font-bold text-charcoal">
                    Product Images (Bucket: product-images)
                  </h3>
                  <label className="btn-secondary cursor-pointer">
                    <Upload className="h-4 w-4" />
                    <span>{uploadingImage ? 'Uploading...' : 'Upload Images'}</span>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handleImageUpload}
                      disabled={uploadingImage}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5">
                  {(editingProduct.product_images || []).map((img) => (
                    <div
                      key={img.id}
                      className="overflow-hidden rounded-lg border border-sandal bg-white"
                    >
                      <div className="aspect-square bg-sandal-light/30">
                        <AssetImage
                          src={getProductImageUrl(img.image_path)}
                          alt="Product"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="flex items-center justify-between p-2 text-xs">
                        <button
                          type="button"
                          onClick={async () => {
                            await adminService.setPrimaryImage(
                              editingProduct.id,
                              img.id
                            )
                            await loadData()
                          }}
                          className={`inline-flex items-center gap-1 font-semibold ${
                            img.is_primary ? 'text-orange' : 'text-muted-brown'
                          }`}
                        >
                          <Star className="h-3.5 w-3.5" />
                          <span>{img.is_primary ? 'Primary' : 'Set Primary'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminService.deleteProductImage(img)
                            await loadData()
                          }}
                          className="text-red-600 hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Products Table */}
      {loading ? (
        <LoadingSpinner />
      ) : products.length === 0 ? (
        <div className="card-surface p-8 text-center text-sm text-muted-brown">
          No products in the database yet. Click &ldquo;Add Product&rdquo; to create your first product.
        </div>
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sandal bg-cream/60 text-xs uppercase text-muted-brown">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Variants</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sandal">
              {products.map((prod) => (
                <tr key={prod.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-charcoal">{prod.name_en}</p>
                    {prod.name_ta && (
                      <p className="text-xs text-muted-brown">{prod.name_ta}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-brown">
                    {prod.categories?.name_en || '—'}
                  </td>
                  <td className="px-4 py-3">
                    {(prod.product_variants || []).length}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-semibold ${
                        prod.is_active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {prod.is_active ? 'Active' : 'Inactive'}
                    </span>
                    {prod.is_featured && (
                      <span className="ml-1.5 rounded bg-orange-light px-2 py-0.5 text-xs font-semibold text-orange">
                        Featured
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        type="button"
                        onClick={() => openEditProduct(prod)}
                        className="rounded p-1.5 text-charcoal hover:bg-cream"
                        aria-label="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(prod.id)}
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
    </div>
  )
}
