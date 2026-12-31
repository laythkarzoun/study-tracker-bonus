import { courseWrite } from './courseWrites.js'
import { Router } from 'express'
import Course from '../models/Course.js'
import Task from '../models/Task.js'
import HttpError from '../middleware/HttpError.js'

const router = Router()

function courseFields(body) {
  const data = {}
  for (const field of ['name', 'code']) {
    if (body?.[field] === undefined) continue
    if (typeof body[field] !== 'string') {
      throw new HttpError(400, 'Validation failed', [
        { field, message: 'Enter a text value' }
      ])
    }
    data[field] = body[field]
  }
  if (!Object.keys(data).length) {
    throw new HttpError(400, 'Provide a course name or code')
  }
  return data
}

async function getCourse(id) {
  const course = await Course.findById(id)
  if (!course) throw new HttpError(404, 'Course not found')
  return course
}

router.get('/', async (req, res) => {
  const courses = await Course.find().sort({ name: 1 })
  res.json(courses)
})

router.get('/:id', async (req, res) => {
  const course = await getCourse(req.params.id)
  res.json(course)
})

router.post('/', async (req, res) => {
  const course = await Course.create(courseFields(req.body))
  res.status(201).json(course)
})

router.patch('/:id', async (req, res) => {
  const course = await getCourse(req.params.id)
  course.set(courseFields(req.body))
  await course.save()
  res.json(course)
})

router.delete('/:id', async (req, res) => {
  await courseWrite(async () => {
    const course = await getCourse(req.params.id)
    const hasTasks = await Task.exists({ course: course.id })
    if (hasTasks) throw new HttpError(409, 'Delete the tasks in this course first')
    await course.deleteOne()
  })
  res.status(204).end()
})

export default router
