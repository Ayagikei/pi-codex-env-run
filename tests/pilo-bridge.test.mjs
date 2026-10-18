import test from "node:test";
import assert from "node:assert/strict";
import { piloActions, parsePiloControl, resolvePiloAction } from "../src/pilo-bridge.ts";

test("actions retain file identity and the plugin's project root, including duplicate labels", () => {
	const actions = piloActions("/repo/.codex/environments", [{ name: "dev", command: "echo one", file: "/repo/.codex/environments/a.toml" }, { name: "dev", command: "echo two", file: "/repo/.codex/environments/b.toml" }]);
	assert.equal(actions[0].cwd, "/repo");
	assert.notEqual(actions[0].id, actions[1].id);
	assert.equal(resolvePiloAction({ operation: "run", id: actions[1].id, command: "echo two" }, actions).command, "echo two");
	assert.deepEqual(piloActions(null, []), []);
});
test("client shell strings and stale action selections cannot replace configured commands", () => {
	const actions = piloActions("/repo/.codex/environments", [{ name: "dev", command: "echo safe", file: "a.toml" }]);
	assert.throws(() => resolvePiloAction({ operation: "run", id: "unknown", command: "evil" }, actions));
	assert.throws(() => resolvePiloAction({ operation: "run", id: actions[0].id, command: "evil" }, actions), /changed/);
	for (const payload of ["null", "[]", "bad-json", '{"operation":"run"}', '{"operation":"edit"}', '{"operation":"run","id":1,"command":"x"}']) assert.throws(() => parsePiloControl(payload));
	assert.deepEqual(parsePiloControl('{"operation":"stop"}'), { operation: "stop" });
});
