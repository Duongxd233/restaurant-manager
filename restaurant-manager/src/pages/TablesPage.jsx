import { useCallback, useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import RestaurantSidebar from '../components/RestaurantSidebar'
import Notification from '../components/Notification'
import OrderModal from '../components/OrderModal'

const STATUS_CFG = {
  AVAILABLE:   { label: 'Trống',        bar: 'bg-emerald-400', badge: 'bg-emerald-50 text-emerald-700' },
  OCCUPIED:    { label: 'Đang dùng',    bar: 'bg-amber-400',   badge: 'bg-amber-50 text-amber-700' },
  RESERVED:    { label: 'Đã đặt trước', bar: 'bg-blue-400',    badge: 'bg-blue-50 text-blue-700' },
  UNAVAILABLE: { label: 'Đóng cửa',     bar: 'bg-slate-300',   badge: 'bg-slate-100 text-slate-500' },
}
const DEFAULT_STATUS = { label: 'Không rõ', bar: 'bg-slate-300', badge: 'bg-slate-100 text-slate-500' }

const EMPTY_FORM = { tableNumber: '', capacity: '', status: 'AVAILABLE' }

function validateForm(f) {
  const e = {}
  if (!f.tableNumber.trim()) e.tableNumber = 'Vui lòng nhập số bàn'
  const n = Number(f.capacity)
  if (!f.capacity) e.capacity = 'Vui lòng nhập sức chứa'
  else if (!Number.isInteger(n) || n < 1) e.capacity = 'Phải là số nguyên dương (≥ 1)'
  return e
}

function Spinner({ className = 'h-4 w-4' }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
    </svg>
  )
}

