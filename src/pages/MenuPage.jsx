import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import RestaurantSidebar from '../components/RestaurantSidebar'
import AuthImage from '../components/AuthImage'
import Notification from '../components/Notification'

// ─── helpers ────────────────────────────────────────────────
function formatPrice(p) {
  if (!p && p !== 0) return '—'
  return new Intl.NumberFormat('vi-VN').format(Math.round(Number(p))) + 'đ'
}

function validateCatName(name) {
  if (!name.trim()) return 'Vui lòng nhập tên danh mục'
  if (name.trim().length < 2) return 'Tên phải có ít nhất 2 ký tự'
  return null
}

function validateItem(f) {
  const e = {}
  if (!f.name.trim()) e.name = 'Vui lòng nhập tên món'
  const p = Number(f.price)
  if (f.price === '' || f.price === undefined) e.price = 'Vui lòng nhập giá'
  else if (isNaN(p) || p < 0) e.price = 'Giá không hợp lệ'
  if (!f.menuCategoryId) e.menuCategoryId = 'Vui lòng chọn danh mục'
  return e
}

const ITEM_STATUS = {
  1: { label: 'Đang bán',  bg: 'bg-emerald-50', text: 'text-emerald-700' },
  0: { label: 'Ngừng bán', bg: 'bg-slate-100',  text: 'text-slate-500' },
}

const ITEM_INIT = { name: '', price: '', description: '', imageUrl: '', status: 1, menuCategoryId: '' }

function Spinner({ cls = 'h-4 w-4' }) {
  return (
    <svg className={`animate-spin ${cls}`} viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
    </svg>
  )
}

function FieldError({ msg }) {
  if (!msg) return null
  return (
    <p className="mt-1 text-[11px] font-bold text-error flex items-center gap-1">
      <span className="material-symbols-outlined text-[13px]">error</span>
      {msg}
    </p>
  )
}

