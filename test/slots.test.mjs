import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ApiError } from '../dist/api.js'
import { goalWithLimit, Slots } from '../dist/slots.js'

const RUNNING = { jobId: 'job-1', status: 'running' }
const DONE = { jobId: 'job-1', status: 'completed', result: ' Version 32 \n' }

function slotsWith(answers) {
	const calls = []
	const changes = []
	const next =
		(name) =>
		async (...given) => {
			calls.push([name, ...given])
			const answer = answers.shift()
			if (answer instanceof Error) throw answer
			return answer
		}
	const api = { startTask: next('start'), getTask: next('get'), search: next('search') }
	const slots = new Slots({
		onChange: (number, slot) => changes.push([number, slot.status, slot.answer]),
		log: () => {},
		pause: () => 5,
	})
	return { api, calls, changes, slots }
}

test('a remark before the answer is not shown', async () => {
	const { api, slots } = slotsWith([
		RUNNING,
		{ ...DONE, result: 'I have the facts. Here is the text:\n\n=== TEXT ===\n\nVersion 32\n' },
	])
	await slots.runTask(api, 1, 'Newest version?', 5)
	assert.equal(slots.get(1).answer, 'Version 32')
	assert.match(goalWithLimit('x', 0), /=== TEXT ===/)
})

test('a task goes from the press to the answer', async () => {
	const { api, calls, changes, slots } = slotsWith([RUNNING, RUNNING, DONE])
	await slots.runTask(api, 3, ' Which version? ', 12)
	assert.deepEqual(changes, [
		[3, 'running', ''],
		[3, 'done', 'Version 32'],
	])
	assert.match(calls[0][1], /^Which version\?\n\n.*at most 12 words\. .*=== TEXT ===/s)
	assert.deepEqual(calls[1], ['get', 'job-1'])
	assert.doesNotMatch(goalWithLimit('x', 0), /words/)
})

test('a second press while the slot works starts nothing', async () => {
	const { api, calls, slots } = slotsWith([RUNNING, DONE])
	await Promise.all([slots.runTask(api, 1, 'a', 0), slots.runTask(api, 1, 'a', 0)])
	assert.equal(calls.filter(([name]) => name === 'start').length, 1)
})

test('a lost answer asks again for the same task', async () => {
	const { api, calls, slots } = slotsWith([new ApiError('busy', 502), RUNNING, new ApiError('lost'), DONE])
	await slots.runTask(api, 1, 'a', 0)
	assert.equal(calls[0][2], calls[1][2])
	assert.equal(slots.get(1).status, 'done')
})

test('a refusal is shown and not repeated', async () => {
	const { api, calls, slots } = slotsWith([new ApiError('No credits left. Add credits.', 402)])
	await slots.runTask(api, 1, 'a', 0)
	assert.deepEqual(slots.get(1), { status: 'failed', answer: 'No credits left. Add credits.' })
	assert.equal(calls.length, 1)
})

test('every end that is not an answer says so', async () => {
	for (const [task, answer] of [
		[{ status: 'failed', result: null }, /failed/],
		[{ status: 'cancelled' }, /stopped/],
		[{ status: 'awaiting_input', result: 'Which one?' }, /question/],
		[{ status: 'completed', result: '' }, /without an answer/],
	]) {
		const { api, slots } = slotsWith([{ jobId: 'job-1', ...task }])
		await slots.runTask(api, 1, 'a', 0)
		assert.equal(slots.get(1).status, 'failed')
		assert.match(slots.get(1).answer, answer)
	}
})

test('clearing a working slot forgets its answer, and the slot takes a new task', async () => {
	const { api, slots } = slotsWith([RUNNING, RUNNING, { ...DONE, result: 'new' }])
	const first = slots.runTask(api, 1, 'a', 0)
	await new Promise((resolve) => setTimeout(resolve, 1))
	slots.clear(1)
	const second = slots.runTask(api, 1, 'b', 0)
	await Promise.all([first, second])
	assert.deepEqual(slots.get(1), { status: 'done', answer: 'new' })
})

test('a search puts the titles into the slot', async () => {
	const { api, slots } = slotsWith([[{ title: 'One' }, { title: 'Two' }, { title: 'Three' }], []])
	await slots.search(api, 2, 'desks', 2)
	assert.equal(slots.get(2).answer, 'One\nTwo')
	await slots.search(api, 2, 'nothing', 2)
	assert.deepEqual(slots.get(2), { status: 'failed', answer: 'Nothing found' })
	await slots.search(api, 2, ' ', 2)
	assert.equal(slots.get(2).answer, 'The search is empty')
})
