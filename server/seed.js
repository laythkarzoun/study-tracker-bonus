import mongoose from 'mongoose'
import config from './config.js'
import Course from './models/Course.js'
import Task from './models/Task.js'

async function addCourse(name, code) {
  const existing = await Course.findOne({ code })
  if (existing) return existing
  return Course.create({ name, code })
}

async function addTask(course, title, status) {
  const existing = await Task.exists({ course: course.id, title })
  if (!existing) {
    await Task.create({ course: course.id, title, status })
  }
}

async function seed() {
  await mongoose.connect(config.mongoUri)
  await Course.init()

  const web = await addCourse('Web Programming', 'WEB101')
  const database = await addCourse('Database Systems', 'DB201')

  await addTask(web, 'Create a React form', 'done')
  await addTask(web, 'Test the API routes', 'doing')
  await addTask(web, 'Review React Router', 'todo')
  await addTask(database, 'Draw an ER diagram', 'done')
  await addTask(database, 'Practice SQL joins', 'todo')

  console.log('Courses:', await Course.countDocuments())
  console.log('Tasks:', await Task.countDocuments())
}

try {
  await seed()
} catch (error) {
  console.error('Could not seed the database.', error.name)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
