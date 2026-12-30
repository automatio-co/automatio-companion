// Answers in place of automatio.ai while GitHub Actions works through the module in the real Companion.
import { createServer } from 'node:http'

const started = new Map()

createServer(async (request, response) => {
	let body = ''
	for await (const chunk of request) body += chunk
	const send = (answer, status = 200) => {
		response.writeHead(status, { 'Content-Type': 'application/json' })
		response.end(JSON.stringify(answer))
	}
	console.log(request.method, request.url, body.slice(0, 200))
	if (request.headers.authorization !== 'Bearer test-key') return send({ error: 'This key does not work' }, 401)
	if (request.url === '/api/v1/me') return send({ balance: 1000 })
	if (request.url === '/api/v1/tools/web_search') {
		return send({ data: { results: [{ title: 'Trade show opens in Berlin', url: 'https://example.com' }] } })
	}
	if (request.method === 'POST') {
		const jobId = `job-${started.size + 1}`
		started.set(jobId, Date.now())
		return send({ jobId, status: 'running' })
	}
	const jobId = request.url.split('/').pop()
	const isDone = Date.now() - started.get(jobId) > 6000
	send({ jobId, status: isDone ? 'completed' : 'running', result: isDone ? 'Version 32, 12 December' : null })
}).listen(8765)