// ─── main page ──────────────────────────────────────────────
export default function MenuPage() {
  const { restaurantId } = useParams()
  const navigate = useNavigate()

  const contextToken   = localStorage.getItem('contextToken')
  const restaurantName = localStorage.getItem('currentRestaurantName') || 'Nhà hàng'
  const role           = localStorage.getItem('currentRole') || ''
  const username       = localStorage.getItem('username') || 'Người dùng'
  const isAdmin        = role === 'ADMIN'

  const [categories, setCategories]     = useState([])
  const [items, setItems]               = useState([])
  const [selectedCat, setSelectedCat]   = useState(null)
  const [catsLoading, setCatsLoading]   = useState(true)
  const [itemsLoading, setItemsLoading] = useState(true)
  const [notification, setNotification] = useState(null)

  // Category modal state
  const [catModal, setCatModal]     = useState(null)
  const [catName, setCatName]       = useState('')
  const [catNameErr, setCatNameErr] = useState('')
  const [editCatId, setEditCatId]   = useState(null)
  const [savingCat, setSavingCat]   = useState(false)
  const [deleteCat, setDeleteCat]   = useState(null)
  const [deletingCat, setDeletingCat] = useState(false)

  // Item modal state
  const [itemModal, setItemModal]     = useState(null)
  const [itemForm, setItemForm]       = useState(ITEM_INIT)
  const [itemErrs, setItemErrs]       = useState({})
  const [editItemId, setEditItemId]   = useState(null)
  const [savingItem, setSavingItem]   = useState(false)
  const [deleteItem, setDeleteItem]   = useState(null)
  const [deletingItem, setDeletingItem] = useState(false)

  // Image upload state
  const [imgPreview, setImgPreview]     = useState(null)
  const [imgUploading, setImgUploading] = useState(false)
  const [imgUploadErr, setImgUploadErr] = useState('')
  const fileInputRef = useRef()

  function notify(type, message) {
    setNotification({ type, message })
    setTimeout(() => setNotification(null), 4000)
  }

  // ── fetchers ────────────────────────────────────────────────
  const fetchCategories = useCallback(() => {
    if (!contextToken) { navigate('/restaurants'); return }
    setCatsLoading(true)
    fetch(`http://localhost:8080/api/${restaurantId}/menu/categories`, {
      headers: { Authorization: `Bearer ${contextToken}` },
    })
      .then((r) => r.json())
      .then((d) => setCategories(Array.isArray(d) ? d : (d.result ?? [])))
      .catch(() => notify('error', 'Không thể tải danh mục.'))
      .finally(() => setCatsLoading(false))
  }, [restaurantId, contextToken, navigate])

  const fetchItems = useCallback((catId = null) => {
    if (!contextToken) return
    setItemsLoading(true)
    const url = catId
      ? `http://localhost:8080/api/${restaurantId}/menu/categories/${catId}/items`
      : `http://localhost:8080/api/${restaurantId}/menu/items`
    fetch(url, { headers: { Authorization: `Bearer ${contextToken}` } })
      .then((r) => r.json())
      .then((d) => setItems(Array.isArray(d) ? d : (d.result ?? [])))
      .catch(() => notify('error', 'Không thể tải danh sách món.'))
      .finally(() => setItemsLoading(false))
  }, [restaurantId, contextToken])

  useEffect(() => {
    fetchCategories()
    fetchItems(null)
  }, [fetchCategories, fetchItems])

  function selectCategory(catId) {
    setSelectedCat(catId)
    fetchItems(catId)
  }

  // ── category CRUD ───────────────────────────────────────────
  function openAddCat() { setCatName(''); setCatNameErr(''); setEditCatId(null); setCatModal('add') }
  function openEditCat(c) { setCatName(c.name); setCatNameErr(''); setEditCatId(c.id); setCatModal('edit') }
  function closeCatModal() { setCatModal(null); setCatName(''); setEditCatId(null) }

  async function handleSaveCat(e) {
    e.preventDefault()
    const err = validateCatName(catName)
    setCatNameErr(err || '')
    if (err) return
    setSavingCat(true)
    try {
      const url = catModal === 'add'
        ? `http://localhost:8080/api/${restaurantId}/menu/categories`
        : `http://localhost:8080/api/${restaurantId}/menu/categories/${editCatId}`
      const res = await fetch(url, {
        method: catModal === 'add' ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${contextToken}` },
        body: JSON.stringify({ name: catName.trim() }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { notify('error', data.message || 'Thao tác thất bại.'); return }
      notify('success', catModal === 'add' ? 'Thêm danh mục thành công!' : 'Cập nhật danh mục thành công!')
      closeCatModal(); fetchCategories()
    } catch { notify('error', 'Không thể kết nối máy chủ.') }
    finally { setSavingCat(false) }
  }

  async function handleDeleteCat() {
    if (!deleteCat) return
    setDeletingCat(true)
    try {
      const res = await fetch(`http://localhost:8080/api/${restaurantId}/menu/categories/${deleteCat.id}`, {
        method: 'DELETE', headers: { Authorization: `Bearer ${contextToken}` },
      })
      if (!res.ok) { const d = await res.json().catch(() => ({})); notify('error', d.message || 'Xóa danh mục thất bại.'); return }
      notify('success', `Đã xóa danh mục "${deleteCat.name}".`)
      setDeleteCat(null)
      if (selectedCat === deleteCat.id) { setSelectedCat(null); fetchItems(null) }
      fetchCategories()
    } catch { notify('error', 'Không thể kết nối máy chủ.') }
    finally { setDeletingCat(false) }
  }

  // ── item CRUD ───────────────────────────────────────────────
  function openAddItem() {
    setItemForm({ ...ITEM_INIT, menuCategoryId: selectedCat || '' })
    setItemErrs({}); setEditItemId(null); setImgPreview(null); setImgUploadErr('')
    setItemModal('add')
  }

  function openEditItem(item) {
    setItemForm({
      name: item.name || '', price: String(item.price ?? ''),
      description: item.description || '', imageUrl: item.imageUrl || '',
      status: item.status ?? 1, menuCategoryId: item.menuCategoryId || '',
    })
    setItemErrs({}); setEditItemId(item.id); setImgPreview(null); setImgUploadErr('')
    setItemModal('edit')
  }

  function closeItemModal() {
    setItemModal(null); setItemForm(ITEM_INIT); setEditItemId(null)
    setImgPreview(null); setImgUploadErr('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function handleItemChange(e) {
    const { name, value } = e.target
    setItemForm((p) => ({ ...p, [name]: value }))
    if (itemErrs[name]) setItemErrs((p) => ({ ...p, [name]: undefined }))
  }

  async function handleFileSelect(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const preview = URL.createObjectURL(file)
    setImgPreview(preview); setImgUploadErr(''); setImgUploading(true)
    try {
      const token = localStorage.getItem('accessToken')
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('http://localhost:8080/media/upload', {
        method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd,
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data) { setImgUploadErr('Upload ảnh thất bại.'); setImgPreview(null); return }
      const fileName = typeof data === 'string' ? data : (data.result ?? data.fileName ?? data.url ?? '')
      setItemForm((p) => ({ ...p, imageUrl: fileName }))
    } catch { setImgUploadErr('Không thể tải ảnh lên.'); setImgPreview(null) }
    finally { setImgUploading(false) }
  }

  async function handleSaveItem(e) {
    e.preventDefault()
    const errs = validateItem(itemForm)
    setItemErrs(errs)
    if (Object.keys(errs).length) return
    if (imgUploading) { notify('error', 'Vui lòng chờ ảnh tải xong.'); return }
    setSavingItem(true)
    try {
      const body = {
        name: itemForm.name.trim(), price: Number(itemForm.price),
        description: itemForm.description.trim(), imageUrl: itemForm.imageUrl,
        status: Number(itemForm.status), menuCategoryId: Number(itemForm.menuCategoryId),
      }
      const url = itemModal === 'add'
        ? `http://localhost:8080/api/${restaurantId}/menu/items`
        : `http://localhost:8080/api/${restaurantId}/menu/items/${editItemId}`
      const res = await fetch(url, {
        method: itemModal === 'add' ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${contextToken}` },
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { notify('error', data.message || 'Thao tác thất bại.'); return }
      notify('success', itemModal === 'add' ? 'Thêm món thành công!' : 'Cập nhật món thành công!')
      closeItemModal(); fetchItems(selectedCat)
    } catch { notify('error', 'Không thể kết nối máy chủ.') }
    finally { setSavingItem(false) }
  }

  async function handleDeleteItem() {
    if (!deleteItem) return
    setDeletingItem(true)
    try {
      const res = await fetch(`http://localhost:8080/api/${restaurantId}/menu/items/${deleteItem.id}`, {
        method: 'DELETE', headers: { Authorization: `Bearer ${contextToken}` },
      })
      if (!res.ok) { const d = await res.json().catch(() => ({})); notify('error', d.message || 'Xóa món thất bại.'); return }
      notify('success', `Đã xóa món "${deleteItem.name}".`)
      setDeleteItem(null); fetchItems(selectedCat)
    } catch { notify('error', 'Không thể kết nối máy chủ.') }
    finally { setDeletingItem(false) }
  }

  const catMap = Object.fromEntries(categories.map((c) => [c.id, c.name]))
  const selectedCatName = selectedCat ? (catMap[selectedCat] ?? 'Danh mục') : 'Tất cả món'

  // ─────────────────────────────────────────────────────────
  return (
    <div className="bg-background text-on-background min-h-screen">
      <RestaurantSidebar restaurantName={restaurantName} restaurantId={restaurantId} activeKey="menu" role={role} />

      <div className="pl-64 flex flex-col min-h-screen">
        {/* Header */}
        <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-100 shadow-[0px_4px_20px_rgba(0,0,0,0.05)]">
          <div className="flex justify-between items-center px-6 py-3">
            <h2 className="text-xl font-extrabold tracking-tight text-teal-900">RestManager</h2>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3">
                <button className="relative p-2 text-slate-500 hover:bg-teal-50 rounded-full transition-colors">
                  <span className="material-symbols-outlined">notifications</span>
                  <span className="absolute top-2 right-2 w-2 h-2 bg-secondary-container rounded-full border-2 border-white" />
                </button>
                <button className="p-2 text-slate-500 hover:bg-teal-50 rounded-full transition-colors">
                  <span className="material-symbols-outlined">help</span>
                </button>
              </div>
              <div className="flex items-center gap-3 border-l border-slate-100 pl-6 cursor-pointer group">
                <div className="text-right">
                  <p className="text-sm font-bold text-teal-900 group-hover:text-teal-600 transition-colors">{username}</p>
                  <p className="text-[11px] text-slate-500">{role}</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-primary-container flex items-center justify-center text-on-primary font-bold text-sm border-2 border-teal-50">
                  {username.charAt(0).toUpperCase()}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Two-panel layout */}
        <div className="flex flex-1 overflow-hidden">
          {/* ── Left: Categories ── */}
          <aside className="w-60 flex-shrink-0 border-r border-slate-200 bg-white sticky top-16 h-[calc(100vh-64px)] overflow-y-auto flex flex-col">
            <div className="flex items-center justify-between px-4 py-4 border-b border-slate-100 bg-slate-50/70">
              <span className="font-headline-md text-headline-md text-primary">Danh mục</span>
              {isAdmin && (
                <button
                  onClick={openAddCat}
                  title="Thêm danh mục"
                  className="p-1.5 rounded-lg hover:bg-teal-50 text-teal-600 transition-colors"
                >
                  <span className="material-symbols-outlined text-[20px]">add</span>
                </button>
              )}
            </div>

            <nav className="flex-1 p-2">
              {/* All */}
              <button
                onClick={() => selectCategory(null)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-left transition-all mb-0.5 ${
                  selectedCat === null ? 'bg-teal-700 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">restaurant_menu</span>
                  <span className="font-label-md text-label-md">Tất cả</span>
                </span>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${selectedCat === null ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-500'}`}>
                  {items.length}
                </span>
              </button>

              {/* Category list */}
              {catsLoading ? (
                <div className="space-y-2 mt-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-9 bg-slate-100 rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : categories.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-6">Chưa có danh mục</p>
              ) : (
                categories.map((cat) => (
                  <div key={cat.id} className="group relative">
                    <button
                      onClick={() => selectCategory(cat.id)}
                      className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-left transition-all mb-0.5 pr-16 ${
                        selectedCat === cat.id ? 'bg-teal-700 text-white' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px]">category</span>
                      <span className="font-label-md text-label-md truncate">{cat.name}</span>
                    </button>
                    {isAdmin && (
                      <div className={`absolute right-2 top-1/2 -translate-y-1/2 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity ${selectedCat === cat.id ? 'opacity-100' : ''}`}>
                        <button
                          onClick={(e) => { e.stopPropagation(); openEditCat(cat) }}
                          className={`p-1 rounded hover:bg-white/20 ${selectedCat === cat.id ? 'text-white' : 'text-slate-400 hover:text-teal-700'}`}
                        >
                          <span className="material-symbols-outlined text-[14px]">edit</span>
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); setDeleteCat(cat) }}
                          className={`p-1 rounded hover:bg-white/20 ${selectedCat === cat.id ? 'text-white' : 'text-slate-400 hover:text-error'}`}
                        >
                          <span className="material-symbols-outlined text-[14px]">delete</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </nav>
          </aside>

          {/* ── Right: Items ── */}
          <main className="flex-1 overflow-y-auto p-8">
            {/* Page header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-headline-xl font-headline-xl text-primary mb-1">{selectedCatName}</h1>
                <p className="text-body-lg text-slate-500">
                  {itemsLoading ? 'Đang tải...' : `${items.length} món`}
                </p>
              </div>
              {isAdmin && (
                <button
                  onClick={openAddItem}
                  className="flex items-center gap-2 px-5 py-3 bg-primary text-on-primary rounded-xl font-bold hover:bg-primary-container hover:text-on-primary-container transition-all active:scale-95 shadow"
                >
                  <span className="material-symbols-outlined">add</span>
                  Thêm món
                </button>
              )}
            </div>

            {notification && <div className="mb-6"><Notification notification={notification} /></div>}

            {/* Items grid */}
            {itemsLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden animate-pulse">
                    <div className="aspect-video bg-slate-200" />
                    <div className="p-4 space-y-2">
                      <div className="h-4 bg-slate-200 rounded w-3/4" />
                      <div className="h-4 bg-slate-100 rounded w-1/3" />
                      <div className="h-3 bg-slate-100 rounded w-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="w-20 h-20 rounded-full bg-surface-container flex items-center justify-center mb-5">
                  <span className="material-symbols-outlined text-5xl text-outline">restaurant_menu</span>
                </div>
                <h3 className="font-headline-lg text-headline-lg text-on-surface mb-2">Chưa có món nào</h3>
                <p className="font-body-md text-body-md text-on-surface-variant max-w-xs mb-6">
                  {isAdmin ? 'Thêm món đầu tiên vào thực đơn của bạn.' : 'Danh mục này chưa có món nào.'}
                </p>
                {isAdmin && (
                  <button onClick={openAddItem} className="flex items-center gap-2 px-6 py-3 bg-primary text-on-primary rounded-full font-bold hover:bg-primary-container hover:text-on-primary-container transition-all">
                    <span className="material-symbols-outlined">add</span>
                    Thêm món đầu tiên
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
                {items.map((item) => {
                  const st = ITEM_STATUS[item.status] ?? ITEM_STATUS[1]
                  const catName = catMap[item.menuCategoryId] ?? ''
                  return (
                    <div key={item.id} className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden hover:shadow-md transition-all group flex flex-col">
                      {/* Image */}
                      <div className="aspect-video relative overflow-hidden bg-slate-100">
                        <AuthImage
                          fileName={item.imageUrl}
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <span className={`absolute top-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded-full ${st.bg} ${st.text}`}>
                          {st.label}
                        </span>
                      </div>

                      {/* Content */}
                      <div className="p-4 flex flex-col flex-1">
                        <h4 className="font-bold text-slate-800 text-sm leading-snug mb-1 line-clamp-2">{item.name}</h4>
                        <p className="text-primary font-extrabold text-base mb-1">{formatPrice(item.price)}</p>
                        {catName && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full self-start mb-2">
                            <span className="material-symbols-outlined text-[12px]">category</span>
                            {catName}
                          </span>
                        )}
                        {item.description && (
                          <p className="text-xs text-slate-400 line-clamp-2 flex-1">{item.description}</p>
                        )}

                        {isAdmin && (
                          <div className="flex gap-2 mt-3 pt-3 border-t border-slate-50">
                            <button
                              onClick={() => openEditItem(item)}
                              className="flex-1 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg text-slate-500 hover:bg-teal-50 hover:text-teal-700 hover:border-teal-200 transition-colors flex items-center justify-center gap-1"
                            >
                              <span className="material-symbols-outlined text-[14px]">edit</span>Sửa
                            </button>
                            <button
                              onClick={() => setDeleteItem(item)}
                              className="flex-1 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg text-slate-500 hover:bg-red-50 hover:text-error hover:border-red-200 transition-colors flex items-center justify-center gap-1"
                            >
                              <span className="material-symbols-outlined text-[14px]">delete</span>Xóa
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* ══ Category Modal ══ */}
      {catModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={closeCatModal} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-slate-50/60">
              <h3 className="font-headline-lg text-headline-lg text-primary">
                {catModal === 'add' ? 'Thêm danh mục' : 'Sửa danh mục'}
              </h3>
              <button onClick={closeCatModal} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form className="p-6 space-y-5" onSubmit={handleSaveCat} noValidate>
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1.5" htmlFor="catName">
                  Tên danh mục <span className="text-error">*</span>
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">category</span>
                  <input
                    id="catName" type="text" value={catName}
                    onChange={(e) => { setCatName(e.target.value); if (catNameErr) setCatNameErr('') }}
                    onBlur={() => setCatNameErr(validateCatName(catName) || '')}
                    placeholder="VD: Khai vị, Món chính..."
                    className={`w-full pl-10 pr-4 py-3 bg-slate-50 border rounded-lg font-body-md text-on-background focus:outline-none focus:bg-white focus:ring-1 transition-all ${catNameErr ? 'border-error focus:ring-error' : 'border-transparent focus:border-primary focus:ring-primary'}`}
                  />
                </div>
                <FieldError msg={catNameErr} />
              </div>
              <div className="flex gap-3">
                <button type="submit" disabled={savingCat}
                  className="flex-1 py-3 bg-secondary-container text-on-secondary-container font-bold rounded-full hover:bg-secondary-fixed-dim transition-all flex items-center justify-center gap-2 disabled:opacity-60">
                  {savingCat ? <Spinner /> : <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>{catModal === 'add' ? 'add_circle' : 'save'}</span>}
                  {savingCat ? 'Đang lưu...' : (catModal === 'add' ? 'Thêm danh mục' : 'Lưu thay đổi')}
                </button>
                <button type="button" onClick={closeCatModal}
                  className="px-6 py-3 font-bold text-slate-600 border border-slate-200 rounded-full hover:bg-slate-50 transition-colors">
                  Hủy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══ Item Modal ══ */}
      {itemModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={closeItemModal} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-slate-50/60 flex-shrink-0">
              <div>
                <h3 className="font-headline-lg text-headline-lg text-primary">
                  {itemModal === 'add' ? 'Thêm món mới' : 'Chỉnh sửa món'}
                </h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  {itemModal === 'add' ? 'Điền thông tin cho món ăn mới' : `Đang sửa: ${itemForm.name}`}
                </p>
              </div>
              <button onClick={closeItemModal} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form className="p-6 overflow-y-auto flex-1" onSubmit={handleSaveItem} noValidate>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Left column */}
                <div className="space-y-4">
                  {/* Image upload */}
                  <div>
                    <label className="block font-label-md text-label-md text-on-surface-variant mb-1.5">Ảnh món</label>
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="relative w-full aspect-video rounded-xl overflow-hidden border-2 border-dashed border-slate-200 hover:border-teal-400 bg-slate-50 cursor-pointer transition-colors group"
                    >
                      {imgPreview ? (
                        <img src={imgPreview} alt="preview" className="w-full h-full object-cover" />
                      ) : itemForm.imageUrl ? (
                        <AuthImage fileName={itemForm.imageUrl} alt="current" className="w-full h-full object-cover" />
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full gap-2 text-slate-400 group-hover:text-teal-500 transition-colors">
                          <span className="material-symbols-outlined text-3xl">add_photo_alternate</span>
                          <span className="text-xs font-medium">Nhấn để tải ảnh lên</span>
                        </div>
                      )}
                      {imgUploading && (
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                          <Spinner cls="h-8 w-8 text-white" />
                        </div>
                      )}
                      {(imgPreview || itemForm.imageUrl) && (
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                          <span className="material-symbols-outlined text-white text-2xl opacity-0 group-hover:opacity-100 transition-opacity">edit</span>
                        </div>
                      )}
                    </div>
                    <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
                    {imgUploading && <p className="mt-1 text-xs text-teal-600 flex items-center gap-1"><Spinner cls="h-3 w-3" /> Đang tải ảnh lên...</p>}
                    {imgUploadErr && <p className="mt-1 text-[11px] font-bold text-error flex items-center gap-1"><span className="material-symbols-outlined text-[13px]">error</span>{imgUploadErr}</p>}
                  </div>

                  {/* Status */}
                  <div>
                    <label className="block font-label-md text-label-md text-on-surface-variant mb-1.5">Trạng thái</label>
                    <select
                      name="status" value={itemForm.status} onChange={handleItemChange}
                      className="w-full px-4 py-3 bg-slate-50 border border-transparent rounded-lg font-body-md text-on-background focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                    >
                      <option value={1}>Đang bán</option>
                      <option value={0}>Ngừng bán</option>
                    </select>
                  </div>
                </div>

                {/* Right column */}
                <div className="space-y-4">
                  {/* Name */}
                  <div>
                    <label className="block font-label-md text-label-md text-on-surface-variant mb-1.5" htmlFor="iname">
                      Tên món <span className="text-error">*</span>
                    </label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">restaurant</span>
                      <input id="iname" name="name" type="text" value={itemForm.name} onChange={handleItemChange}
                        onBlur={() => setItemErrs((p) => ({ ...p, name: validateItem(itemForm).name }))}
                        placeholder="VD: Phở bò đặc biệt"
                        className={`w-full pl-10 pr-4 py-3 bg-slate-50 border rounded-lg font-body-md text-on-background focus:outline-none focus:bg-white focus:ring-1 transition-all ${itemErrs.name ? 'border-error focus:ring-error' : 'border-transparent focus:border-primary focus:ring-primary'}`}
                      />
                    </div>
                    <FieldError msg={itemErrs.name} />
                  </div>

                  {/* Price */}
                  <div>
                    <label className="block font-label-md text-label-md text-on-surface-variant mb-1.5" htmlFor="iprice">
                      Giá (đ) <span className="text-error">*</span>
                    </label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">payments</span>
                      <input id="iprice" name="price" type="number" min="0" step="1000" value={itemForm.price} onChange={handleItemChange}
                        onBlur={() => setItemErrs((p) => ({ ...p, price: validateItem(itemForm).price }))}
                        placeholder="VD: 65000"
                        className={`w-full pl-10 pr-4 py-3 bg-slate-50 border rounded-lg font-body-md text-on-background focus:outline-none focus:bg-white focus:ring-1 transition-all ${itemErrs.price ? 'border-error focus:ring-error' : 'border-transparent focus:border-primary focus:ring-primary'}`}
                      />
                    </div>
                    <FieldError msg={itemErrs.price} />
                  </div>

                  {/* Category */}
                  <div>
                    <label className="block font-label-md text-label-md text-on-surface-variant mb-1.5">
                      Danh mục <span className="text-error">*</span>
                    </label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">category</span>
                      <select name="menuCategoryId" value={itemForm.menuCategoryId} onChange={handleItemChange}
                        className={`w-full pl-10 pr-4 py-3 bg-slate-50 border rounded-lg font-body-md text-on-background focus:outline-none focus:bg-white focus:ring-1 transition-all ${itemErrs.menuCategoryId ? 'border-error focus:ring-error' : 'border-transparent focus:border-primary focus:ring-primary'}`}>
                        <option value="">-- Chọn danh mục --</option>
                        {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>
                    <FieldError msg={itemErrs.menuCategoryId} />
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block font-label-md text-label-md text-on-surface-variant mb-1.5">Mô tả</label>
                    <textarea name="description" value={itemForm.description} onChange={handleItemChange}
                      placeholder="Mô tả ngắn về món ăn..." rows={3}
                      className="w-full px-4 py-3 bg-slate-50 border border-transparent rounded-lg font-body-md text-on-background focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary transition-all resize-none"
                    />
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 mt-6 pt-5 border-t border-slate-100">
                <button type="submit" disabled={savingItem || imgUploading}
                  className="flex-1 py-3 bg-secondary-container text-on-secondary-container font-bold rounded-full hover:bg-secondary-fixed-dim transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed">
                  {savingItem ? <Spinner /> : <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>{itemModal === 'add' ? 'add_circle' : 'save'}</span>}
                  {savingItem ? 'Đang lưu...' : (itemModal === 'add' ? 'Thêm món' : 'Lưu thay đổi')}
                </button>
                <button type="button" onClick={closeItemModal}
                  className="px-6 py-3 font-bold text-slate-600 border border-slate-200 rounded-full hover:bg-slate-50 transition-colors">
                  Hủy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══ Delete Category Confirm ══ */}
      {deleteCat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => !deletingCat && setDeleteCat(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 text-center">
            <div className="w-14 h-14 rounded-full bg-error-container flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-error text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>delete_forever</span>
            </div>
            <h3 className="font-headline-md text-headline-md mb-2">Xóa danh mục "{deleteCat.name}"?</h3>
            <p className="text-sm text-slate-500 mb-6">Các món thuộc danh mục này có thể bị ảnh hưởng. Hành động không thể hoàn tác.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteCat(null)} disabled={deletingCat} className="flex-1 py-3 border border-slate-200 rounded-full font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-60">Hủy</button>
              <button onClick={handleDeleteCat} disabled={deletingCat} className="flex-1 py-3 bg-error text-on-error rounded-full font-bold hover:opacity-90 flex items-center justify-center gap-2 disabled:opacity-60">
                {deletingCat ? <Spinner /> : null}{deletingCat ? 'Đang xóa...' : 'Xác nhận xóa'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══ Delete Item Confirm ══ */}
      {deleteItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => !deletingItem && setDeleteItem(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 text-center">
            <div className="w-14 h-14 rounded-full bg-error-container flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-error text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>no_meals</span>
            </div>
            <h3 className="font-headline-md text-headline-md mb-2">Xóa món "{deleteItem.name}"?</h3>
            <p className="text-sm text-slate-500 mb-6">Món ăn sẽ bị xóa vĩnh viễn khỏi thực đơn.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteItem(null)} disabled={deletingItem} className="flex-1 py-3 border border-slate-200 rounded-full font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-60">Hủy</button>
              <button onClick={handleDeleteItem} disabled={deletingItem} className="flex-1 py-3 bg-error text-on-error rounded-full font-bold hover:opacity-90 flex items-center justify-center gap-2 disabled:opacity-60">
                {deletingItem ? <Spinner /> : null}{deletingItem ? 'Đang xóa...' : 'Xác nhận xóa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
