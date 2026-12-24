"""macOS only. Read only RSS/name from the lab's new process group."""
import ctypes as c
import json
import subprocess
import sys
import time

lib = c.CDLL("/usr/lib/libproc.dylib")
proc_group_only = 2
proc_pidtaskinfo = 4
pids = (c.c_int * 16)()
info = (c.c_uint64 * 12)()  # Darwin proc_taskinfo, 6 uint64_t + 12 int32_t
name = c.create_string_buffer(64)

def sample(group):
    count = lib.proc_listpids(proc_group_only, group, pids, c.sizeof(pids))
    for pid in pids[:max(0, count) // c.sizeof(c.c_int)]:
        if pid <= 0 or lib.proc_name(pid, name, c.sizeof(name)) <= 0:
            continue
        if name.value not in (b"demo", b"node", b"engine"):
            continue
        if lib.proc_pidinfo(pid, proc_pidtaskinfo, c.c_uint64(0), info, c.sizeof(info)) == c.sizeof(info):
            yield name.value.decode(), info[1] // 1024

def run():
    peaks = {}
    total_peak = samples = 0
    with subprocess.Popen(["/usr/bin/time", "-l", *sys.argv[1:]], start_new_session=True) as p:
        while p.poll() is None:
            total = 0
            for key, rss in sample(p.pid):
                total += rss
                peaks[key] = max(peaks.get(key, 0), rss)
            if total:
                samples += 1
                total_peak = max(total_peak, total)
            time.sleep(0.04)
        code = p.wait()
    print(json.dumps(dict(samples=samples, group_peak_kib=total_peak, process_peak_kib=peaks, status=code)))
    return code or int(len(peaks) != 3)

if __name__ == "__main__":
    sys.exit(run())
