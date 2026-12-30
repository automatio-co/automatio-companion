import { combineRgb } from '@companion-module/base'
import { slotField } from './actions.js'
import type ModuleInstance from './main.js'
import type { SlotStatus } from './slots.js'

export type FeedbacksSchema = {
	slot_status: { type: 'boolean'; options: { slot: number; status: SlotStatus } }
}

export function UpdateFeedbacks(self: ModuleInstance): void {
	self.setFeedbackDefinitions({
		slot_status: {
			name: 'Slot: status',
			description: 'Changes the button while a slot is running, done, failed or empty',
			type: 'boolean',
			defaultStyle: { bgcolor: combineRgb(37, 99, 235), color: combineRgb(255, 255, 255) },
			options: [
				slotField('The slot to look at'),
				{
					id: 'status',
					type: 'dropdown',
					label: 'Status',
					default: 'running',
					choices: [
						{ id: 'running', label: 'Running' },
						{ id: 'done', label: 'Done' },
						{ id: 'failed', label: 'Failed' },
						{ id: 'empty', label: 'Empty' },
					],
				},
			],
			callback: ({ options }) => self.slots.get(options.slot).status === options.status,
		},
	})
}
