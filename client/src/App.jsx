import { Link, Routes, Route } from 'react-router-dom'
import TasksPage from './pages/TasksPage'
import CoursePage from './pages/CoursePage'

export default function App() {
  return <>
    <header>
      <Link to="/">Study Tracker</Link>
      <Link to="/">All tasks</Link>
    </header>
    <main>
      <Routes>
        <Route path="/" element={<TasksPage />} />
        <Route path="/courses/:id" element={<CoursePage />} />
        <Route path="*" element={<p>Page not found. <Link to="/">Back to tasks</Link></p>} />
      </Routes>
    </main>
  </>
}
