import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'scaffold-release-'));
const small = ['rtl-review', 'verilog', 'yosys'];
const complete = [...small, 'cocotb', 'openroad', 'gds', 'formal', 'fpga', 'spice'].sort();
try {
  for (const [profile, expected] of Object.entries({small, complete})) {
    const target = path.join(work, 'packed-' + profile);
    execFileSync(process.execPath, [path.resolve(process.argv[2]), target, '--profile', profile], {cwd: work});
    const servers = JSON.parse(fs.readFileSync(path.join(target, '.cursor/mcp.json'))).mcpServers;
    assert.deepEqual(Object.keys(servers).sort(), expected);
    const makefile = fs.readFileSync(path.join(target, 'Makefile'), 'utf8');
    assert.doesNotMatch(makefile, /\{\{|latest/);
    for (const [name, server] of Object.entries(servers)) {
      assert.equal(server.command, 'npx');
      assert.equal(server.args[1].replace(/@\d+\.\d+\.\d+$/, ''), '@zesun33/mcp-' + name);
      assert.match(server.args[1], /@\d+\.\d+\.\d+$/);
      const [image] = Object.values(server.env);
      assert.match(image, /@sha256:[a-f0-9]{64}$/);
      assert.ok(makefile.includes(image));
    }
    const readme = fs.readFileSync(path.join(target, 'README.md'), 'utf8');
    assert.ok(readme.includes('packed-' + profile));
    assert.doesNotMatch(readme, /\{\{/);
    if (process.argv.includes('--live')) {
      const simulate = () => spawnSync('make', ['sim'], {cwd: target, encoding: 'utf8', timeout: 120000});
      const good = simulate();
      assert.equal(good.status, 0, good.stderr + good.stdout);
      assert.match(good.stdout, /^PASS$/m);
      const rtl = path.join(target, 'rtl/counter.v');
      fs.writeFileSync(rtl, fs.readFileSync(rtl, 'utf8').replace("count + 4'd1", "count + 4'd2"));
      const bad = simulate();
      assert.equal(bad.status, 2, bad.stderr + bad.stdout);
      assert.match(bad.stdout + bad.stderr, /expected 1 after first tick, got 2/);
      console.log('PASS: ' + profile + ' counter and mutation');
    }
    console.log('PASS: packed ' + profile + ' profile');
  }
} finally {
  fs.rmSync(work, {recursive: true, force: true});
}
