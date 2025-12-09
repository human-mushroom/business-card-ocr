import { describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock db functions
vi.mock("./db", () => ({
  getAllBusinessCards: vi.fn().mockResolvedValue([
    {
      id: 1,
      name: "山田太郎",
      email: "yamada@example.com",
      mobile: "090-1234-5678",
      phone: "03-1234-5678",
      title: "部長",
      company: "株式会社テスト",
      department: "営業部",
      companyWebsite: "https://example.com",
      companyAddress: "東京都渋谷区",
      leadsResource: 1,
      leadsResourceName: "展示会2024",
      contactPerson: "佐藤",
      industry: "IT",
      currentStatus: "商談中",
      concerns: "予算について",
      lastFollowUpDate: new Date("2024-01-15"),
      nextFollowUpDate: new Date("2024-02-01"),
      meetingNotes: "初回ミーティング完了",
      imageUrl: "https://example.com/image.jpg",
      imageKey: "cards/test.jpg",
      createdBy: "テストユーザー",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ]),
  getBusinessCardById: vi.fn().mockResolvedValue({
    id: 1,
    name: "山田太郎",
    email: "yamada@example.com",
    mobile: "090-1234-5678",
    phone: "03-1234-5678",
    title: "部長",
    company: "株式会社テスト",
    department: "営業部",
    companyWebsite: "https://example.com",
    companyAddress: "東京都渋谷区",
    leadsResource: 1,
    contactPerson: "佐藤",
    industry: "IT",
    currentStatus: "商談中",
    concerns: "予算について",
    lastFollowUpDate: new Date("2024-01-15"),
    nextFollowUpDate: new Date("2024-02-01"),
    meetingNotes: "初回ミーティング完了",
    imageUrl: "https://example.com/image.jpg",
    imageKey: "cards/test.jpg",
    createdBy: "テストユーザー",
    createdAt: new Date(),
    updatedAt: new Date(),
  }),
  createBusinessCard: vi.fn().mockResolvedValue({
    id: 2,
    name: "新規ユーザー",
    email: "new@example.com",
    mobile: "090-9999-9999",
    phone: null,
    title: "マネージャー",
    company: "新会社",
    department: null,
    companyWebsite: null,
    companyAddress: null,
    leadsResource: null,
    leadsResourceName: null,
    contactPerson: null,
    industry: null,
    currentStatus: null,
    concerns: null,
    lastFollowUpDate: null,
    nextFollowUpDate: null,
    meetingNotes: null,
    imageUrl: "https://example.com/new.jpg",
    imageKey: "cards/new.jpg",
    createdBy: "テストユーザー",
    createdAt: new Date(),
    updatedAt: new Date(),
  }),
  updateBusinessCard: vi.fn().mockResolvedValue(true),
  deleteBusinessCard: vi.fn().mockResolvedValue(true),
  getAllEvents: vi.fn().mockResolvedValue([
    { id: 1, name: "展示会2024", createdAt: new Date() },
    { id: 2, name: "セミナー2024", createdAt: new Date() },
  ]),
  createEvent: vi.fn().mockResolvedValue(3),
  deleteEvent: vi.fn().mockResolvedValue(true),
  upsertUser: vi.fn(),
  getUserByOpenId: vi.fn(),
}));

// Mock storage
vi.mock("./storage", () => ({
  storagePut: vi.fn().mockResolvedValue({
    key: "cards/test.jpg",
    url: "https://example.com/test.jpg",
  }),
}));

// Mock LLM
vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn().mockResolvedValue({
    choices: [
      {
        message: {
          content: JSON.stringify({
            name: "山田太郎",
            email: "yamada@example.com",
            mobile: "090-1234-5678",
            phone: "03-1234-5678",
            title: "部長",
            company: "株式会社テスト",
            department: "営業部",
            companyWebsite: "https://example.com",
            companyAddress: "東京都渋谷区",
            industry: "IT",
          }),
        },
      },
    ],
  }),
}));

function createContext(): TrpcContext {
  return {
    user: null,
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
  it("returns all business cards (public access)", async () => {
    const ctx = createContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.businessCard.list();

    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("山田太郎");
    expect(result[0].company).toBe("株式会社テスト");
    expect(result[0].title).toBe("部長");
  });
});

describe("businessCard.get", () => {
  it("returns a single business card by id", async () => {
    const ctx = createContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.businessCard.get({ id: 1 });

    expect(result).toMatchObject({
      id: 1,
      name: "山田太郎",
      company: "株式会社テスト",
    });
  });
});

describe("businessCard.update", () => {
  it("updates business card info", async () => {
    const ctx = createContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.businessCard.update({
      id: 1,
      name: "Updated Name",
      email: "updated@example.com",
      contactPerson: "田中",
    });

    expect(result).toEqual({ success: true });
  });
});

describe("businessCard.delete", () => {
  it("deletes a business card", async () => {
    const ctx = createContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.businessCard.delete({ id: 1 });

    expect(result).toEqual({ success: true });
  });
});

describe("event.list", () => {
  it("returns all events (public access)", async () => {
    const ctx = createContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.event.list();

    expect(result).toHaveLength(2);
    expect(result[0].name).toBe("展示会2024");
    expect(result[1].name).toBe("セミナー2024");
  });
});

describe("event.create", () => {
  it("creates a new event", async () => {
    const ctx = createContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.event.create({ name: "New Event" });

    expect(result).toMatchObject({
      id: 3,
      name: "New Event",
    });
  });
});

describe("event.delete", () => {
  it("deletes an event", async () => {
    const ctx = createContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.event.delete({ id: 1 });

    expect(result).toEqual({ success: true });
  });
});

describe("auth.logout", () => {
  it("clears the session cookie and reports success", async () => {
    const ctx = createContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.logout();

    expect(result).toEqual({ success: true });
  });
});
