// expect: children that exit before their exit watch is held: all reaped, the parent lives
// A child's exit watch (watch_child in node.c) must hold its dispatch source
// before arming it: a child that has already exited is reaped on the child
// queue, which cancels the source and drops a reference. Holding it only
// after dispatch_resume retains a freed source: a SIGSEGV in objc_retain or a
// libdispatch trap, seen as Channels' startup crash on macOS (T21642). On
// macOS the child runs with libslowresume, which makes dispatch_resume return
// 100 ms late, so that order is hit every time; elsewhere it runs as is.
import { execFile, spawnSync } from "node:child_process";

const SAID = "children that exit before their exit watch is held: all reaped, the parent lives";

if (process.env.LW_EXIT_WATCH_CHILD) {
	let left = 3;
	const next = () =>
		execFile("/usr/bin/true", (err) => {
			if (err) {
				console.log("true failed:", err.code);
				process.exit(1);
			}
			if (--left > 0) next();
			else console.log("reaped");
		});
	next();
} else {
	const lib = process.platform === "darwin" ? process.env.LIVEWIRE_SLOW_RESUME : undefined;
	const env = { ...process.env, LW_EXIT_WATCH_CHILD: "1", ...(lib ? { DYLD_INSERT_LIBRARIES: lib } : {}) };
	const r = spawnSync(process.execPath, [process.argv[1]], { env, encoding: "utf8", timeout: 8_000 });
	console.log(r.status === 0 && r.stdout.trim() === "reaped" ? SAID : `the child died: status ${r.status}, signal ${r.signal}, ${JSON.stringify((r.stdout + r.stderr).slice(-300))}`);
}
