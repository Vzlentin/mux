/**
 * Sideprompt, the shortcut `ctrl+shift+g`: it opens the editor of the user on the prompt in a pane beside Pi, and moves
 * the focus there. Pi keeps the prompt and clears the box. When the editor exits with 0, the edited text goes in the
 * box. When the editor fails or the pane closes, the kept prompt goes back in the box. A second `ctrl+shift+g` while
 * the pane is open opens no pane: it ends the wait and puts the kept prompt back, so a pane that wrote no code, such as
 * one killed with `kill -9`, does not hold the prompt. The prompt file stays for an editor that is still open.
 */
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { mux } from "./mux.ts";

/** Why an edit ended before its pane: a second `ctrl+shift+g` gives the kept prompt back, the end of the session leaves the box. */
type End = "reclaim" | "shutdown";

/** Registers the shortcut `ctrl+shift+g`. */
export default function sidepromptExtension(pi: ExtensionAPI): void {
	// The edit that is open. A second `ctrl+shift+g` and the end of the session abort it, with an `End` as the reason.
	let open: AbortController | undefined;

	pi.on("session_shutdown", () => open?.abort("shutdown" satisfies End));

	pi.registerShortcut("ctrl+shift+g", {
		description: "Edit the prompt in $EDITOR in a pane beside Pi",
		handler: async (ctx) => {
			if (ctx.mode !== "tui") {
				ctx.ui.notify("Sideprompt requires interactive mode", "error");

				return;
			}

			if (open !== undefined) {
				open.abort("reclaim" satisfies End);

				return;
			}

			const current = new AbortController();
			open = current;

			try {
				await sideprompt(pi, ctx, current.signal);
			} catch (error) {
				ctx.ui.notify(`Sideprompt: ${error instanceof Error ? error.message : String(error)}`, "error");
			} finally {
				if (open === current) open = undefined;
			}
		},
	});
}

async function sideprompt(pi: ExtensionAPI, ctx: ExtensionContext, signal: AbortSignal): Promise<void> {
	const stash = ctx.ui.getEditorText();
	const dir = await mkdtemp(join(tmpdir(), "pi-sideprompt-"));
	const file = join(dir, "prompt.md");
	await writeFile(file, stash);
	ctx.ui.setEditorText("");

	const edit = await mux(pi, ["edit", file], { cwd: ctx.cwd, signal });
	const end: End | undefined = signal.reason;

	if (end === "reclaim") {
		ctx.ui.setEditorText(stash);
		ctx.ui.notify("Sideprompt ended: the prompt did not change", "warning");

		return;
	}

	const text = edit.code === 0 ? (await readFile(file, "utf8")).replace(/\n$/u, "") : stash;
	await rm(dir, { recursive: true, force: true });

	// After the end of the session, its context is stale, so the box does not change.
	if (end === "shutdown") return;

	ctx.ui.setEditorText(text);

	if (edit.code !== 0) {
		const why = edit.stderr.trim() || `the editor exited with ${edit.code}`;
		ctx.ui.notify(`Sideprompt: ${why}. The prompt did not change`, "warning");
	}
}
