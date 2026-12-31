import { Link } from 'react-router-dom'

const labels = { todo: 'To do', doing: 'In progress', done: 'Done' }

export default function TaskList({ tasks }) {
  if (!tasks.length) return <p>No tasks in this view.</p>

  return <ul>
    {tasks.map(task => (
      <li key={task.id}>
        <div>
          <Link to={'/courses/' + task.course.id}>{task.course.code}</Link>
          <h2>{task.title}</h2>
          {task.dueDate && <small>Due {task.dueDate.slice(0, 10)}</small>}
        </div>
        <span className={task.status}>{labels[task.status]}</span>
      </li>
    ))}
  </ul>
}
