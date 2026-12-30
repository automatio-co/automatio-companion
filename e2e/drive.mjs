// Works through the module in a running Companion as a person does, and takes pictures. See run.sh.
import { chromium } from 'playwright'

const HOME = 'http://127.0.0.1:8000'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } })
page.setDefaultTimeout(15_000)
let pictures = 0
const shot = async (name) => page.screenshot({ path: `pictures/${++pictures}-${name}.png` })

const variable = async (name) => (await fetch(`${HOME}/api/variable/Automatio/${name}/value`)).text()
const press = async (row, column) => fetch(`${HOME}/api/location/1/${row}/${column}/press`, { method: 'POST' })
const waitFor = async (what, check, seconds = 30) => {
	for (let left = seconds * 4; left > 0; left--) {
		if (await check()) return console.log('ok:', what)
		await page.waitForTimeout(250)
	}
	throw new Error(`Not seen: ${what}`)
}

try {
	await page.goto(`${HOME}/connections`)
	for (const title of ['Welcome to Companion', "What's New in Companion"]) {
		const news = page.getByRole('dialog', { name: title })
		await news.getByRole('button', { name: 'Close modal' }).click()
		await news.waitFor({ state: 'hidden' })
	}
	await page
		.getByPlaceholder(/search|filter/i)
		.last()
		.fill('automatio')
	await page.locator('body').getByText('Automatio: AI Agent').first().waitFor()
	await page.getByRole('button', { name: 'Add', exact: true }).first().click()
	const adding = page.getByRole('dialog')
	await adding.getByRole('button', { name: 'Add', exact: true }).click()
	const key = page.getByLabel('Key', { exact: true })
	await key.waitFor()
	await key.fill('wrong-key')
	await page.getByRole('button', { name: 'Save' }).click()
	await page
		.locator('.connection-status-warn, [data-icon="triangle-exclamation"], [data-icon="exclamation-triangle"]')
		.first()
		.waitFor()
	await shot('wrong-key')
	await key.fill('test-key')
	await page.getByRole('button', { name: 'Save' }).click()
	await page.locator('[data-icon="circle-check"], [data-icon="check-circle"]').first().waitFor()
	await shot('connection')
	await page.goto(`${HOME}/buttons/1`)
	await page.waitForTimeout(2000)
	await page
		.getByRole('tab', { name: 'Presets' })
		.or(page.getByText('Presets', { exact: true }))
		.first()
		.click()
	await page.waitForTimeout(2000)
	await page.getByText('5 presets').click()
	await page.getByText('Agent', { exact: true }).click()
	await page.waitForTimeout(2000)
	await shot('preset-list')
	const place = async (preset, row, column) => {
		const from = await page.getByRole('button', { name: preset }).last().boundingBox()
		const to = await page.locator(`.button-border[title="1/${row}/${column}"]`).first().boundingBox()
		await page.mouse.move(from.x + 30, from.y + 40)
		await page.mouse.down()
		await page.mouse.move(to.x + 30, to.y + 40, { steps: 20 })
		await page.waitForTimeout(500)
		await page.mouse.up()
		await page.waitForTimeout(1000)
	}
	await place('Ask the agent', 0, 1)
	await place('Answer of slot 1', 0, 2)
	await place('Search the web', 1, 1)
	await place('Answer of slot 2', 1, 2)
	await shot('placed')
	await press(0, 1)
	await press(1, 1)
	await waitFor('the task is running', async () => (await variable('status_1')) === 'running')
	await waitFor('the result of the search', async () => (await variable('answer_2')) === 'Trade show opens in Berlin')
	await page.waitForTimeout(1500)
	await shot('running')
	await waitFor('the answer of the task', async () => (await variable('answer_1')) === 'Version 32, 12 December')
	await page.waitForTimeout(1500)
	await shot('done')
	await page.goto(`${HOME}/variables/connection/Automatio`)
	await page.waitForTimeout(2000)
	await shot('variables')
} catch (error) {
	console.log('FAILED', error)
	await shot('failed')
	process.exitCode = 1
}
await browser.close()
