import type { CompanionInputFieldDropdown } from '@companion-module/base'
import type ModuleInstance from './main.js'
import { SLOT_COUNT } from './slots.js'

export type ActionsSchema = {
	run_task: { options: { goal: string; words: number; slot: number } }
	web_search: { options: { query: string; count: number; slot: number } }
	clear_slot: { options: { slot: number } }
}

export const slotField = (tooltip: string): CompanionInputFieldDropdown<'slot', number> => ({
	id: 'slot',
	type: 'dropdown',
	label: 'Slot',
	tooltip,
	default: 1,
	choices: Array.from({ length: SLOT_COUNT }, (_, index) => ({ id: index + 1, label: `Slot ${index + 1}` })),
})

const answerSlot = slotField('The answer goes into the variables of this slot')

export function UpdateActions(self: ModuleInstance): void {
	self.setActionDefinitions({
		run_task: {
			name: 'Give the agent a task',
			description: 'The agent works in the cloud, for ten seconds to many minutes. Uses credits.',
			options: [
				{ id: 'goal', type: 'textinput', label: 'Task', default: '', useVariables: true, multiline: true },
				{
					id: 'words',
					type: 'number',
					label: 'Longest answer in words (0 = no limit)',
					default: 12,
					min: 0,
					max: 1000,
					asInteger: true,
					clampValues: true,
				},
				answerSlot,
			],
			// Companion waits for an action only a few seconds, so the work goes on without it.
			callback: ({ options }) => {
				void self.slots.runTask(self.api, options.slot, options.goal, options.words)
			},
		},
		web_search: {
			name: 'Search the web',
			description: 'Puts the titles of the first results into the slot, one per line. Uses credits.',
			options: [
				{ id: 'query', type: 'textinput', label: 'Search for', default: '', useVariables: true },
				{
					id: 'count',
					type: 'number',
					label: 'Results',
					default: 1,
					min: 1,
					max: 10,
					asInteger: true,
					clampValues: true,
				},
				answerSlot,
			],
			callback: ({ options }) => {
				void self.slots.search(self.api, options.slot, options.query, options.count)
			},
		},
		clear_slot: {
			name: 'Clear a slot',
			description:
				'Empties the slot. A task that is running goes on at automatio.ai, but its answer is not shown here.',
			options: [slotField('The slot to empty')],
			callback: ({ options }) => self.slots.clear(options.slot),
		},
	})
}
