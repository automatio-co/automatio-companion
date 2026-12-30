import type { SomeCompanionConfigField } from '@companion-module/base'

export type ModuleConfig = Record<string, never>

export type ModuleSecrets = {
	key?: string
}

export function GetConfigFields(): SomeCompanionConfigField[] {
	return [
		{
			type: 'static-text',
			id: 'about',
			label: 'API key',
			width: 12,
			value:
				'Sign up at automatio.ai (free, 1,000 credits, no card), open Integrations, API Keys, and generate a key. Tick "Agent runs" for tasks and "Data tools" for searches. "Max credits per job" limits what one task can spend.',
		},
		{
			type: 'secret-text',
			id: 'key',
			label: 'Key',
			width: 12,
		},
	]
}
