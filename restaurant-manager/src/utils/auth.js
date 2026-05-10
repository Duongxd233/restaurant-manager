import { API_URL } from '../config'
const ALL_KEYS = [
  'accessToken',
  'username',
  'contextToken',
  'currentRestaurantId',
  'currentRestaurantName',
  'currentRole',
]

export async function performLogout(navigate) {
  const token = localStorage.getItem('accessToken')
  try {
    if (token) {
      await fetch(`${API_URL}/api/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
    }
  } catch {
    // Bỏ qua lỗi mạng — vẫn xóa token và chuyển hướng
  } finally {
    ALL_KEYS.forEach((k) => localStorage.removeItem(k))
    navigate('/login')
  }
}
