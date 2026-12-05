import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useLanguageStore = create(
  persist(
    (set) => ({
      language: 'en',
      setLanguage: (lang) => set({ language: lang === 'ta' ? 'ta' : 'en' }),
      toggleLanguage: () =>
        set((state) => ({ language: state.language === 'en' ? 'ta' : 'en' })),
    }),
    {
      name: 'sr-homecare-language',
    }
  )
)
