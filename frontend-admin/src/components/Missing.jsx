export default function Missing({ item }) {
  return (
    <>
      {item.missingPl && <span className="missing">brak PL</span>}
      {item.missingEn && <span className="missing">brak EN</span>}
    </>
  )
}
