/**
 * `/retrofork [<prompt>]`: forks this session into a new Pi in a pane beside it, where the retro skill runs, with the
 * prompt as its focus. The focus stays in this pane.
 */
import { existsSync, statSync } from "node:fs";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { mux } from "./mux.ts";

/** The message that starts the retro in the fork. */
const RETRO = "/skill:retro";

/** Registers `/retrofork`. */
export default function retroforkExtension(pi: ExtensionAPI): void {
	pi.registerCommand("retrofork", {
		description: "Fork this session into a pane beside it and run the retro there, with an optional focus",
		handler: async (args, ctx) => retrofork(pi, args, ctx),
	});
}

async function retrofork(pi: ExtensionAPI, args: string, ctx: ExtensionContext): Promise<void> {
	const file = ctx.sessionManager.getSessionFile();

	// Pi writes the session file only after the first message, and `pi --fork` fails on a missing file.
	if (file === undefined || !existsSync(file)) {
		ctx.ui.notify("/retrofork needs a saved session: send a message first", "error");

		return;
	}

	const message = `${RETRO} ${args}`.trim();
	const fork = ["env", ...agentDir(), ...piCommand(), "--fork", file, message];
	const placed = await mux(pi, ["side", "--", ...fork], { cwd: ctx.cwd });

	if (placed.code !== 0) {
		ctx.ui.notify(`/retrofork: ${placed.stderr.trim() || `exit code ${placed.code}`}`, "error");
	}
}

/** The assignment that makes the fork find the same sessions and settings, when this Pi has its own folder. */
function agentDir(): string[] {
	const dir = process.env.PI_CODING_AGENT_DIR;

	return dir ? [`PI_CODING_AGENT_DIR=${dir}`] : [];
}

/** The words that start this Pi: its Node and its script, or its binary alone when Pi runs without a script. */
function piCommand(): string[] {
	const script = process.argv[1];
	const isScript = script !== undefined && statSync(script, { throwIfNoEntry: false })?.isFile() === true;

	return isScript ? [process.execPath, script] : [process.execPath];
}
