import { createTask, updateTask } from '../api/tasks'

export default function TaskForm({ task, courses, course, save, close }) {
  function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form))
    if (!data.dueDate) data.dueDate = null
    save(async () => {
      if (task) await updateTask(task.id, data)
      else await createTask({ ...data, course: course || data.course })
      form.reset()
      close()
    })
  }

  return <form onSubmit={submit}>
    <input name="title" aria-label="Task title" placeholder="Task title"
      defaultValue={task?.title} maxLength={120} required />
    {!task && !course && <select name="course" aria-label="Task course" defaultValue="" required>
      <option value="" disabled>Choose course</option>
      {courses.map(c => <option key={c.id} value={c.id}>{c.code}</option>)}
    </select>}
    <input type="date" name="dueDate" aria-label="Due date" defaultValue={task?.dueDate?.slice(0,10)} />
    <button className="primary">{task ? 'Save task' : 'Add task'}</button>
    {task && <button type="button" onClick={close}>Cancel</button>}
  </form>
}
