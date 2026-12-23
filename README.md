# mux

One command for the panes of [Rex](https://www.superlogical.com/rex) and [Herdr](https://herdr.dev), and the things I built on it.

```text
mux side -- nvim notes.md     open a pane beside this one
mux tab -- htop               open a tab
mux ls | read | send | close  look at the other panes and use them
mux watch                     print a line each time an agent stops: agent, session
```

Scripts call it through `$MULTIPLEXER`, the way they call `$EDITOR`. It finds the multiplexer it runs in.

| | |
|---|---|
| `bin/mux` | the command |
| `skills/multiplexer` | tells agents how to use it |
| `extensions/retrofork.ts` | Pi: `/retrofork` forks the session into a pane beside it and runs the `retro` skill there |
| `extensions/sideprompt.ts` | Pi: `ctrl+shift+g` edits the prompt in `$EDITOR` in a pane beside Pi |
| [`recall`](recall/README.md) | search everything that was said in any agent session |

## Install

```sh
git clone https://github.com/Vzlentin/mux && ./mux/setup
pi install https://github.com/Vzlentin/mux
npx skills add Vzlentin/mux -g -a pi -s multiplexer -y
```

`setup` links `mux` and `recall`. The other two lines add the Pi extensions and the skill, skip them if you don't need them.

It needs `jq` and Python 3.11. `recall` needs [direnv](https://direnv.net) to send sessions to a server. `mux watch` needs Bash 5, which macOS doesn't ship.

`/retrofork` needs a skill named `retro`, which is not in this repo.
