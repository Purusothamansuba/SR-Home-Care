import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles } from 'lucide-react'

export function BrandLogo({ to = '/' }) {
  const [imgFailed, setImgFailed] = useState(false)

  return (
    <Link
      to={to}
      className="inline-flex shrink-0 items-center gap-2.5 focus:outline-none group"
      aria-label="SR HOMECARE PRODUCTS"
    >
      {!imgFailed ? (
        <img
          src="/assets/brand/logo.png"
          alt="SR HOMECARE PRODUCTS"
          onError={() => setImgFailed(true)}
          className="h-9 w-auto max-w-[180px] object-contain sm:h-10 xl:h-11 xl:max-w-[220px]"
        />
      ) : (
        <div className="flex items-center gap-2 sm:gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange text-white shadow-soft transition-transform duration-150 group-hover:scale-[1.03] sm:h-10 sm:w-10">
            <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
          </span>
          <div className="leading-tight">
            <span className="block whitespace-nowrap text-xs font-extrabold tracking-tight text-charcoal sm:text-sm xl:text-base">
              SR HOMECARE PRODUCTS
            </span>
            <span className="hidden whitespace-nowrap text-[10px] font-medium uppercase tracking-wider text-muted-brown xl:block">
              Home Care &amp; Pooja Essentials
            </span>
          </div>
        </div>
      )}
    </Link>
  )
}
