import { Link } from 'react-router'
import { pick } from '../api.js'
import { sectionPath, useLang } from '../routes.js'

// grid of works, whole photos standing on one line
export default function WorkTiles({ works }) {
  const lang = useLang()
  return (
    <ul className="grid">
      {works.map((w) => (
        <li key={w.slug}>
          <Link to={sectionPath(lang, 'gallery', w.slug)}>
            <span className="cell">
              {/* title is right below, so no alt */}
              <img
                src={w.image.w400}
                srcSet={`${w.image.w400} 400w, ${w.image.w1200} 1200w`}
                sizes="(max-width: 760px) 50vw, 25vw"
                width={w.image.width}
                height={w.image.height}
                alt=""
                loading="lazy"
              />
            </span>
            <span className="t">{pick(w, 'title', lang)[0]}</span>
            <span className="y">{w.year}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
