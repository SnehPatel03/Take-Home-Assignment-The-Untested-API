const taskService = require("../src/services/taskService");

describe("taskService", () => {
  beforeEach(() => {
    taskService._reset();
  });

  describe("create and read helpers", () => {
    it("creates a task with defaults and returns a copy from getAll", () => {
      const task = taskService.create({ title: "Write tests" });

      expect(task).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          title: "Write tests",
          description: "",
          status: "todo",
          priority: "medium",
          dueDate: null,
          completedAt: null,
          assignee: null,
          createdAt: expect.any(String),
        }),
      );

      const tasks = taskService.getAll();
      expect(tasks).toHaveLength(1);
      expect(tasks[0]).toEqual(task);
      expect(tasks).not.toBe(taskService.getAll());
    });

    it("finds tasks by exact status only", () => {
      taskService.create({ title: "Todo item", status: "todo" });
      taskService.create({ title: "In progress item", status: "in_progress" });

      expect(taskService.getByStatus("progress")).toEqual([]);
      expect(taskService.getByStatus("todo")).toHaveLength(1);
    });

    it("returns the correct page of tasks", () => {
      const tasks = Array.from({ length: 4 }, (_, index) =>
        taskService.create({ title: `Task ${index + 1}` }),
      );

      expect(taskService.getPaginated(1, 2)).toEqual(tasks.slice(0, 2));
      expect(taskService.getPaginated(2, 2)).toEqual(tasks.slice(2, 4));
    });

    it("returns task stats including overdue count", () => {
      taskService.create({
        title: "Late task",
        dueDate: "2000-01-01T00:00:00.000Z",
      });
      taskService.create({
        title: "Doing task",
        status: "in_progress",
        dueDate: "2999-01-01T00:00:00.000Z",
      });
      taskService.create({
        title: "Finished task",
        status: "done",
        dueDate: "2000-01-01T00:00:00.000Z",
      });

      expect(taskService.getStats()).toEqual({
        todo: 1,
        in_progress: 1,
        done: 1,
        overdue: 1,
      });
    });
  });

  describe("mutations", () => {
    it("updates a task and returns null for unknown ids", () => {
      const task = taskService.create({ title: "Original", priority: "low" });

      expect(taskService.update(task.id, { title: "Updated" })).toEqual(
        expect.objectContaining({
          id: task.id,
          title: "Updated",
          priority: "low",
        }),
      );
      expect(taskService.update("missing-id", { title: "Nope" })).toBeNull();
    });

    it("removes a task and reports whether it existed", () => {
      const task = taskService.create({ title: "Delete me" });

      expect(taskService.remove(task.id)).toBe(true);
      expect(taskService.findById(task.id)).toBeUndefined();
      expect(taskService.remove(task.id)).toBe(false);
    });

    it("marks a task complete without changing its priority", () => {
      const task = taskService.create({
        title: "Ship feature",
        priority: "high",
      });

      const completed = taskService.completeTask(task.id);

      expect(completed).toEqual(
        expect.objectContaining({
          id: task.id,
          status: "done",
          priority: "high",
          completedAt: expect.any(String),
        }),
      );
    });

    it("returns the same task when completing an already-done task", () => {
      const task = taskService.create({
        title: "Already done",
        status: "done",
        completedAt: "2024-01-01T00:00:00.000Z",
      });

      const completed = taskService.completeTask(task.id);

      expect(completed).toEqual(
        expect.objectContaining({
          id: task.id,
          status: "done",
        }),
      );
    });

    it("assigns a task to a user and returns null for unknown ids", () => {
      const task = taskService.create({ title: "Pair on tests" });

      expect(taskService.assignTask(task.id, "Sneha")).toEqual(
        expect.objectContaining({
          id: task.id,
          assignee: "Sneha",
        }),
      );
      expect(taskService.assignTask("missing-id", "Sneha")).toBeNull();
    });
  });
});
