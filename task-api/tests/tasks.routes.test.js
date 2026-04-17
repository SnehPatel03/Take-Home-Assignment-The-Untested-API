const request = require("supertest");
const app = require("../src/app");
const taskService = require("../src/services/taskService");

describe("tasks API", () => {
  beforeEach(() => {
    taskService._reset();
  });

  it("GET /tasks returns all tasks", async () => {
    const first = taskService.create({ title: "First" });
    const second = taskService.create({ title: "Second" });

    const response = await request(app).get("/tasks");

    expect(response.status).toBe(200);
    expect(response.body).toEqual([first, second]);
  });

  it("GET /tasks filters by status", async () => {
    const todo = taskService.create({ title: "Todo", status: "todo" });
    taskService.create({ title: "Done", status: "done" });

    const response = await request(app).get("/tasks").query({ status: "todo" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual([todo]);
  });

  it("GET /tasks paginates results", async () => {
    taskService.create({ title: "Task 1" });
    taskService.create({ title: "Task 2" });
    const third = taskService.create({ title: "Task 3" });

    const response = await request(app).get("/tasks").query({ page: 2, limit: 2 });

    expect(response.status).toBe(200);
    expect(response.body).toEqual([third]);
  });

  it("GET /tasks/stats returns counts and overdue tasks", async () => {
    taskService.create({ title: "Todo", dueDate: "2000-01-01T00:00:00.000Z" });
    taskService.create({ title: "Doing", status: "in_progress" });
    taskService.create({ title: "Done", status: "done" });

    const response = await request(app).get("/tasks/stats");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      todo: 1,
      in_progress: 1,
      done: 1,
      overdue: 1,
    });
  });

  it("POST /tasks creates a task", async () => {
    const response = await request(app).post("/tasks").send({
      title: "Write API tests",
      description: "Cover routes",
      priority: "high",
    });

    expect(response.status).toBe(201);
    expect(response.body).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        title: "Write API tests",
        description: "Cover routes",
        status: "todo",
        priority: "high",
        assignee: null,
      }),
    );
  });

  it("POST /tasks rejects invalid payloads", async () => {
    const response = await request(app).post("/tasks").send({
      title: "   ",
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "title is required and must be a non-empty string",
    });
  });

  it("POST /tasks rejects an invalid status", async () => {
    const response = await request(app).post("/tasks").send({
      title: "Bad task",
      status: "blocked",
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "status must be one of: todo, in_progress, done",
    });
  });

  it("POST /tasks rejects an invalid due date", async () => {
    const response = await request(app).post("/tasks").send({
      title: "Bad date",
      dueDate: "tomorrow-ish",
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "dueDate must be a valid ISO date string",
    });
  });

  it("PUT /tasks/:id updates an existing task", async () => {
    const task = taskService.create({ title: "Before", priority: "low" });

    const response = await request(app).put(`/tasks/${task.id}`).send({
      title: "After",
      priority: "high",
    });

    expect(response.status).toBe(200);
    expect(response.body).toEqual(
      expect.objectContaining({
        id: task.id,
        title: "After",
        priority: "high",
      }),
    );
  });

  it("PUT /tasks/:id returns 404 for unknown tasks", async () => {
    const response = await request(app).put("/tasks/missing-id").send({
      title: "After",
    });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Task not found" });
  });

  it("PUT /tasks/:id rejects an invalid priority", async () => {
    const task = taskService.create({ title: "Before", priority: "low" });

    const response = await request(app).put(`/tasks/${task.id}`).send({
      priority: "urgent",
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "priority must be one of: low, medium, high",
    });
  });

  it("DELETE /tasks/:id deletes a task", async () => {
    const task = taskService.create({ title: "Delete me" });

    const response = await request(app).delete(`/tasks/${task.id}`);

    expect(response.status).toBe(204);
    expect(taskService.findById(task.id)).toBeUndefined();
  });

  it("DELETE /tasks/:id returns 404 for unknown tasks", async () => {
    const response = await request(app).delete("/tasks/missing-id");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Task not found" });
  });

  it("PATCH /tasks/:id/complete marks a task complete", async () => {
    const task = taskService.create({ title: "Complete me", priority: "high" });

    const response = await request(app).patch(`/tasks/${task.id}/complete`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(
      expect.objectContaining({
        id: task.id,
        status: "done",
        priority: "high",
        completedAt: expect.any(String),
      }),
    );
  });

  it("PATCH /tasks/:id/complete returns 404 for unknown tasks", async () => {
    const response = await request(app).patch("/tasks/missing-id/complete");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Task not found" });
  });

  it("PATCH /tasks/:id/assign stores the assignee on the task", async () => {
    const task = taskService.create({ title: "Assign me" });

    const response = await request(app)
      .patch(`/tasks/${task.id}/assign`)
      .send({ assignee: "Sneha Patel" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual(
      expect.objectContaining({
        id: task.id,
        assignee: "Sneha Patel",
      }),
    );
  });

  it("PATCH /tasks/:id/assign rejects an empty assignee", async () => {
    const task = taskService.create({ title: "Assign me" });

    const response = await request(app)
      .patch(`/tasks/${task.id}/assign`)
      .send({ assignee: "   " });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "assignee is required and must be a non-empty string",
    });
  });

  it("PATCH /tasks/:id/assign returns 404 for unknown tasks", async () => {
    const response = await request(app)
      .patch("/tasks/missing-id/assign")
      .send({ assignee: "Sneha Patel" });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Task not found" });
  });
});
