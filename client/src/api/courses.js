import request from './request'

export function getCourses() {
  return request('courses')
}

export function getCourse(id) {
  return request('courses/' + encodeURIComponent(id))
}
