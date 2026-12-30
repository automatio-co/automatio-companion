import { generateEslintConfig } from '@companion-module/tools/eslint/config.mjs'

const config = await generateEslintConfig({
	enableTypescript: true,
})

// The tests read the built files, and e2e/run.sh installs Playwright only for its own run
export default [
	...config,
	{ files: ['test/**', 'e2e/**'], rules: { 'n/no-unpublished-import': 'off', 'n/no-missing-import': 'off' } },
]
