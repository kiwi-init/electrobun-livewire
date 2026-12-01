// Test helper (macOS, DYLD_INSERT_LIBRARIES): every dispatch_resume returns
// 100 ms late, so whatever a just-armed source does on its own queue (a child
// that already exited is reaped, its exit source cancelled and released) has
// happened by the time the caller goes on. spawn-exit-watch.test.mjs uses it
// to make watch_child's ordering matter every time instead of rarely.
#include <dispatch/dispatch.h>
#include <unistd.h>

static void slow_resume(dispatch_object_t object) {
    dispatch_resume(object);
    usleep(100 * 1000);
}

__attribute__((used, section("__DATA,__interpose"))) static const struct {
    const void *replacement;
    const void *replacee;
} interposers[] = {{(const void *)&slow_resume, (const void *)&dispatch_resume}};
