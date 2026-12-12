import { useEffect, useRef } from 'react'

// message that has to be closed, native dialog: focus on OK, Esc closes
export default function Popup({ title, lines, onClose }) {
  const dialog = useRef(null)

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal()
  }, [])

  return (
    <dialog ref={dialog} className="popup" aria-labelledby="popup-title" onClose={onClose}>
      <h2 id="popup-title">{title}</h2>
      <ul>
        {lines.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
      <button type="button" onClick={() => dialog.current.close()}>
        OK
      </button>
    </dialog>
  )
}