export default function TablesPage() {
  const { restaurantId } = useParams()
  const navigate = useNavigate()

  const contextToken   = localStorage.getItem('contextToken')
  const restaurantName = localStorage.getItem('currentRestaurantName') || 'Nhà hàng'
  const role           = localStorage.getItem('currentRole') || ''
  const username       = localStorage.getItem('username') || 'Người dùng'
  const isAdmin        = role === 'ADMIN'

  const [tables, setTables]             = useState([])
  const [loading, setLoading]           = useState(true)
  const [notification, setNotification] = useState(null)

  // Modal add/edit
  const [modal, setModal]       = useState(null) // null | 'add' | 'edit'
  const [form, setForm]         = useState(EMPTY_FORM)
  const [formErrs, setFormErrs] = useState({})
  const [editId, setEditId]     = useState(null)
  const [saving, setSaving]     = useState(false)

  // Delete confirm
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // Create order
  const [orderingFor, setOrderingFor] = useState(null)
  const [orderModal, setOrderModal]   = useState(null) // { table, initialOrder }

  function notify(type, message) {
    setNotification({ type, message })
    setTimeout(() => setNotification(null), 4000)
  }

  const fetchTables = useCallback(() => {
    if (!contextToken) { navigate('/restaurants'); return }
    setLoading(true)
    fetch(`http://localhost:8080/api/${restaurantId}/table`, {
      headers: { Authorization: `Bearer ${contextToken}` },
    })
      .then((r) => r.json())
      .then((d) => setTables(Array.isArray(d) ? d : (d.result ?? [])))
      .catch(() => notify('error', 'Không thể tải danh sách bàn.'))
      .finally(() => setLoading(false))
  }, [restaurantId, contextToken, navigate])

  useEffect(() => { fetchTables() }, [fetchTables])

  // ── Modal helpers ──
  function openAdd() { setForm(EMPTY_FORM); setFormErrs({}); setEditId(null); setModal('add') }
  function openEdit(t) {
    setForm({ tableNumber: t.tableNumber, capacity: String(t.capacity), status: t.status })
    setFormErrs({}); setEditId(t.id); setModal('edit')
  }
  function closeModal() { setModal(null); setForm(EMPTY_FORM); setEditId(null); setFormErrs({}) }

  function handleFormChange(e) {
    const { name, value } = e.target
    setForm((p) => ({ ...p, [name]: value }))
    if (formErrs[name]) {
      setFormErrs((p) => ({ ...p, [name]: validateForm({ ...form, [name]: value })[name] }))
    }
  }

  async function handleSave(e) {
    e.preventDefault()
    const errs = validateForm(form)
    setFormErrs(errs)
    if (Object.keys(errs).length) return

    setSaving(true)
    try {
      const body = {
        tableNumber: form.tableNumber.trim(),
        capacity: Number(form.capacity),
        ...(modal === 'edit' && { status: form.status }),
      }
      const url = modal === 'add'
        ? `http://localhost:8080/api/${restaurantId}/table`
        : `http://localhost:8080/api/${restaurantId}/table/${editId}`
      const res = await fetch(url, {
        method: modal === 'add' ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${contextToken}` },
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { notify('error', data.message || 'Thao tác thất bại.'); return }

      // Cập nhật local state ngay bằng response trả về
      const updatedTable = data.result ?? data
      if (modal === 'edit' && updatedTable?.id) {
        setTables((prev) => prev.map((t) => t.id === updatedTable.id ? updatedTable : t))
      }

      notify('success', modal === 'add' ? 'Thêm bàn thành công!' : 'Cập nhật bàn thành công!')
      closeModal()
      fetchTables()
    } catch { notify('error', 'Không thể kết nối đến máy chủ.') }
    finally { setSaving(false) }
  }

  async function handleDelete() {
    if (!toDelete) return
    setDeleting(true)
    try {
      const res = await fetch(`http://localhost:8080/api/${restaurantId}/table/${toDelete.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${contextToken}` },
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        notify('error', data.message || 'Xóa bàn thất bại.')
        return
      }
      notify('success', `Đã xóa bàn ${toDelete.tableNumber}.`)
      setToDelete(null)
      fetchTables()
    } catch { notify('error', 'Không thể kết nối đến máy chủ.') }
    finally { setDeleting(false) }
  }

  async function handleCreateOrder(tableId, table) {
    setOrderingFor(tableId)
    try {
      const res = await fetch(`http://localhost:8080/api/${restaurantId}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${contextToken}` },
        body: JSON.stringify({ tableId }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { notify('error', data.message || 'Tạo đơn thất bại.'); return }
      const newOrder = data.result ?? data
      fetchTables()
      setOrderModal({ table, initialOrder: newOrder })
    } catch { notify('error', 'Không thể kết nối đến máy chủ.') }
    finally { setOrderingFor(null) }
  }

  function handleViewOrder(table) {
    setOrderModal({ table, initialOrder: null })
  }

  return (
    <div className="bg-background text-on-background min-h-screen">
      <RestaurantSidebar
        restaurantName={restaurantName}
        restaurantId={restaurantId}
        activeKey="tables"
        role={role}
      />

      <div className="pl-64">
        {/* ── Header ── */}
        <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-100 shadow-[0px_4px_20px_rgba(0,0,0,0.05)]">
          <div className="flex justify-between items-center px-6 py-3">
            <h2 className="text-xl font-extrabold tracking-tight text-teal-900">RestManager</h2>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3">
                <button className="relative p-2 text-slate-500 hover:bg-teal-50 rounded-full transition-colors active:scale-95">
                  <span className="material-symbols-outlined">notifications</span>
                  <span className="absolute top-2 right-2 w-2 h-2 bg-secondary-container rounded-full border-2 border-white" />
                </button>
                <button className="p-2 text-slate-500 hover:bg-teal-50 rounded-full transition-colors active:scale-95">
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

        {/* ── Main ── */}
        <main className="p-8">
          {/* Page title */}
          <div className="flex items-start justify-between mb-8">
            <div>
              <h1 className="text-headline-xl font-headline-xl text-primary mb-1">Quản lý bàn ăn</h1>
              <p className="text-body-lg text-slate-500">
                {loading ? 'Đang tải...' : `${tables.length} bàn · ${restaurantName}`}
              </p>
            </div>
            {isAdmin && (
              <button
                onClick={openAdd}
                className="flex items-center gap-2 px-5 py-3 bg-primary text-on-primary rounded-xl font-bold hover:bg-primary-container hover:text-on-primary-container transition-all active:scale-95 shadow"
              >
                <span className="material-symbols-outlined">add</span>
                Thêm bàn
              </button>
            )}
          </div>

          {notification && <div className="mb-6"><Notification notification={notification} /></div>}

          {/* ── Content ── */}
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden animate-pulse">
                  <div className="h-1.5 bg-slate-200" />
                  <div className="p-4 space-y-3">
                    <div className="flex justify-between">
                      <div className="h-4 bg-slate-200 rounded-full w-16" />
                      <div className="h-4 bg-slate-100 rounded-full w-10" />
                    </div>
                    <div className="h-12 bg-slate-200 rounded w-1/2 mx-auto mt-4" />
                    <div className="h-9 bg-slate-100 rounded-lg mt-4" />
                    <div className="flex gap-2">
                      <div className="h-8 bg-slate-100 rounded-lg flex-1" />
                      <div className="h-8 bg-slate-100 rounded-lg flex-1" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : tables.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-28 text-center">
              <div className="w-20 h-20 rounded-full bg-surface-container flex items-center justify-center mb-5">
                <span className="material-symbols-outlined text-5xl text-outline">table_bar</span>
              </div>
              <h3 className="font-headline-lg text-headline-lg text-on-surface mb-2">Chưa có bàn nào</h3>
              <p className="font-body-md text-body-md text-on-surface-variant max-w-xs mb-6">
                {isAdmin ? 'Thêm bàn đầu tiên để bắt đầu nhận đơn hàng.' : 'Nhà hàng chưa thiết lập bàn ăn.'}
              </p>
              {isAdmin && (
                <button
                  onClick={openAdd}
                  className="flex items-center gap-2 px-6 py-3 bg-primary text-on-primary rounded-full font-bold hover:bg-primary-container hover:text-on-primary-container transition-all"
                >
                  <span className="material-symbols-outlined">add</span>
                  Thêm bàn đầu tiên
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {tables.map((table) => {
                const st = STATUS_CFG[table.status] ?? DEFAULT_STATUS
                const isOrdering = orderingFor === table.id
                return (
                  <div key={table.id} className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden hover:shadow-md transition-all group">
                    <div className={`h-1.5 w-full ${st.bar}`} />
                    <div className="p-4">
                      {/* Status + capacity */}
                      <div className="flex items-center justify-between mb-2">
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${st.badge}`}>
                          {st.label}
                        </span>
                        <span className="flex items-center gap-0.5 text-slate-400 text-xs">
                          <span className="material-symbols-outlined text-[14px]">group</span>
                          {table.capacity}
                        </span>
                      </div>

                      {/* Table number */}
                      <div className="text-center py-5">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">Bàn số</p>
                        <p className="text-4xl font-black text-teal-800 leading-none">{table.tableNumber}</p>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-col gap-2">
                        {table.status === 'OCCUPIED' ? (
                          <button
                            onClick={() => handleViewOrder(table)}
                            className="w-full py-2 bg-amber-400 text-white rounded-lg font-bold text-sm flex items-center justify-center gap-1.5 hover:bg-amber-500 transition-colors"
                          >
                            <span className="material-symbols-outlined text-[16px]">receipt_long</span>
                            Xem đơn
                          </button>
                        ) : (
                          <button
                            onClick={() => handleCreateOrder(table.id, table)}
                            disabled={isOrdering}
                            className="w-full py-2 bg-secondary-container text-on-secondary-container rounded-lg font-bold text-sm flex items-center justify-center gap-1.5 hover:bg-secondary-fixed-dim transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            {isOrdering ? <Spinner /> : <span className="material-symbols-outlined text-[16px]">add_shopping_cart</span>}
                            {isOrdering ? 'Đang tạo...' : 'Tạo đơn'}
                          </button>
                        )}

                        {isAdmin && (
                          <div className="flex gap-2">
                            <button
                              onClick={() => openEdit(table)}
                              title="Chỉnh sửa"
                              className="flex-1 py-2 border border-slate-200 rounded-lg text-slate-500 hover:bg-teal-50 hover:text-teal-700 hover:border-teal-200 transition-colors flex items-center justify-center gap-1"
                            >
                              <span className="material-symbols-outlined text-[16px]">edit</span>
                              <span className="text-xs font-semibold">Sửa</span>
                            </button>
                            <button
                              onClick={() => setToDelete(table)}
                              title="Xóa bàn"
                              className="flex-1 py-2 border border-slate-200 rounded-lg text-slate-500 hover:bg-red-50 hover:text-error hover:border-red-200 transition-colors flex items-center justify-center gap-1"
                            >
                              <span className="material-symbols-outlined text-[16px]">delete</span>
                              <span className="text-xs font-semibold">Xóa</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </main>
      </div>

      {/* ── Order Modal ── */}
      {orderModal && (
        <OrderModal
          restaurantId={restaurantId}
          contextToken={contextToken}
          table={orderModal.table}
          initialOrder={orderModal.initialOrder}
          onClose={() => { setOrderModal(null); fetchTables() }}
          onUpdate={fetchTables}
        />
      )}

      {/* ── Add / Edit Modal ── */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={closeModal} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-slate-50/60">
              <div>
                <h3 className="font-headline-lg text-headline-lg text-primary">
                  {modal === 'add' ? 'Thêm bàn mới' : 'Chỉnh sửa bàn'}
                </h3>
                <p className="font-body-md text-slate-500 text-sm mt-0.5">
                  {modal === 'add' ? 'Nhập thông tin cho bàn mới' : `Đang chỉnh sửa bàn ${form.tableNumber}`}
                </p>
              </div>
              <button
                onClick={closeModal}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form className="p-6 space-y-5" onSubmit={handleSave} noValidate>
              {/* tableNumber */}
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1.5" htmlFor="tableNumber">
                  Số / Tên bàn <span className="text-error">*</span>
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">table_bar</span>
                  <input
                    id="tableNumber"
                    name="tableNumber"
                    type="text"
                    value={form.tableNumber}
                    onChange={handleFormChange}
                    onBlur={() => setFormErrs((p) => ({ ...p, tableNumber: validateForm(form).tableNumber }))}
                    placeholder="VD: 01, A1, VIP-01..."
                    className={`w-full pl-10 pr-4 py-3 bg-slate-50 border rounded-lg font-body-md text-on-background focus:outline-none focus:bg-white focus:ring-1 transition-all ${
                      formErrs.tableNumber ? 'border-error focus:ring-error' : 'border-transparent focus:border-primary focus:ring-primary'
                    }`}
                  />
                </div>
                {formErrs.tableNumber && (
                  <p className="mt-1 text-[11px] font-bold text-error flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px]">error</span>
                    {formErrs.tableNumber}
                  </p>
                )}
              </div>

              {/* capacity */}
              <div>
                <label className="block font-label-md text-label-md text-on-surface-variant mb-1.5" htmlFor="capacity">
                  Sức chứa (số người) <span className="text-error">*</span>
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">group</span>
                  <input
                    id="capacity"
                    name="capacity"
                    type="number"
                    min="1"
                    value={form.capacity}
                    onChange={handleFormChange}
                    onBlur={() => setFormErrs((p) => ({ ...p, capacity: validateForm(form).capacity }))}
                    placeholder="Số người tối đa"
                    className={`w-full pl-10 pr-4 py-3 bg-slate-50 border rounded-lg font-body-md text-on-background focus:outline-none focus:bg-white focus:ring-1 transition-all ${
                      formErrs.capacity ? 'border-error focus:ring-error' : 'border-transparent focus:border-primary focus:ring-primary'
                    }`}
                  />
                </div>
                {formErrs.capacity && (
                  <p className="mt-1 text-[11px] font-bold text-error flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px]">error</span>
                    {formErrs.capacity}
                  </p>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-3 bg-secondary-container text-on-secondary-container font-bold rounded-full hover:bg-secondary-fixed-dim transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {saving ? <Spinner /> : (
                    <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                      {modal === 'add' ? 'add_circle' : 'save'}
                    </span>
                  )}
                  {saving ? 'Đang lưu...' : (modal === 'add' ? 'Thêm bàn' : 'Lưu thay đổi')}
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-6 py-3 font-bold text-slate-600 border border-slate-200 rounded-full hover:bg-slate-50 transition-colors"
                >
                  Hủy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Delete Confirm ── */}
      {toDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => !deleting && setToDelete(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 text-center">
            <div className="w-14 h-14 rounded-full bg-error-container flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-error text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                delete_forever
              </span>
            </div>
            <h3 className="font-headline-md text-headline-md text-on-surface mb-2">
              Xóa bàn {toDelete.tableNumber}?
            </h3>
            <p className="font-body-md text-body-md text-slate-500 mb-6">
              Hành động này không thể hoàn tác. Tất cả dữ liệu liên quan đến bàn này sẽ bị xóa vĩnh viễn.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setToDelete(null)}
                disabled={deleting}
                className="flex-1 py-3 border border-slate-200 rounded-full font-bold text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-60"
              >
                Hủy
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 py-3 bg-error text-on-error rounded-full font-bold hover:opacity-90 transition-opacity flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {deleting ? <Spinner /> : null}
                {deleting ? 'Đang xóa...' : 'Xác nhận xóa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
