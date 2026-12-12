// short confirmation, fades out by itself (css)
export default function Toast({ text, onClose }) {
  return (
    <div role="status" className="toast">
      {text}
      <button type="button" className="link" aria-label="Zamknij" onClick={onClose}>
        ×
      </button>
    </div>
  )
}
