import { Loader2 } from 'lucide-react'

export function LoadingSpinner({ label = 'Loading...', fullPage = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 text-muted-brown ${
        fullPage ? 'min-h-[55vh]' : 'py-12'
      }`}
    >
      <Loader2 className="h-7 w-7 animate-spin text-orange" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  )
}
