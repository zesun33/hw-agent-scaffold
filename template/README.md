# {{NAME}}

The **{{PROFILE}}** profile includes {{SERVERS}}. Review the exact package versions and container digests in `.cursor/mcp.json` before enabling the servers. Cursor uses `npx -y`, which can download and execute npm packages.

## Start by hand

Run from this directory with Make and Podman. For Docker use `make CONTAINER_RUNTIME=docker sim`. The server configurations use Podman by default.

```bash
make images   # pulls only images used by this profile
make sim      # Icarus Verilog, self-checking counter and counter.vcd
```

Expect `PASS` after the first increment and the 16th tick wrapping to zero. Change the increment from one to two in `rtl/counter.v` and rerun. The testbench should stop at the first tick. Restore the increment before continuing.

## Compare with an agent

Ask Cursor to explain the reset behavior, run Verilog simulation and identify the first incorrect tick for the same mutation. Compare the testbench output against the manual run. Record the exact packages and images with any result. These are published releases. Local source changes in other repositories require a local server configuration.
