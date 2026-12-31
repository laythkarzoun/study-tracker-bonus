// In this single API process, finish creating a task before checking
// whether its course can be deleted, or finish the deletion first.
let previous = Promise.resolve()

export function courseWrite(operation) {
  const result = previous.then(operation)
  // Keep the queue usable after a failure. Express receives the original error.
  previous = result.catch(() => {})
  return result
}
