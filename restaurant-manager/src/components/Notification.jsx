export default function Notification({ notification }) {
  if (!notification) return null

  const isSuccess = notification.type === 'success'

  return (
    <div
      className={`flex items-center gap-3 px-4 py-3 rounded-xl font-body-md text-body-md shadow-sm border ${
        isSuccess
          ? 'bg-tertiary-container/10 border-tertiary-container/30 text-on-surface'
          : 'bg-error-container border-error-container text-on-error-container'
      }`}
    >
      <span className={`material-symbols-outlined text-[20px] flex-shrink-0 ${isSuccess ? 'text-tertiary-container' : 'text-error'}`}
        style={{ fontVariationSettings: "'FILL' 1" }}
      >
        {isSuccess ? 'check_circle' : 'error'}
      </span>
      <span>{notification.message}</span>
    </div>
  )
}
