export default async function request(path, method = 'GET', data) {
  const response = await fetch('/api/' + path, {
    method,
    headers: data ? { 'Content-Type': 'application/json' } : {},
    body: JSON.stringify(data)
  })
  if (response.status === 204) return
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Cannot reach the API. Check that the server is running.')
  }

  const result = await response.json()
  if (!response.ok) {
    const error = new Error(result.error.message)
    error.details = result.error.details
    throw error
  }
  return result
}
