import { API_URL } from '../config'
import { useCallback, useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import RestaurantSidebar from '../components/RestaurantSidebar'
import Notification from '../components/Notification'

// ─── config ──────────────────────────────────────────────────
const ROLE_CFG = {
  ADMIN: { label: 'Quản trị',  bg: 'bg-teal-50',  text: 'text-teal-700',  border: 'border-teal-200',  avatar: 'bg-teal-600 text-white' },
  STAFF: { label: 'Nhân viên', bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-200', avatar: 'bg-slate-300 text-slate-700' },
}

const STATUS_CFG = {
  ACTIVE:    { label: 'Hoạt động',  bg: 'bg-emerald-50', text: 'text-emerald-700' },
  INACTIVE:  { label: 'Ngừng HĐ',  bg: 'bg-slate-100',  text: 'text-slate-500' },
  PENDING:   { label: 'Chờ duyệt', bg: 'bg-amber-50',   text: 'text-amber-700' },
  SUSPENDED: { label: 'Tạm khóa',  bg: 'bg-red-50',     text: 'text-error' },
}
const DEFAULT_STATUS = { label: 'Không rõ', bg: 'bg-slate-100', text: 'text-slate-500' }

function Spinner({ cls = 'h-4 w-4' }) {
  return (
    <svg className={`animate-spin ${cls}`} viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
    </svg>
  )
}

function getInitials(name) {
  if (!name) return '?'
  return name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
}

// ─── member card ─────────────────────────────────────────────
function MemberCard({ member, isAdmin, currentUsername, onChangeRole, onKick }) {
  const rc = ROLE_CFG[member.role] ?? ROLE_CFG.STAFF
  const sc = STATUS_CFG[member.status] ?? DEFAULT_STATUS
  const isSelf    = member.username === currentUsername
  const canEdit   = isAdmin && !member.isOwner
  const canKick   = isAdmin && !member.isOwner && !isSelf

  return (
    <div className={`bg-white rounded-xl border shadow-sm overflow-hidden hover:shadow-md transition-all ${member.isOwner ? 'border-secondary-fixed' : 'border-slate-100'}`}>
      {/* Top accent bar */}
      <div className={`h-1.5 w-full ${member.isOwner ? 'bg-secondary-container' : member.role === 'ADMIN' ? 'bg-teal-500' : 'bg-slate-200'}`} />

      <div className="p-5">
        {/* Avatar + badges */}
        <div className="flex flex-col items-center mb-4">
          <div className={`w-16 h-16 rounded-full flex items-center justify-center text-xl font-black mb-3 relative ${rc.avatar}`}>
            {getInitials(member.fullName)}
            {member.isOwner && (
              <div className="absolute -top-1 -right-1 w-6 h-6 bg-secondary-container rounded-full flex items-center justify-center border-2 border-white">
                <span className="material-symbols-outlined text-[14px] text-on-secondary-container" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
              </div>
            )}
            {isSelf && !member.isOwner && (
              <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-primary rounded-full flex items-center justify-center border-2 border-white">
                <span className="material-symbols-outlined text-[11px] text-on-primary" style={{ fontVariationSettings: "'FILL' 1" }}>person</span>
              </div>
            )}
          </div>

          {/* Name */}
          <h3 className="font-bold text-slate-800 text-sm text-center leading-snug">{member.fullName || '—'}</h3>
          <p className="text-xs text-slate-400 mt-0.5">@{member.username}</p>

          {/* Badges */}
          <div className="flex flex-wrap justify-center gap-1.5 mt-2">
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${rc.bg} ${rc.text}`}>{rc.label}</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${sc.bg} ${sc.text}`}>{sc.label}</span>
            {member.isOwner && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-container">Chủ sở hữu</span>
            )}
            {isSelf && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary-fixed text-primary">Bạn</span>
            )}
          </div>
        </div>

        {/* Actions (admin only, not for owner) */}
        {(canEdit || canKick) && (
          <div className="flex gap-2 pt-3 border-t border-slate-50 mt-1">
            {canEdit && (
              <button
                onClick={() => onChangeRole(member)}
                className="flex-1 py-2 text-xs font-bold border border-slate-200 rounded-lg text-slate-600 hover:bg-teal-50 hover:text-teal-700 hover:border-teal-200 transition-colors flex items-center justify-center gap-1"
              >
                <span className="material-symbols-outlined text-[14px]">manage_accounts</span>
                Vai trò
              </button>
            )}
            {canKick && (
              <button
                onClick={() => onKick(member)}
                className="flex-1 py-2 text-xs font-bold border border-slate-200 rounded-lg text-slate-600 hover:bg-red-50 hover:text-error hover:border-red-200 transition-colors flex items-center justify-center gap-1"
              >
                <span className="material-symbols-outlined text-[14px]">person_remove</span>
                Xóa
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── section ─────────────────────────────────────────────────
function MemberSection({ title, count, icon, members, isAdmin, currentUsername, onChangeRole, onKick }) {
  if (members.length === 0) return null
  return (
    <section>
      <div className="flex items-center gap-3 mb-4">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-slate-400">{icon}</span>
          <h2 className="font-bold text-sm text-slate-600 uppercase tracking-wider">{title}</h2>
        </div>
        <span className="text-[11px] font-black bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">{count}</span>
        <div className="flex-1 h-px bg-slate-200" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {members.map((m) => (
          <MemberCard
            key={m.membershipId}
            member={m}
            isAdmin={isAdmin}
            currentUsername={currentUsername}
            onChangeRole={onChangeRole}
            onKick={onKick}
          />
        ))}
      </div>
    </section>
  )
}

// ─── main page ──────────────────────────────────────────────
export default function StaffPage() {
  const { restaurantId } = useParams()
  const navigate = useNavigate()

  const contextToken   = localStorage.getItem('contextToken')
  const restaurantName = localStorage.getItem('currentRestaurantName') || 'Nhà hàng'
  const role           = localStorage.getItem('currentRole') || ''
  const username       = localStorage.getItem('username') || ''
  const isAdmin        = role === 'ADMIN'

  const [members, setMembers]           = useState([])
  const [loading, setLoading]           = useState(true)
  const [notification, setNotification] = useState(null)

  // Role change
  const [roleModal, setRoleModal]   = useState(null) // { member, selectedRole }
  const [savingRole, setSavingRole] = useState(false)

  // Kick
  const [kickModal, setKickModal] = useState(null) // member
  const [kicking, setKicking]     = useState(false)

  function notify(type, message) {
    setNotification({ type, message })
    setTimeout(() => setNotification(null), 4000)
  }

  const fetchMembers = useCallback(() => {
    if (!contextToken) { navigate('/restaurants'); return }
    setLoading(true)
    fetch(`${API_URL}/api/${restaurantId}/members`, {
      headers: { Authorization: `Bearer ${contextToken}` },
    })
      .then((r) => r.json())
      .then((d) => setMembers(Array.isArray(d) ? d : (d.result ?? [])))
      .catch(() => notify('error', 'Không thể tải danh sách nhân viên.'))
      .finally(() => setLoading(false))
  }, [restaurantId, contextToken, navigate])

  useEffect(() => { fetchMembers() }, [fetchMembers])

  function openRoleModal(member) {
    setRoleModal({ member, selectedRole: member.role })
  }

  async function handleUpdateRole() {
    if (!roleModal) return
    if (roleModal.selectedRole === roleModal.member.role) { setRoleModal(null); return }
    setSavingRole(true)
    try {
      const res = await fetch(
        `${API_URL}/api/${restaurantId}/members/${roleModal.member.userId}/role`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${contextToken}` },
          body: JSON.stringify({ role: roleModal.selectedRole }),
        }
      )
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { notify('error', data.message || 'Cập nhật vai trò thất bại.'); return }
      notify('success', `Đã cập nhật vai trò của ${roleModal.member.fullName || roleModal.member.username}.`)
      setRoleModal(null)
      fetchMembers()
    } catch { notify('error', 'Không thể kết nối đến máy chủ.') }
    finally { setSavingRole(false) }
  }

  async function handleKick() {
    if (!kickModal) return
    setKicking(true)
    try {
      const res = await fetch(
        `${API_URL}/api/${restaurantId}/members/${kickModal.userId}`,
        { method: 'DELETE', headers: { Authorization: `Bearer ${contextToken}` } }
      )
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        notify('error', data.message || 'Không thể xóa thành viên.')
        return
      }
      notify('success', `Đã xóa ${kickModal.fullName || kickModal.username} khỏi nhà hàng.`)
      setKickModal(null)
      fetchMembers()
    } catch { notify('error', 'Không thể kết nối đến máy chủ.') }
    finally { setKicking(false) }
  }

  const owners = members.filter((m) => m.isOwner)
  const admins = members.filter((m) => m.role === 'ADMIN' && !m.isOwner)
  const staff  = members.filter((m) => m.role === 'STAFF')

  // ─────────────────────────────────────────────────────────
  return (
    <div className="bg-background text-on-background min-h-screen">
      <RestaurantSidebar restaurantName={restaurantName} restaurantId={restaurantId} activeKey="staff" role={role} />

      <div className="pl-64">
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

        {/* Main */}
        <main className="p-8">
          {/* Title */}
          <div className="flex items-start justify-between mb-8">
            <div>
              <h1 className="text-headline-xl font-headline-xl text-primary mb-1">Nhân viên</h1>
              <p className="text-body-lg text-slate-500">
                {loading ? 'Đang tải...' : `${members.length} thành viên · ${restaurantName}`}
              </p>
            </div>
          </div>

          {notification && <div className="mb-6"><Notification notification={notification} /></div>}

          {/* Content */}
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden animate-pulse">
                  <div className="h-1.5 bg-slate-200" />
                  <div className="p-5 flex flex-col items-center gap-3">
                    <div className="w-16 h-16 bg-slate-200 rounded-full" />
                    <div className="h-4 bg-slate-200 rounded w-3/4" />
                    <div className="h-3 bg-slate-100 rounded w-1/2" />
                    <div className="flex gap-1">
                      <div className="h-5 bg-slate-100 rounded-full w-16" />
                      <div className="h-5 bg-slate-100 rounded-full w-14" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : members.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-28 text-center">
              <div className="w-20 h-20 rounded-full bg-surface-container flex items-center justify-center mb-5">
                <span className="material-symbols-outlined text-5xl text-outline">groups</span>
              </div>
              <h3 className="font-headline-lg text-headline-lg text-on-surface mb-2">Chưa có nhân viên</h3>
              <p className="font-body-md text-body-md text-on-surface-variant max-w-xs">
                Mời nhân viên tham gia nhà hàng bằng mã mời.
              </p>
            </div>
          ) : (
            <div className="space-y-10">
              <MemberSection
                title="Chủ sở hữu" icon="star" count={owners.length}
                members={owners} isAdmin={isAdmin} currentUsername={username}
                onChangeRole={openRoleModal} onKick={setKickModal}
              />
              <MemberSection
                title="Quản trị viên" icon="admin_panel_settings" count={admins.length}
                members={admins} isAdmin={isAdmin} currentUsername={username}
                onChangeRole={openRoleModal} onKick={setKickModal}
              />
              <MemberSection
                title="Nhân viên" icon="badge" count={staff.length}
                members={staff} isAdmin={isAdmin} currentUsername={username}
                onChangeRole={openRoleModal} onKick={setKickModal}
              />
            </div>
          )}
        </main>
      </div>

      {/* ── Role Change Modal ── */}
      {roleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => !savingRole && setRoleModal(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-slate-50/60">
              <div>
                <h3 className="font-headline-lg text-headline-lg text-primary">Thay đổi vai trò</h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  {roleModal.member.fullName || roleModal.member.username}
                </p>
              </div>
              <button onClick={() => setRoleModal(null)} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="p-6 space-y-3">
              {['ADMIN', 'STAFF'].map((r) => {
                const rc = ROLE_CFG[r]
                const selected = roleModal.selectedRole === r
                return (
                  <label key={r}
                    className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                      selected ? 'border-teal-500 bg-teal-50' : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <input type="radio" name="role" value={r} checked={selected}
                      onChange={() => setRoleModal((p) => ({ ...p, selectedRole: r }))}
                      className="sr-only"
                    />
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-sm flex-shrink-0 ${rc.avatar}`}>
                      {r === 'ADMIN' ? 'A' : 'S'}
                    </div>
                    <div className="flex-1">
                      <p className={`font-bold text-sm ${selected ? 'text-teal-700' : 'text-slate-700'}`}>{rc.label}</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {r === 'ADMIN' ? 'Có thể quản lý nhân viên, menu và đơn hàng' : 'Có thể xem và xử lý đơn hàng'}
                      </p>
                    </div>
                    {selected && (
                      <span className="material-symbols-outlined text-teal-500 flex-shrink-0" style={{ fontVariationSettings: "'FILL' 1" }}>
                        check_circle
                      </span>
                    )}
                  </label>
                )
              })}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleUpdateRole}
                  disabled={savingRole || roleModal.selectedRole === roleModal.member.role}
                  className="flex-1 py-3 bg-secondary-container text-on-secondary-container font-bold rounded-full hover:bg-secondary-fixed-dim transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {savingRole ? <Spinner /> : <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>save</span>}
                  {savingRole ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
                <button
                  onClick={() => setRoleModal(null)}
                  className="px-6 py-3 font-bold text-slate-600 border border-slate-200 rounded-full hover:bg-slate-50 transition-colors"
                >
                  Hủy
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Kick Confirm Modal ── */}
      {kickModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => !kicking && setKickModal(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 text-center">
            <div className="w-14 h-14 rounded-full bg-error-container flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-error text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                person_remove
              </span>
            </div>
            <h3 className="font-headline-md text-headline-md text-on-surface mb-2">
              Xóa {kickModal.fullName || kickModal.username}?
            </h3>
            <p className="font-body-md text-body-md text-slate-500 mb-1">
              Thành viên sẽ bị xóa khỏi <strong>{restaurantName}</strong> và mất quyền truy cập ngay lập tức.
            </p>
            <p className="text-xs text-slate-400 mb-6">Hành động này không thể hoàn tác.</p>
            <div className="flex gap-3">
              <button
                onClick={() => setKickModal(null)}
                disabled={kicking}
                className="flex-1 py-3 border border-slate-200 rounded-full font-bold text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-60"
              >
                Hủy
              </button>
              <button
                onClick={handleKick}
                disabled={kicking}
                className="flex-1 py-3 bg-error text-on-error rounded-full font-bold hover:opacity-90 transition-opacity flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {kicking ? <Spinner /> : null}
                {kicking ? 'Đang xóa...' : 'Xác nhận xóa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
