export function EmptyState({ icon: Icon, title, description, action = null }) {
  return (
    <div className="card-surface flex flex-col items-center justify-center px-6 py-12 text-center">
      {Icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-sandal-light text-charcoal">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="text-base font-bold text-charcoal sm:text-lg">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm text-muted-brown">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
