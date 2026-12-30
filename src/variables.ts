import type ModuleInstance from './main.js'
import { SLOT_COUNT } from './slots.js'

export type VariablesSchema = {
	[variable: `status_${number}` | `answer_${number}`]: string
}

export function UpdateVariableDefinitions(self: ModuleInstance): void {
	const definitions: Record<string, { name: string }> = {}
	for (let number = 1; number <= SLOT_COUNT; number++) {
		definitions[`status_${number}`] = { name: `Slot ${number}: empty, running, done or failed` }
		definitions[`answer_${number}`] = { name: `Slot ${number}: answer, or what went wrong` }
	}
	self.setVariableDefinitions(definitions)
}
