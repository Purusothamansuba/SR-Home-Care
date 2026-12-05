import { useLanguageStore } from '../store/languageStore'
import { translations } from '../utils/translations'
import { getLocalizedText } from '../utils/format'

export function useTranslation() {
  const language = useLanguageStore((state) => state.language)
  const setLanguage = useLanguageStore((state) => state.setLanguage)
  const toggleLanguage = useLanguageStore((state) => state.toggleLanguage)

  const t = translations[language] || translations.en

  const localize = (enText, taText) => getLocalizedText(language, enText, taText)

  return {
    language,
    setLanguage,
    toggleLanguage,
    t,
    localize,
  }
}
