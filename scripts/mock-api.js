const http = require('http')
const fs = require('fs')
const path = require('path')

const file = path.join(process.cwd(), 'data', 'sample-catalog.json')
const port = process.env.PORT || 5454

const server = http.createServer((req, res) => {
  if (req.url === '/catalog') {
    try {
      const raw = fs.readFileSync(file, 'utf-8')
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(raw)
    } catch (err) {
      res.writeHead(500)
      res.end(JSON.stringify({ error: 'failed to read sample data' }))
    }
    return
  }

  res.writeHead(404)
  res.end('not found')
})

server.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Mock API serving /catalog on http://localhost:${port}`)
})
