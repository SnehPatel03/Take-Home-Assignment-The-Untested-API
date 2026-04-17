# Bug Report
## Bug 1: Pagination skipped the first page of tasks
- Expected behavior: `GET /tasks?page=1&limit=10` should return the first 10 tasks, starting from index `0`.
- Actual behavior: pagination used `page * limit` as the offset, so page 1 skipped the first chunk of results entirely.
- How I discovered it: I added pagination tests for page 1 and page 2 and saw the original offset logic return the wrong slice.
- What a fix would look like: calculate the offset as `(page - 1) * limit` so page 1 starts at index `0`.

## Bug 2: Completing a task resets its priority
- Expected behavior: `PATCH /tasks/:id/complete` should mark a task as done without changing unrelated fields like `priority`.
- Actual behavior: completing a task overwrote the existing priority with `"medium"`.
- How I discovered it: I added unit and route tests asserting that a high-priority task stays high priority after completion, and those tests failed against the original implementation.
- What a fix would look like: update `completeTask()` so it preserves the task's existing `priority` instead of hard-coding `"medium"`.

## Bug 3: Tasks created as done do not get a completion timestamp
- Expected behavior: if a task is created or updated with `status: "done"`, its completion metadata should stay internally consistent and include a `completedAt` timestamp.
- Actual behavior: tasks can exist with `status: "done"` and `completedAt: null`.
- How I discovered it: while writing completion tests I noticed the service allows done tasks to be created without any completion timestamp, which makes downstream consumers guess whether the task was ever actually completed.
- What a fix would look like: centralize status transition logic so any path that sets a task to `done` also assigns `completedAt` when it is missing.