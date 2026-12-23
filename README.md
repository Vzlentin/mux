# mux

One command for the panes of [Rex](https://www.superlogical.com/rex) and [Herdr](https://herdr.dev), and the things I built on it.

```text
mux side -- nvim notes.md     open a pane beside this one
mux tab -- htop               open a tab
mux edit notes.md             open $EDITOR beside this pane and wait for it
mux ls | read | send | close  look at the other panes and use them
```

Scripts call it through `$MULTIPLEXER`, the way they call `$EDITOR`. It finds the multiplexer it runs in.

| | |
|---|---|
| `bin/mux` | the command |
| `bin/agent-stops` | prints a line each time an agent stops in Rex or Herdr: agent, session |
| `skills/multiplexer` | tells agents how to use it |
| `extensions/pi`, `cc`, `agy` | `/retrofork` and sideprompt for Pi, Claude Code and Antigravity |
| [`recall`](recall/README.md) | search everything that was said in any agent session |

`/retrofork [focus]` forks the session into a pane beside it and runs the `retro` skill there. Sideprompt opens the prompt in `$EDITOR` in a pane beside the agent, and puts the text back in the box when you quit.

| | `/retrofork` | sideprompt |
|---|---|---|
| Pi | yes | `ctrl+shift+g` |
| Claude Code | yes | `ctrl+shift+g` |
| Antigravity | yes, but its confirmation looks like an error | `ctrl+g`, and the agent's screen freezes until you quit the editor |

## Install

```sh
git clone https://github.com/Vzlentin/mux && ./mux/setup
pi install https://github.com/Vzlentin/mux
ln -s "$PWD/mux/extensions/cc" ~/.claude/skills/mux
agy plugin install ./mux/extensions/agy
npx skills add Vzlentin/mux -g -a pi -s multiplexer -y
```

`setup` links `mux`, `agent-stops` and `recall`. The other lines add the extensions for Pi, Claude Code and Antigravity, and the skill. Skip the ones you don't need.

For sideprompt in Antigravity, set `"editor": "mux edit"` in `~/.gemini/antigravity-cli/settings.json`.

`mux` needs `jq`, the rest needs Python 3.11. `recall` needs [direnv](https://direnv.net) to send sessions to a server.

`/retrofork` needs a skill named `retro`, which is not in this repo. Claude Code looks for it in `~/.claude/skills`, the other two in `~/.agents/skills`.
