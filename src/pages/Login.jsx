import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { LogIn, AlertCircle } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useTranslation } from '../hooks/useTranslation'
import { isSupabaseConfigured } from '../lib/supabase'

export default function Login() {
  const { isAuthenticated, signInWithGoogle } = useAuth()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const from = location.state?.from || '/account'

  useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true })
    }
  }, [isAuthenticated, navigate, from])

  const handleGoogleLogin = async () => {
    try {
      setError('')
      setSubmitting(true)
      await signInWithGoogle(`${window.location.origin}${from}`)
    } catch (err) {
      setError(err.message || 'Unable to start Google sign-in.')
      setSubmitting(false)
    }
  }

  return (
    <div className="container-app py-12 sm:py-16">
      <div className="card-surface mx-auto max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold text-charcoal">
          {t.auth.loginTitle}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-brown">
          {t.auth.loginSubtitle}
        </p>

        {!isSupabaseConfigured && (
          <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-orange/40 bg-orange-light/60 p-3.5 text-xs text-charcoal">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-orange" />
            <span>{t.auth.supabaseMissing}</span>
          </div>
        )}

        {error && (
          <div className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={!isSupabaseConfigured || submitting}
          className="btn-primary mt-6 w-full py-3 text-base"
        >
          <LogIn className="h-5 w-5" />
          <span>{submitting ? t.auth.signingIn : t.auth.continueWithGoogle}</span>
        </button>
      </div>
    </div>
  )
}
