import type { ExecOptions, ExecResult, ExtensionAPI } from "@earendil-works/pi-coding-agent";

/** Runs `MULTIPLEXER`, or `mux` when unset, with `args`. */
export function mux(pi: ExtensionAPI, args: readonly string[], options: ExecOptions): Promise<ExecResult> {
	const [file = "mux", ...prefix] = (process.env.MULTIPLEXER ?? "").split(/\s+/u).filter((word) => word !== "");

	return pi.exec(file, [...prefix, ...args], options);
}
