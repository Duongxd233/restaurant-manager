import { API_URL } from '../config'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const HERO_IMAGE =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCH7Oz6rVno8V8iMhvaEPd1aF-h9JZJ1Rx1qrSN0C6694Ij-ILmWgGIWjW57SWIFbCAoxpmaVDfSnXXCF6iw0G8xUgc9nNwXS5kUkfZT_xkPmKEtSQYAYK2LcKRs0KhomYgNl3jDI9KTBxYs2IhxzoMBCNND609JUCrZXxsgyPTENJFfYyQADjpIuD6HgkQS7-5LaUa8UV_ituVKYWNeRSzRFNVUYoqKa8mu64Kauvd6Su7dcmAQ60JmVFfxdn0ECJfDO5OLKNjuas'

const RULES = {
  fullName: (v) => {
    if (!v.trim()) return 'Vui lòng nhập họ và tên'
    if (v.trim().length < 2) return 'Họ và tên phải có ít nhất 2 ký tự'
    return null
  },
  email: (v) => {
    if (!v.trim()) return 'Vui lòng nhập email'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Email không hợp lệ'
    return null
  },
  phone: (v) => {
    if (!v.trim()) return 'Vui lòng nhập số điện thoại'
    if (!/^(0|\+84)[0-9]{9}$/.test(v.replace(/\s/g, ''))) return 'Số điện thoại không hợp lệ'
    return null
  },
  username: (v) => {
    if (!v.trim()) return 'Vui lòng nhập tên đăng nhập'
    if (v.length < 4) return 'Tối thiểu 4 ký tự'
    if (!/^[a-zA-Z0-9_]+$/.test(v)) return 'Chỉ được dùng chữ, số và dấu _'
    return null
  },
  password: (v) => {
    if (!v) return 'Vui lòng nhập mật khẩu'
    if (v.length < 6) return 'Mật khẩu phải có ít nhất 6 ký tự'
    return null
  },
}

const INITIAL = { fullName: '', email: '', phone: '', username: '', password: '' }

