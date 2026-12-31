import { useState } from 'react'
import { Link } from 'react-router-dom'
import { updateTask, deleteTask } from '../api/tasks'
import TaskForm from './TaskForm'

export default function TaskList({ tasks, save }) {
  const [editId, setEditId] = useState(null)

  function remove(task) {
    if (window.confirm('Delete ' + task.title + '?')) {
      save(() => deleteTask(task.id))
    }
  }

  if (!tasks.length) return <p>No tasks in this view.</p>

  return <ul>
    {tasks.map(task => (
      <li key={task.id}>
        <div>
          <Link to={'/courses/' + task.course.id}>{task.course.code}</Link>
          <h2>{task.title}</h2>
          {task.dueDate && <small>Due {task.dueDate.slice(0, 10)}</small>}
        </div>
        {editId === task.id
          ? <TaskForm task={task} save={save} close={() => setEditId(null)} />
          : <>
            <select value={task.status} className={task.status} aria-label={'Status for ' + task.title}
              onChange={e => save(() => updateTask(task.id, { status: e.target.value }))}>
              <option value="todo">To do</option>
              <option value="doing">In progress</option>
              <option value="done">Done</option>
            </select>
            <button onClick={() => setEditId(task.id)}>Edit</button>
            <button className="delete" onClick={() => remove(task)}>Delete</button>
          </>}
      </li>
    ))}
  </ul>
}
