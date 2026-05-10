import { API_URL } from '../config'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const RULES = {
  name: (v) => {
    if (!v.trim()) return 'Vui lòng nhập tên nhà hàng'
    if (v.trim().length < 2) return 'Tên phải có ít nhất 2 ký tự'
    return null
  },
  phone: (v) => {
    if (!v.trim()) return 'Vui lòng nhập số điện thoại'
    if (!/^(0|\+84)[0-9]{9}$/.test(v.replace(/\s/g, '')))
      return 'Số điện thoại không hợp lệ'
    return null
  },
  address: (v) => {
    if (!v.trim()) return 'Vui lòng nhập địa chỉ'
    if (v.trim().length < 5) return 'Địa chỉ quá ngắn'
    return null
  },
}

const INITIAL = { name: '', phone: '', address: '' }

export default function CreateRestaurantPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState(INITIAL)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: RULES[name](value) }))
  }

  function handleBlur(e) {
    const { name, value } = e.target
    setErrors((prev) => ({ ...prev, [name]: RULES[name](value) }))
  }

  function validate() {
    const next = {}
    for (const field of Object.keys(RULES)) {
      const err = RULES[field](form[field])
      if (err) next[field] = err
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!validate()) return

    const token = localStorage.getItem('accessToken')
    if (!token) { navigate('/login'); return }

    setLoading(true)
    setServerError('')
    try {
      const res = await fetch(`${API_URL}/api/restaurants`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: form.name.trim(),
          address: form.address.trim(),
          phone: form.phone.replace(/\s/g, ''),
        }),
      })

      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setServerError(data.message || 'Tạo nhà hàng thất bại. Vui lòng thử lại.')
        return
      }

      navigate('/restaurants')
    } catch {
      setServerError('Không thể kết nối đến máy chủ. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  const inputClass = (field) =>
    `w-full pl-11 pr-4 py-3 bg-slate-50 border rounded-lg transition-all font-body-md text-on-background focus:outline-none focus:bg-white focus:ring-1 ${
      errors[field]
        ? 'border-error focus:ring-error'
        : 'border-transparent focus:border-primary focus:ring-primary'
    }`

  return (
    <div className="bg-background text-on-background min-h-screen">
      {/* Background decorations */}
      <div className="fixed inset-0 -z-10 opacity-30 pointer-events-none">
        <div className="absolute top-1/4 -left-20 w-80 h-80 bg-primary-container rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-secondary-fixed rounded-full blur-3xl" />
      </div>

      {/* Top App Bar */}
      <header className="bg-white border-b border-slate-100 shadow-sm fixed top-0 w-full z-50 flex justify-between items-center px-6 py-3">
        <span className="text-xl font-bold tracking-tight text-teal-800">RestManager</span>
        <div className="flex items-center gap-4">
          <button className="p-2 text-slate-500 hover:bg-slate-50 rounded-full transition-colors">
            <span className="material-symbols-outlined">notifications</span>
          </button>
          <button className="p-2 text-slate-500 hover:bg-slate-50 rounded-full transition-colors">
            <span className="material-symbols-outlined">help</span>
          </button>
          <div className="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center text-on-primary font-bold text-sm">
            {(localStorage.getItem('username') || 'U').charAt(0).toUpperCase()}
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="pt-24 pb-12 px-gutter min-h-screen flex flex-col items-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full max-w-5xl">
          {/* Left: Context panel */}
          <div className="hidden lg:flex lg:col-span-4 flex-col gap-4">
            <div className="bg-primary p-md rounded-xl text-on-primary shadow-lg relative overflow-hidden">
              <div className="relative z-10">
                <h2 className="font-headline-md text-headline-md mb-2">Mở rộng kinh doanh của bạn</h2>
                <p className="font-body-md text-body-md opacity-90 leading-relaxed">
                  RestManager giúp bạn quản lý quy trình vận hành từ nhà bếp đến bàn ăn một cách tối ưu nhất.
                </p>
              </div>
              <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-3xl" />
            </div>

            <div className="bg-white border border-slate-100 p-md rounded-xl shadow-sm">
              <h3 className="font-body-lg font-semibold text-primary mb-3">Cần hỗ trợ?</h3>
              <ul className="space-y-3">
                <li className="flex gap-3">
                  <span
                    className="material-symbols-outlined text-secondary-container text-[20px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    verified_user
                  </span>
                  <div>
                    <p className="font-label-md text-on-background">Bảo mật dữ liệu</p>
                    <p className="font-body-md text-slate-500 text-xs">Thông tin của bạn luôn được mã hóa.</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span
                    className="material-symbols-outlined text-secondary-container text-[20px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    support_agent
                  </span>
                  <div>
                    <p className="font-label-md text-on-background">Hỗ trợ 24/7</p>
                    <p className="font-body-md text-slate-500 text-xs">Luôn có nhân viên sẵn sàng giúp đỡ.</p>
                  </div>
                </li>
              </ul>
            </div>
          </div>

          {/* Right: Form */}
          <div className="lg:col-span-8">
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              {/* Form header */}
              <div className="px-md py-md border-b border-slate-100 bg-slate-50/50">
                <h1 className="font-headline-lg text-headline-lg text-primary">Tạo không gian mới</h1>
                <p className="font-body-md text-slate-500 mt-1">
                  Bắt đầu bằng cách điền các thông tin cơ bản về nhà hàng của bạn.
                </p>
              </div>

              <form className="px-md py-md space-y-8" onSubmit={handleSubmit} noValidate>
                {/* Server error */}
                {serverError && (
                  <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-error-container text-on-error-container font-body-md text-body-md">
                    <span className="material-symbols-outlined text-[18px]">warning</span>
                    {serverError}
                  </div>
                )}

                {/* Tên nhà hàng */}
                <div className="space-y-2">
                  <label className="font-label-md text-label-md text-on-surface-variant flex items-center gap-1" htmlFor="name">
                    Tên nhà hàng <span className="text-error">*</span>
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">restaurant</span>
                    <input
                      id="name"
                      name="name"
                      type="text"
                      value={form.name}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="Ví dụ: Bếp Nhà Ta"
                      className={inputClass('name')}
                    />
                  </div>
                  {errors.name && <FieldError msg={errors.name} />}
                </div>

                {/* Số điện thoại */}
                <div className="space-y-2">
                  <label className="font-label-md text-label-md text-on-surface-variant flex items-center gap-1" htmlFor="phone">
                    Số điện thoại <span className="text-error">*</span>
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">call</span>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      value={form.phone}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="090 1234 567"
                      className={inputClass('phone')}
                    />
                  </div>
                  {errors.phone && <FieldError msg={errors.phone} />}
                </div>

                {/* Địa chỉ */}
                <div className="space-y-2">
                  <label className="font-label-md text-label-md text-on-surface-variant flex items-center gap-1" htmlFor="address">
                    Địa chỉ <span className="text-error">*</span>
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-3 text-slate-400 text-[20px]">location_on</span>
                    <textarea
                      id="address"
                      name="address"
                      value={form.address}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="Số nhà, tên đường, phường/xã, quận/huyện..."
                      rows={3}
                      className={`${inputClass('address')} resize-none`}
                    />
                  </div>
                  {errors.address && <FieldError msg={errors.address} />}
                </div>

                {/* Actions */}
                <div className="pt-4 flex flex-col sm:flex-row gap-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 bg-secondary-container text-on-secondary-container font-label-md text-label-md py-4 px-6 rounded-full shadow hover:brightness-95 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                      </svg>
                    ) : (
                      <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                        add_circle
                      </span>
                    )}
                    {loading ? 'Đang tạo...' : 'Tạo không gian'}
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="px-6 py-4 font-label-md text-label-md text-slate-600 border border-slate-200 rounded-full hover:bg-slate-50 transition-colors"
                  >
                    Hủy bỏ
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <div className="mt-xl text-center">
          <p className="font-body-md text-slate-400">© 2024 RestManager Hospitality Suite. All rights reserved.</p>
        </div>
      </main>
    </div>
  )
}

function FieldError({ msg }) {
  return (
    <p className="font-label-sm text-label-sm text-error flex items-center gap-1">
      <span className="material-symbols-outlined text-[14px]">error</span>
      {msg}
    </p>
  )
}
