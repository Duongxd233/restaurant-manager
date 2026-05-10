import { API_URL } from '../config'
import { useState } from 'react'

export function useJoinRestaurant(onSuccess) {
  const [inviteCode, setInviteCode] = useState('')
  const [joining, setJoining] = useState(false)
  const [notification, setNotification] = useState(null) // { type: 'success'|'error', message }

  function showNotification(type, message) {
    setNotification({ type, message })
    setTimeout(() => setNotification(null), 5000)
  }

  async function handleJoin() {
    const code = inviteCode.trim()
    if (!code) {
      showNotification('error', 'Vui lòng nhập mã mời.')
      return
    }

    const token = localStorage.getItem('accessToken')
    if (!token) {
      showNotification('error', 'Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.')
      return
    }

    setJoining(true)
    try {
      const res = await fetch(`${API_URL}/api/restaurants/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ inviteCode: code }),
      })

      const data = await res.json()

      if (!res.ok || data.code !== 0) {
        showNotification('error', data.message || 'Mã mời không hợp lệ hoặc đã hết hạn.')
        return
      }

      setInviteCode('')
      showNotification('success', data.result?.message || 'Tham gia nhà hàng thành công!')
      onSuccess(data.result)
    } catch {
      showNotification('error', 'Không thể kết nối đến máy chủ. Vui lòng thử lại.')
    } finally {
      setJoining(false)
    }
  }

  return { inviteCode, setInviteCode, joining, handleJoin, notification }
}
