## Automatio: AI Agent

Give an AI agent a task with a button, and show its answer on a button. The agent works in the cloud: it reads the web, compares sources and writes the answer. A web search with one press is there too.

### Set up

1. Sign up at [automatio.ai](https://automatio.ai). It is free and starts with 1,000 credits, with no card. Paid plans start at $18 a month.
2. On automatio.ai open **Integrations**, **API Keys** and generate a key. Tick **Agent runs** for tasks and **Data tools** for searches. **Max credits per job** limits what one task can spend.
3. Paste the key into this connection and save. The connection turns green when the key works.

### Slots

An answer goes into one of 8 slots. Each slot has two variables:

| Variable                | Content                                |
| ----------------------- | -------------------------------------- |
| `$(automatio:answer_1)` | the answer, or what went wrong         |
| `$(automatio:status_1)` | `empty`, `running`, `done` or `failed` |

Replace `automatio` with the label of your connection, and `1` with the number of the slot.

### Actions

- **Give the agent a task**: write the task in plain words. Variables work in it, for example `Name three facts about $(custom:guest) that a host can use`. **Longest answer in words** keeps the answer short enough for a button. A task takes from ten seconds to many minutes.
- **Search the web**: puts the titles of the first results into the slot, one per line. Takes a few seconds.
- **Clear a slot**: empties the slot. A task that is running goes on at automatio.ai, but its answer is not shown here.

A press on a slot that is still working does nothing, so a double press never starts two tasks.

### Feedback

- **Slot: status**: changes the look of a button while the slot is running, done or failed.

### Presets

**A task** and **A web search** each have a button that starts and a button that shows the answer: blue while it works, green when done, red when it failed.

### Good to know

- Tasks and searches use credits of your Automatio account.
- The module sends your task or search to automatio.ai when a button starts it, and nothing else about your show. [Privacy policy](https://automatio.ai/privacy)
- An AI writes the answers. Check a fact before it goes on air.
- After a restart of Companion the slots are empty. The tasks and their answers stay in your account at automatio.ai.

Help: support@automatio.ai
