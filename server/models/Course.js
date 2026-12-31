import mongoose from 'mongoose'
import schemaOptions from './schemaOptions.js'

const courseSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 80
  },
  code: {
    type: String,
    required: true,
    trim: true,
    uppercase: true,
    unique: true
  }
}, schemaOptions)

export default mongoose.model('Course', courseSchema)
