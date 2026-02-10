import { useState } from 'react'
import { api } from '../../services/api'

export default function Documents() {
  const [type, setType] = useState('BAR_COUNCIL_CERTIFICATE')
  const [file, setFile] = useState<File | null>(null)
  const [message, setMessage] = useState('')

  function toBase64(f: File) {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = reject
      reader.readAsDataURL(f)
    })
  }

  async function upload() {
    try {
      if (!file) return
      const base64 = await toBase64(file)
      const { data } = await api.post('/api/uploads/cloudinary', { base64, type })
      setMessage(`Uploaded: ${data.url}`)
    } catch (err: any) {
      setMessage(err?.response?.data?.error || 'Upload failed')
    }
  }

  return (
    <div className="max-w-md mx-auto space-y-3">
      <h1 className="text-2xl font-bold">Upload Documents</h1>
      <select className="border p-2 w-full" value={type} onChange={e => setType(e.target.value)}>
        <option value="BAR_COUNCIL_CERTIFICATE">Bar Council Certificate</option>
        <option value="GOVT_ID_PROOF">Government ID Proof</option>
        <option value="PRACTICE_CERTIFICATE">Practice Certificate (optional)</option>
      </select>
      <input className="border p-2 w-full" type="file" onChange={e => setFile(e.target.files?.[0] || null)} />
      <button className="bg-blue-600 text-white px-4 py-2" onClick={upload}>Upload</button>
      {message && <p>{message}</p>}
    </div>
  )
}
