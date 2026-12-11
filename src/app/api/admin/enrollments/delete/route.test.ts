import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getEnrollment: vi.fn(), deleteEnrollment: vi.fn() }));
vi.mock("@/lib/store/enrollments", () => ({
  getEnrollment: mocks.getEnrollment,
  deleteEnrollment: mocks.deleteEnrollment,
}));
import { POST } from "./route";

const remove = (body: unknown) =>
  POST(
    new Request("https://www.forgeia.site/api/admin/enrollments/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );

const signup = (registration: "paid" | "pending") => ({
  id: "enr-1",
  fullName: "Awa Kossou",
  payments: [
    { kind: "registration", amount: 2500, status: registration },
    { kind: "start", amount: 30000, status: "pending" },
  ],
});

beforeEach(() => {
  vi.resetAllMocks();
  mocks.deleteEnrollment.mockResolvedValue(undefined);
});

describe("suppression d'un inscrit par le formateur", () => {
  it("deletes a sign-up who has paid nothing", async () => {
    mocks.getEnrollment.mockResolvedValue(signup("pending"));
    const response = await remove({ id: "enr-1" });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(mocks.deleteEnrollment).toHaveBeenCalledWith("enr-1");
  });

  it("refuses to delete a student who has already paid something", async () => {
    mocks.getEnrollment.mockResolvedValue(signup("paid"));
    const response = await remove({ id: "enr-1" });
    expect(response.status).toBe(409);
    expect((await response.json()).error).toBe("Cet inscrit a déjà payé : il ne peut pas être supprimé.");
    expect(mocks.deleteEnrollment).not.toHaveBeenCalled();
  });

  it("answers 404 for an unknown sign-up", async () => {
    mocks.getEnrollment.mockResolvedValue(null);
    const response = await remove({ id: "enr-unknown" });
    expect(response.status).toBe(404);
    expect(mocks.deleteEnrollment).not.toHaveBeenCalled();
  });

  it("answers 400 without an id", async () => {
    const response = await remove({});
    expect(response.status).toBe(400);
    expect(mocks.getEnrollment).not.toHaveBeenCalled();
  });
});
