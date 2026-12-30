import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { Api } from '../dist/api.js'

const realFetch = globalThis.fetch
const answerWith = (status, body) => {
	const calls = []
	globalThis.fetch = async (url, options) => {
		calls.push({ url, ...options })
		return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status })
	}
	return calls
}
afterEach(() => {
	globalThis.fetch = realFetch
})

test('sends the key and the task', async () => {
	const calls = answerWith(200, { jobId: 'job-1', status: 'running' })
	await new Api(' key ').startTask('goal', 'request-1')
	assert.equal(calls[0].url, 'https://automatio.ai/api/v1/agent')
	assert.equal(calls[0].headers.Authorization, 'Bearer key')
	assert.deepEqual(JSON.parse(calls[0].body), { goal: 'goal', idempotencyKey: 'request-1' })
})

test('reads the results of a search', async () => {
	answerWith(200, { data: { results: [{ title: 'One', url: 'https://example.com' }] } })
	assert.equal((await new Api('key').search('x'))[0].title, 'One')
})

test('a refusal says what to do', async () => {
	answerWith(402, { error: 'No credits left', remedy: { action: 'Add credits.' } })
	await assert.rejects(new Api('key').testKey(), {
		message: 'No credits left. Add credits.',
		status: 402,
		isPassing: false,
	})
})

test('no answer, a page in place of an answer, no key', async () => {
	globalThis.fetch = async () => {
		throw new TypeError('offline')
	}
	await assert.rejects(new Api('key').testKey(), { message: 'Could not reach automatio.ai', isPassing: true })
	answerWith(502, '<html>')
	await assert.rejects(new Api('key').testKey(), { status: 502, isPassing: true })
	const calls = answerWith(200, {})
	await assert.rejects(new Api('').testKey(), { status: 401 })
	assert.equal(calls.length, 0)
})
