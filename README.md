# Automatio for viaSocket

The source of the Automatio app on [viaSocket](https://viasocket.com): one connection with an API key and six actions (Run Task, Get Task, List Tasks, Search Web, Read Page, Take Screenshot).

- `src/plug.mjs`: the app, as viaSocket's Developer Hub takes it
- `src/save.mjs`: saves it as a draft
- `src/publish.mjs`: publishes the drafts

Sign in first with `npx -y viasocket-apps login`. It writes a token to `.env`, which is not part of this repository.

[Automatio](https://automatio.ai) is one AI agent for automation, coding and research, in one chat. Support: support@automatio.ai. License: MIT.
