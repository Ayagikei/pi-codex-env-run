import { dirname } from "node:path";
import type { EnvAction } from "./parser.ts";

export const PILO_RUN_WIDGET = "pilo-run-env";
export type PiloAction = EnvAction & { id: string; cwd: string };
export type PiloRun = { actionId: string; name: string; command: string; cwd: string; status: "running" | "stopping" | "done" | "failed" | "stopped"; elapsedMs: number; output: string; code?: number };
export type PiloRunState = { version: 1; actions: PiloAction[]; run: PiloRun | null; error: string | null };
export type PiloControl = { operation: "sync" | "stop" } | { operation: "run"; id: string; command: string };

export function piloActions(envDir: string | null, actions: EnvAction[]): PiloAction[] {
	return envDir ? actions.map((action) => ({ ...action, id: JSON.stringify([action.file, action.name]), cwd: dirname(dirname(envDir)) })) : [];
}
export function parsePiloControl(payload: string): PiloControl {
	const value: unknown = JSON.parse(payload);
	if (!value || typeof value !== "object" || !("operation" in value)) throw new Error("Invalid run control");
	if (value.operation === "sync" || value.operation === "stop") return { operation: value.operation };
	if (value.operation === "run" && "id" in value && typeof value.id === "string" && "command" in value && typeof value.command === "string") return { operation: "run", id: value.id, command: value.command };
	throw new Error("Invalid run control");
}
/** Never execute client-supplied shell strings. Match the current file and exact displayed command. */
export function resolvePiloAction(control: Extract<PiloControl, { operation: "run" }>, actions: PiloAction[]): PiloAction {
	const action = actions.find((item) => item.id === control.id);
	if (!action) throw new Error("Action no longer exists. Refresh the action list.");
	if (action.command !== control.command) throw new Error("Action command changed. Refresh and review it before running.");
	return action;
}
