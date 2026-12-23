# mux

One command for the panes of [Rex](https://www.superlogical.com/rex) and [Herdr](https://herdr.dev), and the things I built on it.

```text
mux side -- nvim notes.md     open a pane beside this one
mux tab -- htop               open a tab
mux edit notes.md             open $EDITOR beside this pane and wait for it
mux ls | read | send | close  look at the other panes and use them
```

It finds the multiplexer it runs in, so scripts can call it in both.

| | |
|---|---|
| `bin/mux` | the command |
| `skills/multiplexer` | tells agents how to use it |
| `skills/retro` | looks back on a session and proposes changes to the agent's environment |
| `extensions/pi`, `cc`, `agy` | `/retrofork` and sideprompt for Pi, Claude Code and Antigravity |

`/retrofork [focus]` forks the session into a pane beside it and runs the `retro` skill there. Sideprompt opens the prompt in `$EDITOR` in a pane beside the agent, and puts the text back in the box when you quit. You can scroll through the conversation meanwhile.

| | `/retrofork` | sideprompt |
|---|---|---|
| Pi | yes | `ctrl+g` |
| Claude Code | yes | `ctrl+g` |
| Antigravity | yes, but its confirmation looks like an error | `ctrl+g`. New output waits until you quit the editor, but you can scroll |

## Install

```sh
git clone https://github.com/Vzlentin/mux && ./mux/setup
pi install https://github.com/Vzlentin/mux
ln -s "$PWD/mux/extensions/cc" ~/.claude/skills/mux
agy plugin install ./mux/extensions/agy
```

`setup` links `mux`, and the skills into `~/.agents/skills` and `~/.claude/skills`. The other lines add the extensions for Pi, Claude Code and Antigravity. Skip the ones you don't need.

Sideprompt needs `ctrl+g` to be free in Pi, in `~/.pi/agent/keybindings.json`:

```json
"app.editor.external": [],
"tui.altScreen.searchNext": "enter"
```

In Antigravity it needs `"editor": "mux edit"` in `~/.gemini/antigravity-cli/settings.json`.

`mux` needs `jq`, the extension for Antigravity and the `retro` skill need Python 3.11. `retro` finds a session by topic with [recall](https://github.com/Vzlentin/recall) when it is installed.
