import request from './request'

export function getTasks(filters) {
  const query = new URLSearchParams(filters)
  return request('tasks?' + query)
}
