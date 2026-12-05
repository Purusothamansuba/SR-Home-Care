import { useTranslation } from '../../hooks/useTranslation'

export function LanguageToggle({ className = '' }) {
  const { language, setLanguage } = useTranslation()

  return (
    <div
      className={`inline-flex items-center rounded-lg border border-sandal-dark/80 bg-cream p-0.5 text-xs font-semibold ${className}`}
      role="group"
      aria-label="Language selector"
    >
      <button
        type="button"
        onClick={() => setLanguage('en')}
        className={`rounded-md px-2 py-1 transition-colors ${
          language === 'en'
            ? 'bg-charcoal text-white'
            : 'text-muted-brown hover:text-charcoal'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage('ta')}
        className={`rounded-md px-2 py-1 transition-colors ${
          language === 'ta'
            ? 'bg-charcoal text-white'
            : 'text-muted-brown hover:text-charcoal'
        }`}
      >
        தமிழ்
      </button>
    </div>
  )
}
