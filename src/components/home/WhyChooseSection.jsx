import { Package, Truck, Layers, ShoppingBag } from 'lucide-react'
import { useTranslation } from '../../hooks/useTranslation'

export function WhyChooseSection() {
  const { t } = useTranslation()

  const points = [
    {
      icon: Package,
      title: t.home.whyPoint1Title,
      desc: t.home.whyPoint1Desc,
    },
    {
      icon: Truck,
      title: t.home.whyPoint2Title,
      desc: t.home.whyPoint2Desc,
    },
    {
      icon: Layers,
      title: t.home.whyPoint3Title,
      desc: t.home.whyPoint3Desc,
    },
    {
      icon: ShoppingBag,
      title: t.home.whyPoint4Title,
      desc: t.home.whyPoint4Desc,
    },
  ]

  return (
    <section className="border-t border-sandal/70 bg-sandal-light/35 py-12 sm:py-16">
      <div className="container-app">
        <div className="mb-8 max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
            {t.home.whyTitle}
          </h2>
          <p className="mt-1 text-sm text-muted-brown sm:text-base">
            {t.home.whySubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {points.map((point) => {
            const Icon = point.icon
            return (
              <div key={point.title} className="card-surface p-5">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-orange-light text-orange">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-charcoal">{point.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-brown">
                  {point.desc}
                </p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
