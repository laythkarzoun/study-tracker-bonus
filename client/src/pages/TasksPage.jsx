import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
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
        setResult(data)
      }
    }
    load().catch(err => {
      if (active) setError(err.message)
    })
    return () => { active = false }
  }, [courseId, course, status, page])

  return <>
    <h1>{courseId ? courses[0]?.name || 'Course' : 'My tasks'}</h1>
    {!courseId && <nav aria-label="Course pages">
      {courses.map(c => <Link key={c.id} to={'/courses/' + c.id}>{c.name}</Link>)}
    </nav>}
    <section>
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
      {error && <p role="alert">{error}</p>}
      {!error && !result && <p role="status">Loading tasks…</p>}
      {result && <>
        <TaskList tasks={result.items} />
        {result.total > result.limit && <footer>
          <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          Page {page} of {Math.ceil(result.total / result.limit)}
          <button disabled={page * result.limit >= result.total} onClick={() => setPage(page + 1)}>Next</button>
        </footer>}
      </>}
    </section>
  </>
}
