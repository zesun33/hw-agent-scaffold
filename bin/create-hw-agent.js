#!/usr/bin/env node
/**
 * create-hw-agent / hw-agent — one-step installer for the zesun33 HW agent family.
 *
 * npm  = install a package into node_modules / globally (stays on disk).
 * npx  = run a package once (downloads if needed, no global install).
 *
 * One-step (recommended):
 *   npx @zesun33/create-hw-agent my-asic
 *
 * Optional global:
 *   npm i -g @zesun33/create-hw-agent && create-hw-agent my-asic
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATE = path.resolve(__dirname, "..", "template");

const SMALL = new Set(["verilog", "rtl-review", "yosys"]);

function usage() {
  console.log("Usage: create-hw-agent <dir> [--profile small|complete]\n" +
    "       create-hw-agent doctor [--profile small|complete]\n" +
    "Small includes Verilog, RTL review and Yosys. Complete (default) includes all nine.");
}

function configFor(profile) {
  const config = JSON.parse(fs.readFileSync(path.join(TEMPLATE, ".cursor", "mcp.json"), "utf8"));
  if (profile === "small") {
    for (const name of Object.keys(config.mcpServers)) {
      if (!SMALL.has(name)) delete config.mcpServers[name];
    }
  }
  return config;
}

function images(config) {
  return [...new Set(Object.values(config.mcpServers).flatMap(server => Object.values(server.env)))];
}

function copyTemplate(dest, profile, config) {
  fs.cpSync(TEMPLATE, dest, { recursive: true });
  fs.writeFileSync(path.join(dest, ".cursor", "mcp.json"), JSON.stringify(config, null, 2) + "\n");
  const values = {
    NAME: path.basename(dest),
    PROFILE: profile,
    SERVERS: Object.keys(config.mcpServers).join(", "),
    IMAGES: images(config).join(" "),
    VERILOG: config.mcpServers.verilog.env.MCP_VERILOG_IMAGE,
  };
  for (const file of ["README.md", "Makefile"]) {
    const target = path.join(dest, file);
    const content = fs.readFileSync(target, "utf8").replace(/\{\{(\w+)\}\}/g, (_, key) => values[key]);
    fs.writeFileSync(target, content);
  }
}

function doctor(config) {
  const checks = [];
  const node = process.version;
  checks.push(`node ${node}`);
  const podman = spawnSync("podman", ["--version"], { encoding: "utf8" });
  checks.push(podman.status === 0 ? podman.stdout.trim() : "podman: not found (MCP servers default to rootless podman)");
  const docker = spawnSync("docker", ["--version"], { encoding: "utf8" });
  if (docker.status === 0) checks.push(docker.stdout.trim());
  console.log("hw-agent doctor");
  for (const c of checks) console.log(`  - ${c}`);
  console.log("EDA images (pull when you run a flow):");
  for (const image of images(config)) console.log("  podman pull " + image);
}

const args = process.argv.slice(2);
const index = args.indexOf("--profile");
const profile = index < 0 ? "complete" : args.splice(index, 2)[1];
const [arg] = args;
if (args.length !== 1 || !["complete", "small"].includes(profile) || arg.startsWith("-")) {
  usage();
  process.exit(arg === "-h" || arg === "--help" ? 0 : 1);
}
const config = configFor(profile);
if (arg === "doctor") {
  doctor(config);
  process.exit(0);
}

const dest = path.resolve(process.cwd(), arg);
if (fs.existsSync(dest) && (!fs.statSync(dest).isDirectory() || fs.readdirSync(dest).length > 0)) {
  console.error("Refusing to write into a file or non-empty directory: " + dest);
  process.exit(1);
}
fs.mkdirSync(dest, { recursive: true });
copyTemplate(dest, profile, config);
console.log("Created " + dest + " (" + profile + ")\n" +
  "From this directory run make images, then make sim. Inspect .cursor/mcp.json before opening Cursor.");
