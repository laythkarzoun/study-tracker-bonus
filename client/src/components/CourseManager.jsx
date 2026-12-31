import { useState } from 'react'
import { Link } from 'react-router-dom'
import { createCourse, updateCourse, deleteCourse } from '../api/courses'

export default function CourseManager({ courses, save, onRemove }) {
  const [editing, setEditing] = useState(null)

  function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form))
    save(async () => {
      if (editing) await updateCourse(editing.id, data)
      else await createCourse(data)
      setEditing(null)
      form.reset()
    })
  }

  function remove(course) {
    if (!window.confirm('Delete ' + course.name + '?')) return
    save(async () => {
      await deleteCourse(course.id)
      if (editing?.id === course.id) setEditing(null)
      onRemove(course.id)
    })
  }

  return <section>
    <h2>Courses</h2>
    {courses.map(c => <div className="courseRow" key={c.id}>
      <Link to={'/courses/' + c.id}>{c.name}</Link>
      <small>{c.code}</small>
      <button onClick={() => setEditing(c)}>Edit</button>
      <button className="delete" onClick={() => remove(c)}>Delete</button>
    </div>)}
    <form key={editing?.id || 'new'} onSubmit={submit}>
      <input name="name" placeholder="Course name" aria-label="Course name"
        minLength={2} maxLength={80} required defaultValue={editing?.name} />
      <input name="code" placeholder="Course code" aria-label="Course code"
        required defaultValue={editing?.code} />
      <button className="primary">{editing ? 'Save course' : 'Add course'}</button>
      {editing && <button type="button" onClick={() => setEditing(null)}>Cancel</button>}
    </form>
  </section>
}
