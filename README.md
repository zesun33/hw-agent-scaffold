# @zesun33/create-hw-agent

<!-- BEGIN GENERATED PROJECT GUIDE -->

## Purpose and first steps

Create a starter RTL project and configuration for nine hardware MCP servers.

**Who it is for:** New users who want a small RTL project and the hardware MCP configuration in one step.

**First task:** Run `npx @zesun33/create-hw-agent my-asic`, inspect the generated files, then follow its README.

**What to expect:** Starter counter RTL, a testbench, a Makefile, and a client configuration for all nine MCP servers.

**Current scope:** Small and complete profiles pin three or nine published MCP packages. Local unreleased changes must be built separately.

**Start here:** [Generated project instructions](template/README.md).

**Related projects:** [hw-agent-tooling](https://github.com/zesun33/hw-agent-tooling), [eda-docker-images](https://github.com/zesun33/eda-docker-images), [mcp-verilog](https://github.com/zesun33/mcp-verilog).

[Choose another project](https://github.com/zesun33/personal-projects/blob/main/GETTING_STARTED.md).
<!-- END GENERATED PROJECT GUIDE -->

> One-step installer for the zesun33 hardware-agent family.

```bash
npx @zesun33/create-hw-agent my-asic
```

## Profiles in this checkout

```bash
node bin/create-hw-agent.js my-counter --profile small
node bin/create-hw-agent.js my-asic --profile complete
cd my-counter
make images
make sim
```

`small` starts with Verilog, RTL review and Yosys. The default `complete` adds cocotb, OpenROAD, GDS, formal, FPGA and SPICE. Both create the same self-checking counter. The generator refuses nonempty destinations. Review the client file before running downloaded npm code.

This checkout pins direct MCP package versions and the four GHCR image digests from v0.2.0. The public scaffolder may predate profiles. Published MCP versions do not include unreleased local fixes. For those, point each client command at the locally built server instead. Transitive npm dependencies can still vary.

Run `bash scripts/verify.sh` to test CLI behavior and the packed template without network access. Add `--live` to run a passing and deliberately broken counter for each packed profile with Podman and the pinned Verilog image.

## npm vs npx

| | |
| :--- | :--- |
| **npm** | Installs a package. `npm i -g @zesun33/create-hw-agent` puts `create-hw-agent` on your PATH. |
| **npx** | Runs a package once. No global install. This is the one-step. |
| **`npx -y @zesun33/mcp-verilog@0.2.1`** | How Cursor starts each MCP after scaffold. `-y` skips the npx prompt. |

Optional: `npx @zesun33/create-hw-agent doctor` checks node/podman.

Run `make images` in the new project to pull the selected images. For local builds change both the client environment and the generated Makefile.

```json
{
  "mcpServers": {
    "verilog": {
      "command": "npx",
      "args": ["-y", "@zesun33/mcp-verilog@0.2.1"],
      "env": { "MCP_VERILOG_IMAGE": "ghcr.io/zesun33/verilog@sha256:ccd87b43decb8217cffb24565038c7120656833f0014086f5ddc768d710598c0" }
    }
  }
}
```

The packages are on npm. Clone this repo only if you are changing the scaffolder itself.

## npm releases

See [RELEASING.md](https://github.com/zesun33/hw-agent-scaffold/blob/main/RELEASING.md) for GitHub Actions dry runs and trusted publishing.
