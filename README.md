# companion-module-automatio-agent

A [Bitfocus Companion](https://bitfocus.io/companion) module for [Automatio](https://automatio.ai): a button gives an AI agent a task or searches the web, and another button shows the answer.

![Four buttons in Companion: a finished task with its answer and a finished search with its first result](./docs/buttons.png)

The picture is from the automatic test and shows its test answers. The first button runs the action **Give the agent a task** with the text `Find the newest stable version of OBS Studio and its release date` and at most 12 words. The answer is in `$(Automatio:answer_1)`.

See [HELP.md](./companion/HELP.md) for the set-up and all actions, and [LICENSE](./LICENSE) (MIT).

## Develop

```sh
yarn            # install
yarn dev        # compile on every change
yarn test       # build and unit tests
yarn lint
e2e/run.sh      # needs Docker: adds the module to a real Companion, presses the buttons, takes pictures
```

`e2e/stand-in.mjs` answers in place of automatio.ai, so the tests need no key and no credits.
