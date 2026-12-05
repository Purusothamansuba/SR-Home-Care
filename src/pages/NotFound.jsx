import { Link } from 'react-router-dom'
import { Home } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="container-app py-16">
      <div className="card-surface mx-auto max-w-md p-8 text-center">
        <p className="text-sm font-bold uppercase tracking-wider text-orange">404</p>
        <h1 className="mt-2 text-2xl font-extrabold text-charcoal">Page Not Found</h1>
        <p className="mt-2 text-sm text-muted-brown">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link to="/" className="btn-primary mt-6">
          <Home className="h-4 w-4" />
          <span>Back to Home</span>
        </Link>
      </div>
    </div>
  )
}
