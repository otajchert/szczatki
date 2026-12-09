import { useState } from 'react'

// chosen names in order + text field with suggestions from existing authors
export default function AuthorsInput({ value, onChange, names }) {
  const [text, setText] = useState('')

  // also on blur, so a typed name counts when going straight to Zapisz
  function add() {
    const name = text.trim()
    if (name && !value.some((n) => n.toLowerCase() === name.toLowerCase())) onChange([...value, name])
    setText('')
  }

  return (
    <fieldset>
      <legend>Autorzy</legend>
      {value.length > 0 && (
        <ol className="chips">
          {value.map((name) => (
            <li key={name}>
              {name}{' '}
              <button
                type="button"
                className="link"
                aria-label={`Usuń autora ${name}`}
                onClick={() => onChange(value.filter((n) => n !== name))}
              >
                ×
              </button>
            </li>
          ))}
        </ol>
      )}
      <div className="row">
        <input
          aria-label="Dodaj autora"
          list="author-names"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              add()
            }
          }}
          onBlur={add}
          maxLength={100}
        />
        <button type="button" onClick={add}>
          Dodaj
        </button>
      </div>
      <datalist id="author-names">
        {names.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>
    </fieldset>
  )
}
