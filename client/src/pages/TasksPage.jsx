import { useState, useEffect } from 'react'
import TaskForm from '../components/TaskForm'
import CourseManager from '../components/CourseManager'
import { getCourses, getCourse } from '../api/courses'
import { getTasks } from '../api/tasks'
import TaskList from '../components/TaskList'

export default function TasksPage({ courseId }) {
  const [courses, setCourses] = useState([])
  const [course, setCourse] = useState(courseId || '')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const [saving, setSaving] = useState(false)
  const [revision, setRevision] = useState(0)

  async function save(action) {
    setError('')
    setSaving(true)
    try {
      await action()
      setRevision(n => n + 1)
    } catch (err) {
      setError([err.message, err.details?.[0]?.message].filter(Boolean).join(' · '))
    } finally {
      setSaving(false)
    }
  }

  useEffect(() => {
    let active = true
    async function load() {
      setError('')
      setResult(null)
      const list = courseId ? [await getCourse(courseId)] : await getCourses()
      const filters = { page }
      if (course) filters.course = course
      if (status) filters.status = status
      const data = await getTasks(filters)
      if (active) {
        setCourses(list)
        if (page > 1 && !data.items.length) setPage(page - 1)
        else setResult(data)
      }
    }
    load().catch(err => {
      if (active) setError(err.message)
    })
    return () => { active = false }
  }, [courseId, course, status, page, revision])

  return <>
    <h1>{courseId ? courses[0]?.name || 'Course' : 'My tasks'}</h1>
    {error && <p role="alert">{error}</p>}
    <fieldset disabled={saving}>
    {!courseId && <CourseManager courses={courses} save={save}
      onRemove={id => { if (course === id) setCourse('') }} />}
    <section>
      {courses.length > 0
        ? <TaskForm courses={courses} course={course} save={save}
            close={() => { setPage(1); setStatus('') }} />
        : result && <p>Add a course before creating a task.</p>}
      <div className="filters">
        {!courseId && <select aria-label="Course" value={course}
          onChange={e => { setCourse(e.target.value); setPage(1) }}>
          <option value="">All courses</option>
          {courses.map(c => <option key={c.id} value={c.id}>{c.code}</option>)}
        </select>}
        <select aria-label="Status" value={status}
          onChange={e => { setStatus(e.target.value); setPage(1) }}>
          <option value="">All statuses</option>
          <option value="todo">To do</option>
          <option value="doing">In progress</option>
          <option value="done">Done</option>
        </select>
        {result && <strong>{result.total} {result.total === 1 ? 'task' : 'tasks'}</strong>}
      </div>
      {!error && !result && <p role="status">Loading tasks…</p>}
      {result && <>
        <TaskList tasks={result.items} save={save} />
        {result.total > result.limit && <footer>
          <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          Page {page} of {Math.ceil(result.total / result.limit)}
          <button disabled={page * result.limit >= result.total} onClick={() => setPage(page + 1)}>Next</button>
        </footer>}
      </>}
    </section>
    </fieldset>
  </>
}
