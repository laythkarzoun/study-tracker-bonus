import request from './request'

export function getTasks(filters) {
  const query = new URLSearchParams(filters)
  return request('tasks?' + query)
}

export function createTask(data) {
  return request('tasks', 'POST', data)
}

export function updateTask(id, data) {
  return request('tasks/' + id, 'PATCH', data)
}

export function deleteTask(id) {
  return request('tasks/' + id, 'DELETE')
}
