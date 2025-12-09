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
      notes: "Met at conference",
      eventId: 1,
      eventName: "Tech Conference 2025",
      imageUrl: "https://example.com/image.jpg",
      imageKey: "business-cards/1/test.jpg",
      createdAt: new Date(),
      updatedAt: new Date(),
      createdByName: "Test User",
      createdByEmail: "test@example.com",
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
    notes: "Met at conference",
    eventId: 1,
    imageUrl: "https://example.com/image.jpg",
    imageKey: "business-cards/1/test.jpg",
    createdAt: new Date(),
    updatedAt: new Date(),
  }),
  updateBusinessCard: vi.fn().mockResolvedValue(true),
  deleteBusinessCard: vi.fn().mockResolvedValue(true),
  createEvent: vi.fn().mockResolvedValue(1),
  getEventsByUserId: vi.fn().mockResolvedValue([
    {
      id: 1,
      userId: 1,
      name: "Tech Conference 2025",
      createdAt: new Date(),
    },
  ]),
  deleteEvent: vi.fn().mockResolvedValue(true),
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
      notes: "Met at conference",
      eventName: "Tech Conference 2025",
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
  it("updates business card info including notes and eventId", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.businessCard.update({
      id: 1,
      name: "Updated Name",
      email: "updated@example.com",
      notes: "Updated notes",
      eventId: 2,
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

describe("event.list", () => {
  it("returns events for authenticated user", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.event.list();

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: 1,
      name: "Tech Conference 2025",
    });
  });
});

describe("event.create", () => {
  it("creates a new event", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.event.create({ name: "New Event" });

    expect(result).toMatchObject({
      id: 1,
      name: "New Event",
    });
  });
});

describe("event.delete", () => {
  it("deletes an event", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.event.delete({ id: 1 });

    expect(result).toEqual({ success: true });
  });
});
