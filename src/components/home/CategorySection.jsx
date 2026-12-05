import { Link } from 'react-router-dom'
import { ArrowRight, Sparkles, Flame } from 'lucide-react'
import { AssetImage } from '../common/AssetImage'
import { useTranslation } from '../../hooks/useTranslation'

export function CategorySection() {
  const { t } = useTranslation()

  const categories = [
    {
      slug: 'home-care',
      title: t.home.homeCareTitle,
      description: t.home.homeCareDesc,
      image: '/assets/categories/home-care.webp',
      icon: Sparkles,
    },
    {
      slug: 'pooja-items',
      title: t.home.poojaItemsTitle,
      description: t.home.poojaItemsDesc,
      image: '/assets/categories/pooja-items.webp',
      icon: Flame,
    },
  ]

  return (
    <section className="py-12 sm:py-16">
      <div className="container-app">
        <div className="mb-8">
          <h2 className="text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
            {t.home.shopByCategory}
          </h2>
          <p className="mt-1 text-sm text-muted-brown sm:text-base">
            {t.home.categorySubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {categories.map((cat) => {
            const Icon = cat.icon
            return (
              <Link
                key={cat.slug}
                to={`/category/${cat.slug}`}
                className="card-surface group flex flex-col overflow-hidden transition-shadow duration-150 hover:shadow-card sm:flex-row"
              >
                <div className="relative h-48 w-full shrink-0 bg-sandal-light/50 sm:h-auto sm:w-48">
                  <AssetImage
                    src={cat.image}
                    alt={cat.title}
                    fallbackSrc=""
                    fallbackNode={
                      <div className="flex h-full w-full items-center justify-center bg-sandal-light/60 text-charcoal">
                        <Icon className="h-10 w-10 text-orange" />
                      </div>
                    }
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                  <div>
                    <h3 className="text-lg font-bold text-charcoal group-hover:text-orange sm:text-xl">
                      {cat.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-brown">
                      {cat.description}
                    </p>
                  </div>
                  <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-orange">
                    <span>{t.home.browseCategory}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}
