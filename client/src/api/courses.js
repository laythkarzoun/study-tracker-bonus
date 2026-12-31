import request from './request'

export function getCourses() {
  return request('courses')
}

export function getCourse(id) {
  return request('courses/' + encodeURIComponent(id))
}

export function createCourse(data) {
  return request('courses', 'POST', data)
}

export function updateCourse(id, data) {
  return request('courses/' + id, 'PATCH', data)
}

export function deleteCourse(id) {
  return request('courses/' + id, 'DELETE')
}
