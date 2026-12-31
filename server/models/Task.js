import mongoose from 'mongoose'
import schemaOptions from './schemaOptions.js'

export const statuses = ['todo', 'doing', 'done']

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120
  },
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  status: {
    type: String,
    enum: statuses,
    required: true,
    default: 'todo'
  },
  dueDate: Date
}, schemaOptions)

export default mongoose.model('Task', taskSchema)
