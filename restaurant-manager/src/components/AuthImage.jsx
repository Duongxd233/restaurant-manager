import { API_URL } from '../config'
import { useEffect, useState } from 'react'

export default function AuthImage({ fileName, alt, className }) {
  const [url, setUrl] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!fileName) return
    const token = localStorage.getItem('accessToken')
    let objectUrl = null

    fetch(`${API_URL}/media/${fileName}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => {
        if (!r.ok) throw new Error()
        return r.blob()
      })
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob)
        setUrl(objectUrl)
      })
      .catch(() => setFailed(true))

    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [fileName])

  if (!fileName || failed) {
    return (
      <div className={`${className} bg-slate-100 flex items-center justify-center`}>
        <span className="material-symbols-outlined text-slate-300 text-2xl">restaurant</span>
      </div>
    )
  }
  if (!url) return <div className={`${className} bg-slate-200 animate-pulse`} />
  return <img src={url} alt={alt} className={className} />
}
