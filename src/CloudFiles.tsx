import { useEffect, useState, type ImgHTMLAttributes } from 'react'
import { fileReference } from '../shared/site.js'
import { useApp } from './model'

async function loadFile(key: string, headers: Record<string, string>, signal?: AbortSignal) {
  const response = await fetch('/api/files/' + key, { headers, signal })
  if (!response.ok) throw Error('This file is unavailable. Refresh Rally and try again.')
  return URL.createObjectURL(await response.blob())
}

export function RallyImage({ src, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const key = src && fileReference.exec(src)?.[1]
  const headers = useApp()?.requestHeaders
  const [image, set] = useState<{ key: string; url: string }>()
  const tab = headers?.['x-rally-tab']
  const club = headers?.['x-rally-club']
  useEffect(() => {
    if (!key || !headers) return
    const controller = new AbortController()
    let objectUrl: string | undefined
    loadFile(key, headers, controller.signal).then(url => {
      if (controller.signal.aborted) return URL.revokeObjectURL(url)
      objectUrl = url
      set({ key, url })
    }).catch(() => { if (!controller.signal.aborted) set(undefined) })
    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [key, tab, club])
  return <img {...props} src={key ? (image?.key === key ? image.url : undefined) : src} />
}

export function CloudDownload({ object, name, label }: { object: string; name: string; label: string }) {
  const { requestHeaders } = useApp()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function download() {
    setBusy(true)
    setError('')
    try {
      const url = await loadFile(object, requestHeaders)
      const a = document.createElement('a')
      a.href = url
      a.download = name
      a.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 30000)
    } catch {
      setError('This file is unavailable. Refresh Rally and try again.')
    } finally {
      setBusy(false)
    }
  }
  return <>
    <button type="button" className="link" onClick={download} disabled={busy}>{busy ? 'Downloading…' : label}</button>
    {error && <small role="alert">{error}</small>}
  </>
}
