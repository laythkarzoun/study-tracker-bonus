import mongoose from 'mongoose'
import config from './config.js'
import app from './app.js'
import Course from './models/Course.js'

async function startServer() {
  await mongoose.connect(config.mongoUri)
  // Wait for the unique course code index before accepting requests.
  await Course.init()
  console.log('Connected to MongoDB')
  app.listen(config.port, '0.0.0.0', () => {
    console.log('API listening on port', config.port)
  })
}

startServer().catch(error => {
  console.error('Could not start the API. Check MongoDB and MONGODB_URI.', error.name)
  process.exit(1)
})
