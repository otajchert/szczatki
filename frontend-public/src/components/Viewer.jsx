import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'

// full screen photo: arrows, ← →, swipe; Esc, × or a click beside the photo closes
// native <dialog>: keeps focus inside and is announced as a dialog
export default function Viewer({ images, index, setIndex, alt, label, onClose }) {
  const { t } = useTranslation()
  const dialog = useRef(null)
  const startX = useRef(null)
  const swiped = useRef(false)
  const many = images.length > 1
  const img = images[index]

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal()
  }, [])

  function go(step) {
    setIndex((index + step + images.length) % images.length)
  }

  function close() {
    dialog.current.close()
  }

  function keys(e) {
    if (many && e.key === 'ArrowLeft') go(-1)
    if (many && e.key === 'ArrowRight') go(1)
  }

  // swipe on phones
  function down(e) {
    startX.current = e.clientX
    swiped.current = false
  }

  function up(e) {
    if (startX.current === null) return
    const dx = e.clientX - startX.current
    startX.current = null
    if (many && Math.abs(dx) > 50) {
      swiped.current = true
      go(dx < 0 ? 1 : -1)
    }
  }

  // beside the photo closes, but not the click that ends a swipe
  function click(e) {
    if (swiped.current) swiped.current = false
    else if (!e.target.closest('img, button')) close()
  }

  return (
    <dialog
      ref={dialog}
      className="viewer"
      aria-label={label}
      onClose={onClose}
      onKeyDown={keys}
      onPointerDown={down}
      onPointerUp={up}
      onClick={click}
    >
      <img src={img.w2000} width={img.width} height={img.height} alt={alt(img)} />
      <button type="button" className="v-close" aria-label={t('viewer.close')} onClick={close}>
        ×
      </button>
      {many && (
        <>
          <button type="button" className="v-prev" aria-label={t('viewer.prev')} onClick={() => go(-1)}>
            ‹
          </button>
          <button type="button" className="v-next" aria-label={t('viewer.next')} onClick={() => go(1)}>
            ›
          </button>
          <p className="v-count">
            {index + 1} / {images.length}
          </p>
        </>
      )}
    </dialog>
  )
}
