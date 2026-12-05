import { useParams } from 'react-router-dom'
import Shop from './Shop'

export default function Category() {
  const { slug } = useParams()
  return <Shop fixedCategorySlug={slug} />
}
