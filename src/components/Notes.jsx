import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import NoteCard from './NoteCard.jsx'

const API_URL = import.meta.env.VITE_API_URL

function Notes() {
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [form, setForm] = useState(() => {
    const saved = localStorage.getItem('draft')
    return saved ? JSON.parse(saved) : { title: '', body: '' }
  })
  const [search, setSearch] = useState('')
  const titleRef = useRef(null)

  useEffect(() => {
    let ignore = false

    async function loadNotes() {
      try {
        const res = await fetch(API_URL + '/notes')
        if (!res.ok) {
          throw new Error('The server answered ' + res.status)
        }
        const data = await res.json()
        if (!ignore) setNotes(data)
      } catch (err) {
        if (!ignore) setError(err.message)
      }
      if (!ignore) setLoading(false)
    }

    loadNotes()

    return () => {
      ignore = true
    }
  }, [])

  useEffect(() => {
    const id = setTimeout(() => {
      localStorage.setItem('draft', JSON.stringify(form))
    }, 1000)
    return () => clearTimeout(id)
  }, [form])

  function handleChange(event) {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const title = form.title.trim()
    const body = form.body.trim()
    if (!title || !body) return

    try {
      const res = await fetch(API_URL + '/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, body }),
      })
      if (!res.ok) {
        throw new Error('The server answered ' + res.status)
      }
      const newNote = await res.json()
      setNotes((prevNotes) => [...prevNotes, newNote])
      setForm({ title: '', body: '' })
      titleRef.current.focus()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleDelete = useCallback(async (id) => {
    try {
      const res = await fetch(API_URL + '/notes/' + id, { method: 'DELETE' })
      if (!res.ok) {
        throw new Error('The server answered ' + res.status)
      }
      setNotes((prevNotes) => prevNotes.filter((note) => note.id !== id))
    } catch (err) {
      setError(err.message)
    }
  }, [])

  const filteredNotes = useMemo(
    () =>
      notes.filter((note) =>
        note.title.toLowerCase().includes(search.trim().toLowerCase())
      ),
    [notes, search]
  )

  return (
    <div className="notes-layout">
      <aside className="notes-sidebar">
        <h1 className="notes-logo">notes</h1>

        <div className="sidebar-field">
          <label className="field-label" htmlFor="search">
            Search
          </label>
          <input
            className="text-field"
            id="search"
            placeholder="Search by title"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <form className="new-note-form" onSubmit={handleSubmit}>
          <p className="field-label">New note</p>
          <input
            ref={titleRef}
            className="text-field"
            name="title"
            placeholder="Title"
            value={form.title}
            onChange={handleChange}
          />
          <textarea
            className="text-field note-textarea"
            name="body"
            placeholder="Write your note"
            value={form.body}
            onChange={handleChange}
          />
          <button className="add-note-button" type="submit">
            Add note
          </button>
        </form>
      </aside>

      <section className="notes-content">
        <h2 className="all-notes-title">All notes</h2>

        <ul className="notes-grid">
          {filteredNotes.map((note) => (
            <li className="note-card" key={note.id}>
              <NoteCard
                id={note.id}
                title={note.title}
                body={note.body}
                onDelete={handleDelete}
              />
            </li>
          ))}
        </ul>
        {loading && <p className="empty-message">Loading notes...</p>}
        {error && <p className="error-message">{error}</p>}
        {!loading && !error && filteredNotes.length === 0 && (
          <p className="empty-message">No notes found</p>
        )}
      </section>
    </div>
  )
}

export default Notes