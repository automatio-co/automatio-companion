import { combineRgb, type CompanionPresetDefinitions, type CompanionPresetSection } from '@companion-module/base'
import type { ModuleSchema } from './main.js'
import type ModuleInstance from './main.js'
import type { SlotStatus } from './slots.js'

const WHITE = combineRgb(255, 255, 255)
const BLACK = combineRgb(0, 0, 0)

const COLOURS: [SlotStatus, number][] = [
	['running', combineRgb(37, 99, 235)],
	['done', combineRgb(21, 128, 61)],
	['failed', combineRgb(185, 28, 28)],
]

type Preset = NonNullable<CompanionPresetDefinitions<ModuleSchema>[string]>
type Step = Extract<Preset, { type: 'simple' }>['steps'][number]

const coloursOf = (slot: number): Extract<Preset, { type: 'simple' }>['feedbacks'] =>
	COLOURS.map(([status, bgcolor]) => ({
		feedbackId: 'slot_status',
		options: { slot, status },
		style: { bgcolor, color: WHITE },
	}))

const button = (name: string, text: string, slot: number, down: Step['down'], preview = text): Preset => ({
	type: 'simple',
	name,
	previewStyle: { text: preview },
	style: { text, size: 'auto', color: WHITE, bgcolor: BLACK },
	steps: [{ down, up: [] }],
	feedbacks: coloursOf(slot),
})

export function UpdatePresets(self: ModuleInstance): void {
	const answer = (slot: number): string => `$(${self.label}:answer_${slot})`

	const presets: CompanionPresetDefinitions<ModuleSchema> = {
		task: button('Ask the agent', 'Ask the agent', 1, [
			{
				actionId: 'run_task',
				options: { goal: 'Find the newest stable version of OBS Studio and its release date', words: 12, slot: 1 },
			},
		]),
		task_answer: button('Answer of slot 1', answer(1), 1, [], 'Answer of slot 1'),
		search: button('Search the web', 'Search the web', 2, [
			{ actionId: 'web_search', options: { query: 'live event production news', count: 1, slot: 2 } },
		]),
		search_answer: button('Answer of slot 2', answer(2), 2, [], 'Answer of slot 2'),
		clear: button('Clear slot 1', 'Clear slot 1', 1, [{ actionId: 'clear_slot', options: { slot: 1 } }]),
	}

	const structure: CompanionPresetSection<ModuleSchema>[] = [
		{
			id: 'agent',
			name: 'Agent',
			definitions: [
				{
					id: 'task',
					name: 'A task',
					type: 'simple',
					description:
						'One button starts the task, the other shows the answer. Blue: running, green: done, red: failed.',
					presets: ['task', 'task_answer', 'clear'],
				},
				{
					id: 'search',
					name: 'A web search',
					type: 'simple',
					description: 'One button searches, the other shows the title of the first result.',
					presets: ['search', 'search_answer'],
				},
			],
		},
	]

	self.setPresetDefinitions(structure, presets)
}
