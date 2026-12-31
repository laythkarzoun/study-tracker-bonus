import { useParams } from 'react-router-dom'
import TasksPage from './TasksPage'

export default function CoursePage() {
  const { id } = useParams()
  return <TasksPage key={id} courseId={id} />
}
