// address, then email + links; empty ones left out (footer and about us)
export default function Contact({ settings }) {
  const { address, email, socials } = settings
  return (
    <>
      {address && <p className="address">{address}</p>}
      {(email || socials.length > 0) && (
        <div>
          {email && (
            <p>
              <a href={`mailto:${email}`}>{email}</a>
            </p>
          )}
          {socials.length > 0 && (
            <ul className="socials">
              {socials.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener">
                    {s.label || s.url}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  )
}
