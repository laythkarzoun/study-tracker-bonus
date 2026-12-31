function formatDocument(document, result) {
  result.id = result._id.toString()
  delete result._id
  delete result.__v
  return result
}

export default {
  timestamps: true,
  toJSON: { transform: formatDocument }
}
