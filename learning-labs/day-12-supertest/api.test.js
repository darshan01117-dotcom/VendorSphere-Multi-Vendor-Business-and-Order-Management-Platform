import request from "../../server/node_modules/supertest/index.js";
import { createLabApp } from "./api-app.js";

describe("Day 12 Lab – Jest + Supertest Express API Testing", () => {
  const app = createLabApp();

  test("GET /api/health returns 200 and { ok: true }", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, service: "day-12-lab" });
  });

  test("POST /api/students creates a student on valid input and rejects missing fields with 400", async () => {
    const badRes = await request(app).post("/api/students").send({ name: "Arun" });
    expect(badRes.status).toBe(400);

    const goodRes = await request(app)
      .post("/api/students")
      .send({ name: "Arun", email: "arun@example.com" });
    expect(goodRes.status).toBe(201);
    expect(goodRes.body.student.name).toBe("Arun");
  });
});
