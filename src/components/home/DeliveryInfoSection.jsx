import { MapPin, Wallet } from 'lucide-react'
import { useTranslation } from '../../hooks/useTranslation'

export function DeliveryInfoSection() {
  const { t } = useTranslation()

  return (
    <section className="py-12 sm:py-16">
      <div className="container-app">
        <div className="mb-8 max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
            {t.home.deliveryTitle}
          </h2>
          <p className="mt-1 text-sm text-muted-brown sm:text-base">
            {t.home.deliverySubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="card-surface p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-sandal-light text-charcoal">
                <MapPin className="h-5 w-5 text-orange" />
              </span>
              <h3 className="text-lg font-bold text-charcoal">
                {t.home.kanchipuramTitle}
              </h3>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-muted-brown">
              <li className="font-medium text-charcoal">{t.home.kanchipuramFee}</li>
              <li>{t.home.kanchipuramPay}</li>
            </ul>
          </div>

          <div className="card-surface p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-sandal-light text-charcoal">
                <Wallet className="h-5 w-5 text-orange" />
              </span>
              <h3 className="text-lg font-bold text-charcoal">
                {t.home.otherTnTitle}
              </h3>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-muted-brown">
              <li>{t.home.otherTnFee}</li>
              <li className="font-medium text-charcoal">{t.home.otherTnPay}</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
