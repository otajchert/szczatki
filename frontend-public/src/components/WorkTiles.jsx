import { Link } from 'react-router'
import { pick } from '../api.js'
import { sectionPath, useLang } from '../routes.js'

// grid of works: main photo + title
export default function WorkTiles({ works }) {
  const lang = useLang()
  return (
    <ul className="tiles">
      {works.map((w) => (
        <li key={w.slug}>
          <Link to={sectionPath(lang, 'gallery', w.slug)}>
            {/* title is right below, so no alt */}
            <img src={w.image.w400} width={w.image.width} height={w.image.height} alt="" loading="lazy" />
            <span>{pick(w, 'title', lang)[0]}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
