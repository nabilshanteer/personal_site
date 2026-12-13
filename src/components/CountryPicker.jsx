import { useEffect, useMemo, useRef, useState } from 'react'
import { DIAL, search } from '../lib/dial'

/* Choosing a dialling code.

   This was a native select holding seventy-four countries, which on a
   phone is a scroll wheel you thumb through hoping to recognise your own
   flag as it goes past. Here you type: a name, a code, or the short form
   you would actually say out loud — UAE, UK, USA.

   It is a button and a panel rather than a text field that becomes a
   list, because the field has to be reachable by thumb and a native
   select cannot be searched. The list is a listbox and moves on the
   arrow keys, so it is no worse than the select was for a keyboard. */

export default function CountryPicker({ iso, onPick, labelledBy }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const dock = useRef(null)
  const field = useRef(null)
  const list = useRef(null)

  const results = useMemo(() => search(query), [query])
  const current = DIAL.find((c) => c.iso === iso) ?? DIAL[0]

  // Opening starts from a clean search, with the cursor already in it.
  useEffect(() => {
    if (!open) return
    setQuery('')
    setActive(0)
    const id = window.setTimeout(() => field.current?.focus(), 20)
    return () => window.clearTimeout(id)
  }, [open])

  // Anywhere else closes it.
  useEffect(() => {
    if (!open) return
    const away = (event) => {
      if (!dock.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])

  // Keep the highlighted row in view as the arrows walk down it.
  useEffect(() => {
    if (!open) return
    const row = list.current?.children[active]
    row?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  const choose = (country) => {
    onPick(country.iso)
    setOpen(false)
  }

  const onKeys = (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      setOpen(false)
      return
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!results.length) return
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActive((i) => (i + step + results.length) % results.length)
      return
    }
    if (event.key === 'Enter') {
      // Enter picks the highlighted country; it must not send the form.
      event.preventDefault()
      if (results[active]) choose(results[active])
    }
  }

  return (
    <div className="picker" ref={dock}>
      <button
        type="button"
        className="picker__trigger"
        onClick={() => setOpen((was) => !was)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-labelledby={labelledBy}
      >
        <span className="picker__code">{current.code}</span>
        <span className="picker__name">{current.name}</span>
        <svg className="picker__caret" viewBox="0 0 12 8" aria-hidden="true">
          <path d="M 1 1.5 L 6 6.5 L 11 1.5" />
        </svg>
      </button>

      {open && (
        <div className="picker__panel">
          <input
            ref={field}
            className="picker__search"
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActive(0)
            }}
            onKeyDown={onKeys}
            placeholder="Country or code"
            aria-label="Search for a country or dialling code"
            autoComplete="off"
            autoCorrect="off"
            spellCheck="false"
          />

          <ul className="picker__list" ref={list} role="listbox">
            {results.map((country, i) => (
              <li key={country.iso}>
                <button
                  type="button"
                  role="option"
                  aria-selected={country.iso === iso}
                  data-active={i === active || undefined}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(country)}
                >
                  <span className="picker__name">{country.name}</span>
                  <span className="picker__code">{country.code}</span>
                </button>
              </li>
            ))}
          </ul>

          {!results.length && <p className="picker__none">Nothing matches that.</p>}
        </div>
      )}
    </div>
  )
}
