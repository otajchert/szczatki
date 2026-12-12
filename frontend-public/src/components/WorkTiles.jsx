import { Link } from 'react-router'
import { pick, srcSet } from '../api.js'
import { sectionPath, useLang } from '../routes.js'

// grid of works, whole photos standing on one line
// eager = how many first tiles load right away (on screen at once)
export default function WorkTiles({ works, eager = 0 }) {
  const lang = useLang()
  return (
    <ul className="grid">
      {works.map((w, i) => (
        <li key={w.slug}>
          <Link to={sectionPath(lang, 'gallery', w.slug)}>
            <span className="cell">
              {/* title is right below, so no alt */}
              <img
                src={w.image.w400}
                srcSet={srcSet(w.image)}
                sizes="(max-width: 760px) 50vw, (max-width: 1000px) 33vw, 25vw"
                width={w.image.width}
                height={w.image.height}
                alt=""
                loading={i < eager ? undefined : 'lazy'}
                fetchPriority={eager && i === 0 ? 'high' : undefined}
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
