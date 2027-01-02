import { randomUUID } from 'node:crypto'
import { ApiError, type Api, type Task } from './api.js'

export const SLOT_COUNT = 8

export type SlotStatus = 'empty' | 'running' | 'done' | 'failed'

export interface Slot {
	status: SlotStatus
	answer: string
}

export interface SlotsOptions {
	/** Called each time a slot has changed. */
	onChange: (number: number, slot: Slot) => void
	log: (level: 'info' | 'warn' | 'error', message: string) => void
	/** Milliseconds between two looks at a running task, by how long it has been running. */
	pause?: (runningForMs: number) => number
}

const LONGEST_RUN_MS = 3 * 60 * 60 * 1000
const START_ATTEMPTS = 3

const pauseByAge = (runningForMs: number): number => (runningForMs < 60_000 ? 3_000 : 10_000)

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error))

/** An agent can begin with a remark about its work. The line separates that from the answer. */
const LINE = /^[ \t*`]*={3,}[ \t]*TEXT[ \t]*={3,}[ \t*`]*$/im

function textOnly(result: string): string {
	const line = LINE.exec(result)
	if (!line) return result.trim()
	return result.slice(line.index + line[0].length).trim() || result.slice(0, line.index).trim()
}

export function goalWithLimit(goal: string, words: number): string {
	const limit = words > 0 ? `, in at most ${words} words` : ''
	return `${goal.trim()}\n\nThe answer is shown on a small button. Give only the answer, as plain text without Markdown and without links${limit}. Write a line that holds only === TEXT === directly before the answer: what stands above that line is not shown.`
}

/**
 * Eight places for answers. A place that is working takes no second job, so a double press starts one task.
 */
export class Slots {
	readonly #options: SlotsOptions
	readonly #slots: Slot[] = Array.from({ length: SLOT_COUNT }, () => ({ status: 'empty', answer: '' }))
	/** One controller for each working slot; aborting it makes the slot forget its job. */
	readonly #working = new Map<number, AbortController>()

	constructor(options: SlotsOptions) {
		this.#options = options
	}

	get(number: number): Slot {
		return this.#slots[number - 1] ?? { status: 'empty', answer: '' }
	}

	clear(number: number): void {
		this.#working.get(number)?.abort()
		this.#working.delete(number)
		this.#set(number, 'empty', '')
	}

	/** Forgets every job without a report, for when the connection goes away. */
	stop(): void {
		for (const work of this.#working.values()) work.abort()
		this.#working.clear()
	}

	async runTask(api: Api, number: number, goal: string, words: number): Promise<void> {
		if (!goal.trim()) return this.#set(number, 'failed', 'The task is empty')
		await this.#work(number, async (signal) => {
			const task = await this.#start(api, goalWithLimit(goal, words), signal)
			return this.#follow(api, task, signal)
		})
	}

	async search(api: Api, number: number, query: string, count: number): Promise<void> {
		if (!query.trim()) return this.#set(number, 'failed', 'The search is empty')
		await this.#work(number, async () => {
			const hits = await api.search(query.trim())
			if (!hits.length) throw new Error('Nothing found')
			return hits
				.slice(0, count)
				.map((hit) => hit.title)
				.join('\n')
		})
	}

	#set(number: number, status: SlotStatus, answer: string): void {
		const slot = { status, answer }
		this.#slots[number - 1] = slot
		this.#options.onChange(number, slot)
	}

	async #work(number: number, job: (signal: AbortSignal) => Promise<string>): Promise<void> {
		if (this.#working.has(number)) {
			this.#options.log('info', `Slot ${number} is still working, so the press did nothing`)
			return
		}
		const work = new AbortController()
		this.#working.set(number, work)
		this.#set(number, 'running', '')
		try {
			const answer = await job(work.signal)
			if (!work.signal.aborted) this.#set(number, 'done', answer)
		} catch (error) {
			if (work.signal.aborted) return
			this.#options.log('error', `Slot ${number}: ${messageOf(error)}`)
			this.#set(number, 'failed', messageOf(error))
		} finally {
			if (this.#working.get(number) === work) this.#working.delete(number)
		}
	}

	async #start(api: Api, goal: string, signal: AbortSignal): Promise<Task> {
		const requestId = randomUUID()
		for (let attempt = 1; ; attempt++) {
			try {
				return await api.startTask(goal, requestId)
			} catch (error) {
				if (attempt === START_ATTEMPTS || !(error instanceof ApiError && error.isPassing)) throw error
				await this.#sleep(0, signal)
			}
		}
	}

	async #follow(api: Api, started: Task, signal: AbortSignal): Promise<string> {
		const since = Date.now()
		let task = started
		while (task.status === 'running') {
			const age = Date.now() - since
			if (age > LONGEST_RUN_MS) throw new Error('No answer after 3 hours. Look at the task on automatio.ai')
			await this.#sleep(age, signal)
			try {
				task = await api.getTask(started.jobId)
			} catch (error) {
				if (!(error instanceof ApiError && error.isPassing)) throw error
				this.#options.log('warn', `${error.message}, trying again`)
			}
		}
		if (task.status === 'awaiting_input') throw new Error('The agent has a question. Answer it on automatio.ai')
		if (task.status === 'cancelled') throw new Error('The task was stopped')
		if (task.status === 'failed') throw new Error(task.result?.trim() || 'The task failed')
		const answer = textOnly(task.result ?? '')
		if (!answer) throw new Error(task.resultWithheld ?? 'The task ended without an answer')
		return answer
	}

	async #sleep(ageMs: number, signal: AbortSignal): Promise<void> {
		const pause = (this.#options.pause ?? pauseByAge)(ageMs)
		await new Promise<void>((resolve, reject) => {
			const stop = (): void => {
				clearTimeout(timer)
				reject(new Error('Cleared'))
			}
			const timer = setTimeout(() => {
				signal.removeEventListener('abort', stop)
				resolve()
			}, pause)
			if (signal.aborted) stop()
			else signal.addEventListener('abort', stop, { once: true })
		})
	}
}
