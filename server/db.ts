import { eq, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, businessCards, InsertBusinessCard, BusinessCard, events, InsertEvent, Event, industries, InsertIndustry, Industry, statuses, InsertStatus, Status } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Event CRUD operations - Now public (no userId required)

export async function createEvent(event: InsertEvent): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(events).values(event);
  return result[0].insertId;
}

export async function getAllEvents(): Promise<Event[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.select().from(events)
    .orderBy(desc(events.createdAt));
}

export async function deleteEvent(id: number): Promise<boolean> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.delete(events)
    .where(eq(events.id, id));

  return result[0].affectedRows > 0;
}

// Industry CRUD operations

export async function createIndustry(industry: InsertIndustry): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(industries).values(industry);
  return result[0].insertId;
}

export async function getAllIndustries(): Promise<Industry[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.select().from(industries).orderBy(industries.name);
}

export async function deleteIndustry(id: number): Promise<boolean> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.delete(industries).where(eq(industries.id, id));
  return result[0].affectedRows > 0;
}

// Status CRUD operations

export async function createStatus(status: InsertStatus): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(statuses).values(status);
  return result[0].insertId;
}

export async function getAllStatuses(): Promise<Status[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.select().from(statuses).orderBy(statuses.id);
}

export async function deleteStatus(id: number): Promise<boolean> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.delete(statuses).where(eq(statuses.id, id));
  return result[0].affectedRows > 0;
}

// Get all users for Contact Person dropdown

export async function getAllUsers(): Promise<{ id: number; name: string | null; email: string | null }[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.select({
    id: users.id,
    name: users.name,
    email: users.email,
  }).from(users).orderBy(users.name);
}

// Business Card CRUD operations - Now public (all team members can view all cards)

export async function createBusinessCard(card: InsertBusinessCard): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(businessCards).values(card);
  return result[0].insertId;
}

export type BusinessCardWithDetails = {
  id: number;
  name: string | null;
  email: string | null;
  companyWebsite: string | null;
  companyAddress: string | null;
  company: string | null;
  mobile: string | null;
  title: string | null;
  department: string | null;
  phone: string | null;
  leadsResource: number | null;
  leadsResourceName: string | null;
  contactPerson: string | null;
  industry: string | null;
  currentStatus: string | null;
  concerns: string | null;
  lastFollowUpDate: Date | null;
  nextFollowUpDate: Date | null;
  meetingNotes: string | null;
  imageUrl: string | null;
  imageKey: string | null;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export async function getAllBusinessCards(): Promise<BusinessCardWithDetails[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db
    .select({
      id: businessCards.id,
      name: businessCards.name,
      email: businessCards.email,
      companyWebsite: businessCards.companyWebsite,
      companyAddress: businessCards.companyAddress,
      company: businessCards.company,
      mobile: businessCards.mobile,
      title: businessCards.title,
      department: businessCards.department,
      phone: businessCards.phone,
      leadsResource: businessCards.leadsResource,
      leadsResourceName: events.name,
      contactPerson: businessCards.contactPerson,
      industry: businessCards.industry,
      currentStatus: businessCards.currentStatus,
      concerns: businessCards.concerns,
      lastFollowUpDate: businessCards.lastFollowUpDate,
      nextFollowUpDate: businessCards.nextFollowUpDate,
      meetingNotes: businessCards.meetingNotes,
      imageUrl: businessCards.imageUrl,
      imageKey: businessCards.imageKey,
      createdBy: businessCards.createdBy,
      createdAt: businessCards.createdAt,
      updatedAt: businessCards.updatedAt,
    })
    .from(businessCards)
    .leftJoin(events, eq(businessCards.leadsResource, events.id))
    .orderBy(desc(businessCards.createdAt));

  return result;
}

export async function getBusinessCardById(id: number): Promise<BusinessCard | undefined> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select().from(businessCards)
    .where(eq(businessCards.id, id))
    .limit(1);

  return result[0];
}

export async function updateBusinessCard(
  id: number,
  data: Partial<Omit<BusinessCard, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<boolean> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.update(businessCards)
    .set(data)
    .where(eq(businessCards.id, id));

  return result[0].affectedRows > 0;
}

export async function deleteBusinessCard(id: number): Promise<boolean> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.delete(businessCards)
    .where(eq(businessCards.id, id));

  return result[0].affectedRows > 0;
}
