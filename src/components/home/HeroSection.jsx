import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useTranslation } from '../../hooks/useTranslation'

export function HeroSection() {
  const { t } = useTranslation()
  const [heroImgFailed, setHeroImgFailed] = useState(false)

  return (
    <section className="relative overflow-hidden bg-cream">
      {/* Tablet & Desktop: Full-bleed background image across entire hero (behind floating header too) */}
      {!heroImgFailed && (
        <div className="pointer-events-none hidden md:block">
          <img
            src="/assets/hero/hero.png"
            alt="SR HOMECARE PRODUCTS — Home Care and Pooja Essentials"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 h-full w-full object-cover object-right"
          />
          {/* Subtle left-side cream gradient for text legibility; right side stays clear */}
          <div
            className="absolute inset-y-0 left-0 w-[68%] bg-gradient-to-r from-cream via-cream/85 to-transparent lg:w-[58%]"
            aria-hidden="true"
          />
        </div>
      )}

      {/* Mobile: Right-half product composition as hero background without stretching */}
      {!heroImgFailed && (
        <div className="pointer-events-none md:hidden">
          <img
            src="/assets/hero/hero.png"
            alt="SR HOMECARE PRODUCTS — Home Care and Pooja Essentials"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 h-full w-full object-cover object-right"
          />
          {/* Subtle top cream overlay behind text so products below/right remain visible */}
          <div
            className="absolute inset-0 bg-gradient-to-b from-cream/95 via-cream/80 to-cream/10"
            aria-hidden="true"
          />
        </div>
      )}

      {/* Hero Content */}
      <div className="container-app relative z-10 flex flex-col justify-start pb-52 pt-24 sm:pb-64 sm:pt-28 md:min-h-[600px] md:justify-center md:pb-16 md:pt-32 lg:min-h-[660px] lg:pb-20 lg:pt-36">
        <div className="max-w-xl md:max-w-[52%] lg:max-w-[540px]">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-orange sm:text-[13px]">
            <span className="h-0.5 w-6 bg-orange" aria-hidden="true" />
            <span>{t.hero.eyebrow}</span>
          </p>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-charcoal sm:text-4xl md:text-5xl lg:text-[54px] lg:leading-[1.1]">
            <span className="block">{t.hero.titleLine1}</span>
            <span className="mt-1 block text-orange">{t.hero.titleLine2}</span>
          </h1>

          <p className="mt-4 max-w-md text-base leading-relaxed text-charcoal/85 sm:mt-5 sm:text-lg">
            {t.hero.subtitle}
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:items-center">
            <Link
              to="/shop"
              className="btn-primary px-7 py-3.5 text-sm sm:text-base"
            >
              <span>{t.hero.primaryCta}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/category/home-care"
              className="btn-secondary px-7 py-3.5 text-sm sm:text-base"
            >
              {t.hero.secondaryCta}
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
