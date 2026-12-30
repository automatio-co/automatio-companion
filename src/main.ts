import { InstanceBase, InstanceStatus, type SomeCompanionConfigField } from '@companion-module/base'
import { UpdateActions, type ActionsSchema } from './actions.js'
import { Api, ApiError } from './api.js'
import { GetConfigFields, type ModuleConfig, type ModuleSecrets } from './config.js'
import { UpdateFeedbacks, type FeedbacksSchema } from './feedbacks.js'
import { UpdatePresets } from './presets.js'
import { Slots, SLOT_COUNT } from './slots.js'
import { UpgradeScripts } from './upgrades.js'
import { UpdateVariableDefinitions, type VariablesSchema } from './variables.js'

export type ModuleSchema = {
	config: ModuleConfig
	secrets: ModuleSecrets
	actions: ActionsSchema
	feedbacks: FeedbacksSchema
	variables: VariablesSchema
}

export { UpgradeScripts }

const RETRY_MS = 30_000

export default class ModuleInstance extends InstanceBase<ModuleSchema> {
	api = new Api('')
	#retry: NodeJS.Timeout | undefined

	readonly slots = new Slots({
		onChange: (number, { status, answer }) => {
			this.setVariableValues({ [`status_${number}`]: status, [`answer_${number}`]: answer })
			this.checkFeedbacks('slot_status')
		},
		log: (level, message) => this.log(level, message),
	})

	async init(_config: ModuleConfig, _isFirstInit: boolean, secrets: ModuleSecrets): Promise<void> {
		UpdateActions(this)
		UpdateFeedbacks(this)
		UpdatePresets(this)
		UpdateVariableDefinitions(this)
		for (let number = 1; number <= SLOT_COUNT; number++) this.slots.clear(number)
		this.#connect(secrets)
	}

	async destroy(): Promise<void> {
		clearTimeout(this.#retry)
		this.slots.stop()
	}

	async configUpdated(_config: ModuleConfig, secrets: ModuleSecrets): Promise<void> {
		// The presets hold the name of the connection, which may be what has changed.
		UpdatePresets(this)
		this.#connect(secrets)
	}

	getConfigFields(): SomeCompanionConfigField[] {
		return GetConfigFields()
	}

	#connect(secrets: ModuleSecrets | undefined): void {
		clearTimeout(this.#retry)
		const key = secrets?.key?.trim() ?? ''
		this.api = new Api(key)
		if (!key) {
			this.updateStatus(InstanceStatus.BadConfig, 'Add your API key')
			return
		}
		this.updateStatus(InstanceStatus.Connecting)
		void this.#testKey(this.api)
	}

	async #testKey(api: Api): Promise<void> {
		try {
			await api.testKey()
			if (api === this.api) this.updateStatus(InstanceStatus.Ok)
		} catch (error) {
			if (api !== this.api) return
			const { message, isPassing } = error as ApiError
			if (!isPassing) {
				this.updateStatus(InstanceStatus.AuthenticationFailure, message)
				return
			}
			this.updateStatus(InstanceStatus.ConnectionFailure, message)
			this.#retry = setTimeout(() => void this.#testKey(api), RETRY_MS)
		}
	}
}
