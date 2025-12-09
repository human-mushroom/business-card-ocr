import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock the database functions
vi.mock("./db", () => ({
  createBusinessCard: vi.fn().mockResolvedValue(1),
  getBusinessCardsByUserId: vi.fn().mockResolvedValue([
    {
      id: 1,
      userId: 1,
      name: "Test User",
      email: "test@example.com",
      phone: "090-1234-5678",
      title: "Engineer",
      company: "Test Corp",
      imageUrl: "https://example.com/image.jpg",
      imageKey: "business-cards/1/test.jpg",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ]),
  getBusinessCardById: vi.fn().mockResolvedValue({
    id: 1,
    userId: 1,
    name: "Test User",
    email: "test@example.com",
    phone: "090-1234-5678",
    title: "Engineer",
    company: "Test Corp",
    imageUrl: "https://example.com/image.jpg",
    imageKey: "business-cards/1/test.jpg",
    createdAt: new Date(),
    updatedAt: new Date(),
  }),
  updateBusinessCard: vi.fn().mockResolvedValue(true),
  deleteBusinessCard: vi.fn().mockResolvedValue(true),
}));

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "test@example.com",
    name: "Test User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

describe("businessCard.list", () => {
  it("returns business cards for authenticated user", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.businessCard.list();

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: 1,
      name: "Test User",
      email: "test@example.com",
    });
  });
});

describe("businessCard.get", () => {
  it("returns a single business card by id", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.businessCard.get({ id: 1 });

    expect(result).toMatchObject({
      id: 1,
      name: "Test User",
      company: "Test Corp",
    });
  });
});

describe("businessCard.update", () => {
  it("updates business card info", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.businessCard.update({
      id: 1,
      name: "Updated Name",
      email: "updated@example.com",
    });

    expect(result).toEqual({ success: true });
  });
});

describe("businessCard.delete", () => {
  it("deletes a business card", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.businessCard.delete({ id: 1 });

    expect(result).toEqual({ success: true });
  });
});
