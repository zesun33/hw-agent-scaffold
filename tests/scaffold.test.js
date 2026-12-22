import test from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const bin = path.join(root, "bin", "create-hw-agent.js");

test("create-hw-agent writes MCP npx entries for all servers", (t) => {
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), "hw-agent-"));
  t.after(() => fs.rmSync(dest, { recursive: true, force: true }));
  const res = spawnSync(process.execPath, [bin, dest], { encoding: "utf8" });
  assert.equal(res.status, 0, res.stderr + res.stdout);
  const mcp = JSON.parse(fs.readFileSync(path.join(dest, ".cursor", "mcp.json"), "utf8"));
  const names = Object.keys(mcp.mcpServers).sort();
  assert.deepEqual(names, [
    "cocotb",
    "formal",
    "fpga",
    "gds",
    "openroad",
    "rtl-review",
    "spice",
    "verilog",
    "yosys",
  ]);
  for (const cfg of Object.values(mcp.mcpServers)) {
    assert.equal(cfg.command, "npx");
    assert.equal(cfg.args[0], "-y");
    assert.match(cfg.args[1], /^@zesun33\/mcp-[\w-]+@\d+\.\d+\.\d+$/);
    assert.match(Object.values(cfg.env)[0], /^ghcr\.io\/zesun33\/\w+@sha256:[a-f0-9]{64}$/);
  }
  assert.ok(fs.existsSync(path.join(dest, "rtl", "counter.v")));
  const rtl = fs.readFileSync(path.join(dest, "rtl", "counter.v"), "utf8");
  const tb = fs.readFileSync(path.join(dest, "tb", "counter_tb.v"), "utf8");
  assert.match(rtl, /posedge clk or posedge rst/);
  assert.match(tb, /@\(negedge clk\)/);
});

test("create-hw-agent doctor exits 0", () => {
  const res = spawnSync(process.execPath, [bin, "doctor"], { encoding: "utf8" });
  assert.equal(res.status, 0, res.stderr);
  assert.match(res.stdout, /hw-agent doctor/);
});

test("small profile contains only the RTL flow and its two images", (t) => {
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), "hw-agent-"));
  t.after(() => fs.rmSync(dest, { recursive: true, force: true }));
  const res = spawnSync(process.execPath, [bin, "--profile", "small", dest], { encoding: "utf8" });
  assert.equal(res.status, 0, res.stderr);
  const config = JSON.parse(fs.readFileSync(path.join(dest, ".cursor/mcp.json")));
  assert.deepEqual(Object.keys(config.mcpServers).sort(), ["rtl-review", "verilog", "yosys"]);
  const makefile = fs.readFileSync(path.join(dest, "Makefile"), "utf8");
  assert.doesNotMatch(makefile, /fpga|spice|latest|\{\{/);
  for (const server of Object.values(config.mcpServers)) {
    assert.ok(makefile.includes(Object.values(server.env)[0]));
  }
});

test("invalid invocations and nonempty targets never overwrite files", (t) => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "hw-agent-"));
  t.after(() => fs.rmSync(work, { recursive: true, force: true }));
  const dest = path.join(work, "new-project");
  for (const args of [["--profile"], ["--profile", "unknown"], ["extra"], ["--bad"]]) {
    assert.equal(spawnSync(process.execPath, [bin, dest, ...args]).status, 1);
    assert.equal(fs.existsSync(dest), false);
  }
  fs.mkdirSync(dest);
  fs.writeFileSync(path.join(dest, "README.md"), "keep");
  assert.equal(spawnSync(process.execPath, [bin, dest]).status, 1);
  assert.equal(fs.readFileSync(path.join(dest, "README.md"), "utf8"), "keep");
  assert.deepEqual(fs.readdirSync(dest), ["README.md"]);
});