export default function RegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState(INITIAL)
  const [errors, setErrors] = useState({})
  const [terms, setTerms] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: RULES[name](value) }))
    }
  }

  function validate() {
    const next = {}
    for (const field of Object.keys(RULES)) {
      const err = RULES[field](form[field])
      if (err) next[field] = err
    }
    if (!terms) next.terms = 'Bạn cần đồng ý với điều khoản để tiếp tục'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)
    setServerError('')
    try {
      const res = await fetch(`${API_URL}/user`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: form.username,
          password: form.password,
          fullName: form.fullName,
          email: form.email,
          phone: form.phone.replace(/\s/g, ''),
        }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setServerError(data.message || 'Đăng ký thất bại. Vui lòng thử lại.')
        return
      }

      // Auto-login sau khi đăng ký thành công
      const loginRes = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: form.username, password: form.password }),
      })
      const loginData = await loginRes.json()
      const token =
        loginData.result?.accessToken ??
        loginData.result?.token ??
        loginData.accessToken ??
        loginData.token

      if (token) {
        localStorage.setItem('accessToken', token)
        localStorage.setItem('username', form.username)
      }

      navigate('/get-started')
    } catch {
      setServerError('Không thể kết nối đến máy chủ. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  const field = (name, label, type, placeholder, icon, extra) => (
    <div>
      <label className="block font-label-md text-label-md text-on-surface mb-1" htmlFor={name}>
        {label}
      </label>
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <span className="material-symbols-outlined text-outline">{icon}</span>
        </div>
        <input
          id={name}
          name={name}
          type={type}
          value={form[name]}
          onChange={handleChange}
          onBlur={() => setErrors((prev) => ({ ...prev, [name]: RULES[name](form[name]) }))}
          placeholder={placeholder}
          className={`block w-full pl-10 ${extra ? 'pr-10' : 'pr-3'} py-3 bg-surface-container-lowest border rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-colors placeholder:text-outline-variant ${errors[name] ? 'border-error' : 'border-outline-variant'}`}
        />
        {extra}
      </div>
      {errors[name] && (
        <p className="mt-1 font-label-sm text-label-sm text-error flex items-center gap-1">
          <span className="material-symbols-outlined text-[14px]">error</span>
          {errors[name]}
        </p>
      )}
    </div>
  )

  return (
    <div className="min-h-screen flex w-full">
      {/* Left: Hero image (desktop only) */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-surface-variant overflow-hidden">
        <img
          alt="Premium modern restaurant interior"
          className="absolute inset-0 w-full h-full object-cover"
          src={HERO_IMAGE}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-primary/80 to-transparent" />
        <div className="absolute bottom-12 left-12 right-12">
          <h2 className="font-headline-xl text-headline-xl mb-4 text-white drop-shadow-md">RestManager</h2>
          <p className="font-body-lg text-body-lg text-surface-container-low max-w-md drop-shadow-sm">
            Giải pháp quản lý nhà hàng tối ưu, mang lại hiệu quả vượt trội cho doanh nghiệp của bạn.
          </p>
        </div>
      </div>

      {/* Right: Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 lg:p-24 bg-surface">
        <div className="w-full max-w-md space-y-8">
          {/* Header */}
          <div className="text-center lg:text-left">
            <div className="lg:hidden mb-6 flex justify-center">
              <span className="font-headline-lg text-headline-lg text-primary font-extrabold tracking-tight">
                RestManager
              </span>
            </div>
            <h1 className="font-headline-xl text-headline-xl text-on-surface mb-2">Đăng ký tài khoản</h1>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Bắt đầu quản lý nhà hàng của bạn ngay hôm nay
            </p>
          </div>

          {/* Server error */}
          {serverError && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-error-container text-on-error-container font-body-md text-body-md">
              <span className="material-symbols-outlined text-[18px]">warning</span>
              {serverError}
            </div>
          )}

          <form className="space-y-5" onSubmit={handleSubmit} noValidate>
            {/* Họ và tên */}
            {field('fullName', 'Họ và tên', 'text', 'Nhập họ và tên của bạn', 'badge')}

            {/* Email */}
            {field('email', 'Email', 'email', 'name@company.com', 'mail')}

            {/* Số điện thoại */}
            {field('phone', 'Số điện thoại', 'tel', '0912 345 678', 'call')}

            {/* Username + Password */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {field('username', 'Tên đăng nhập', 'text', 'Username', 'person')}

              {/* Password với toggle */}
              <div>
                <label className="block font-label-md text-label-md text-on-surface mb-1" htmlFor="password">
                  Mật khẩu
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <span className="material-symbols-outlined text-outline">lock</span>
                  </div>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={handleChange}
                    onBlur={() => setErrors((prev) => ({ ...prev, password: RULES.password(form.password) }))}
                    placeholder="••••••••"
                    className={`block w-full pl-10 pr-10 py-3 bg-surface-container-lowest border rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-colors placeholder:text-outline-variant ${errors.password ? 'border-error' : 'border-outline-variant'}`}
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                    <button
                      type="button"
                      aria-label="Toggle password visibility"
                      className="text-outline hover:text-primary focus:outline-none"
                      onClick={() => setShowPassword((v) => !v)}
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        {showPassword ? 'visibility' : 'visibility_off'}
                      </span>
                    </button>
                  </div>
                </div>
                {errors.password && (
                  <p className="mt-1 font-label-sm text-label-sm text-error flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">error</span>
                    {errors.password}
                  </p>
                )}
              </div>
            </div>

            {/* Terms */}
            <div className="flex items-start pt-2">
              <div className="flex items-center h-5">
                <input
                  id="terms"
                  type="checkbox"
                  checked={terms}
                  onChange={(e) => {
                    setTerms(e.target.checked)
                    if (errors.terms) setErrors((prev) => ({ ...prev, terms: null }))
                  }}
                  className="w-4 h-4 text-primary bg-surface-container-lowest border-outline-variant rounded focus:ring-primary"
                />
              </div>
              <div className="ml-3">
                <label className="font-body-md text-body-md text-on-surface-variant" htmlFor="terms">
                  Tôi đồng ý với{' '}
                  <a className="text-primary hover:underline" href="#">Điều khoản dịch vụ</a>
                  {' '}và{' '}
                  <a className="text-primary hover:underline" href="#">Chính sách bảo mật</a>
                </label>
                {errors.terms && (
                  <p className="mt-1 font-label-sm text-label-sm text-error flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">error</span>
                    {errors.terms}
                  </p>
                )}
              </div>
            </div>

            {/* Submit */}
            <div className="pt-4">
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center items-center gap-2 py-3.5 px-4 border border-transparent rounded-full shadow-sm font-label-md text-label-md text-on-secondary-container bg-secondary-container hover:bg-secondary-fixed-dim focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary transition-all duration-200 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading && (
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                )}
                {loading ? 'Đang xử lý...' : 'Đăng ký'}
              </button>
            </div>
          </form>

          {/* Footer link */}
          <div className="text-center">
            <p className="font-body-md text-body-md text-on-surface-variant">
              Đã có tài khoản?{' '}
              <button
                className="font-label-md text-label-md text-primary hover:text-primary-container transition-colors"
                onClick={() => navigate('/login')}
              >
                Đăng nhập
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
