import { Router } from 'express'
import mongoose from 'mongoose'
import Course from '../models/Course.js'
import Task, { statuses } from '../models/Task.js'
import HttpError from '../middleware/HttpError.js'
import { courseWrite } from './courseWrites.js'

const router = Router()
const courseInfo = { path: 'course', select: 'name code' }

function checkCourseId(id) {
  if (typeof id !== 'string' || !mongoose.isObjectIdOrHexString(id)) {
    throw new HttpError(400, 'Invalid course id')
  }
}

function taskFields(body) {
  const data = {}
  for (const field of ['title', 'status', 'dueDate']) {
    const value = body?.[field]
    if (value === undefined) continue
    if (typeof value !== 'string' && !(field === 'dueDate' && value === null)) {
      throw new HttpError(400, 'Validation failed', [
        { field, message: 'Expected a string' }
      ])
    }
    data[field] = value
  }
  return data
}

function positiveInteger(value) {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value) ||
      !Number.isSafeInteger(Number(value))) {
    throw new HttpError(400, 'Invalid pagination')
  }
  return Number(value)
}

async function getTask(id) {
  const task = await Task.findById(id)
  if (!task) throw new HttpError(404, 'Task not found')
  return task
}

router.get('/', async (req, res) => {
  const { status, course } = req.query
  const page = positiveInteger(req.query.page ?? '1')
  const limit = positiveInteger(req.query.limit ?? '10')
  const skip = (page - 1) * limit
  if (limit > 50 || !Number.isSafeInteger(skip)) {
    throw new HttpError(400, 'Invalid pagination')
  }

  const filter = {}
  if (status !== undefined) {
    if (!statuses.includes(status)) throw new HttpError(400, 'Invalid status')
    filter.status = status
  }
  if (course !== undefined) {
    checkCourseId(course)
    filter.course = course
  }

  const items = await Task.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .skip(skip)
    .limit(limit)
    .populate(courseInfo)
  const total = await Task.countDocuments(filter)
  res.json({ items, page, limit, total })
})

router.get('/:id', async (req, res) => {
  const task = await getTask(req.params.id)
  res.json(await task.populate(courseInfo))
})

router.post('/', async (req, res) => {
  const data = taskFields(req.body)
  data.course = req.body?.course
  if (data.course === undefined) throw new HttpError(400, 'Course is required')
  checkCourseId(data.course)

  const task = await courseWrite(async () => {
    const exists = await Course.exists({ _id: data.course })
    if (!exists) throw new HttpError(404, 'Course does not exist')
    return Task.create(data)
  })
  res.status(201).json(await task.populate(courseInfo))
})

router.patch('/:id', async (req, res) => {
  const task = await getTask(req.params.id)
  const changes = taskFields(req.body)
  if (!Object.keys(changes).length) {
    throw new HttpError(400, 'Provide a title, status or due date')
  }
  task.set(changes)
  await task.save()
  res.json(await task.populate(courseInfo))
})

router.delete('/:id', async (req, res) => {
  const task = await getTask(req.params.id)
  await task.deleteOne()
  res.status(204).end()
})

export default router
