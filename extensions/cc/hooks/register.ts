/**
 * `/retrofork [<focus>]` forks this session into a new Claude in a pane beside it, where the retro skill runs.
 *
 * `ctrl+shift+g` opens the editor of the user on the prompt in a pane beside Claude, and clears the box. The box gets
 * the edited text when the editor exits with 0, else the prompt it had. A second `ctrl+shift+g` ends the wait and puts
 * the prompt back. The prompt file then stays, for an editor that is still open.
 */
import type { EngineInterface, Register } from "claude-code";

/** Ends the wait for the editor that is open. */
let reclaim: (() => void) | undefined;

export const register: Register = (on) => {
  on("session.start", async ($, e, next) => {
    await $.command.register({
      name: "retrofork",
      description: "Fork this session into a pane beside it and run the retro there, with an optional focus",
      argumentHint: "[focus]",
    });

    return next(e);
  });

  on("command.run", { command: "retrofork" }, async ($, e) => ({
    text: await retrofork($, e.args),
    isTextDisplayOnly: true,
  }));

  // A key hook has 50 ms to answer, so the edit runs on after it.
  on("ui.key", { component: "Prompt", key: "g", ctrl: true, shift: true }, ($) => {
    if (reclaim === undefined) {
      void sideprompt($).catch((error) => $.ui.toast(`Sideprompt: ${error}`));
    } else {
      reclaim();
    }

    return {};
  });
};

async function retrofork($: EngineInterface, focus: string): Promise<string> {
  // `claude --resume` finds no session before the first message.
  const messages = await $.session.messages({ last: 1 });
  if ("deny" in messages || messages.length === 0) return "/retrofork needs a message in this session first";

  const config = await $.env.get("CLAUDE_CONFIG_DIR");
  const env = config ? [`CLAUDE_CONFIG_DIR=${config}`] : [];
  const fork = ["claude", "--resume", await $.session.id(), "--fork-session", `/retro ${focus}`.trim()];
  const placed = await $.process.run([...(await mux($)), "side", "--", "env", ...env, ...fork]);

  return placed.exitCode === 0
    ? "The retro runs in the pane beside this one"
    : `/retrofork: ${placed.stderr.trim() || `exit code ${placed.exitCode}`}`;
}

async function sideprompt($: EngineInterface): Promise<void> {
  const reclaimed = new Promise<"reclaimed">((resolve) => {
    reclaim = () => resolve("reclaimed");
  });

  try {
    const { text: stash } = await $.prompt.read();
    const dir = (await $.process.run(["mktemp", "-d"])).stdout.trim();
    const file = `${dir}/prompt.md`;
    await $.fs.write(file, stash);
    await $.prompt.fill({ text: "" });

    const edit = $.process.spawn({ argv: [...(await mux($)), "edit", file] });
    const end = await Promise.race([reclaimed, finish(edit)]);

    if (end === "reclaimed") {
      await $.prompt.fill({ text: stash });
      void edit.return?.(undefined as never);

      return;
    }

    const text = end.code === 0 ? (await $.fs.read(file)).replace(/\n$/u, "") : stash;
    await $.prompt.fill({ text });
    await $.process.run(["rm", "-r", dir]);

    if (end.code !== 0) $.ui.toast(`Sideprompt: ${end.stderr.trim() || `the editor exited with ${end.code}`}`);
  } finally {
    reclaim = undefined;
  }
}

/** The exit code of `edit` and what it wrote to stderr. */
async function finish(edit: ReturnType<EngineInterface["process"]["spawn"]>) {
  let stderr = "";

  for (;;) {
    const piece = await edit.next();
    if (piece.done) return { code: piece.value.code, stderr };
    if (piece.value.stream === "stderr") stderr += piece.value.text;
  }
}

/** The words of `MULTIPLEXER`, or `mux` when unset. */
async function mux($: EngineInterface): Promise<string[]> {
  const words = ((await $.env.get("MULTIPLEXER")) ?? "").split(/\s+/u).filter((word) => word !== "");

  return words.length > 0 ? words : ["mux"];
}
