import { eq, and, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, businessCards, InsertBusinessCard, BusinessCard, events, InsertEvent, Event } from "../drizzle/schema";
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

// Event CRUD operations

export async function createEvent(event: InsertEvent): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(events).values(event);
  return result[0].insertId;
}

export async function getEventsByUserId(userId: number): Promise<Event[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.select().from(events)
    .where(eq(events.userId, userId))
    .orderBy(desc(events.createdAt));
}

export async function deleteEvent(id: number, userId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.delete(events)
    .where(and(eq(events.id, id), eq(events.userId, userId)));

  return result[0].affectedRows > 0;
}

// Business Card CRUD operations

export async function createBusinessCard(card: InsertBusinessCard): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(businessCards).values(card);
  return result[0].insertId;
}

export type BusinessCardWithUser = {
  id: number;
  userId: number;
  name: string | null;
  email: string | null;
  phone: string | null;
  title: string | null;
  company: string | null;
  notes: string | null;
  eventId: number | null;
  eventName: string | null;
  imageUrl: string | null;
  imageKey: string | null;
  createdAt: Date;
  updatedAt: Date;
  createdByName: string | null;
  createdByEmail: string | null;
};

export async function getBusinessCardsByUserId(userId: number): Promise<BusinessCardWithUser[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db
    .select({
      id: businessCards.id,
      userId: businessCards.userId,
      name: businessCards.name,
      email: businessCards.email,
      phone: businessCards.phone,
      title: businessCards.title,
      company: businessCards.company,
      notes: businessCards.notes,
      eventId: businessCards.eventId,
      eventName: events.name,
      imageUrl: businessCards.imageUrl,
      imageKey: businessCards.imageKey,
      createdAt: businessCards.createdAt,
      updatedAt: businessCards.updatedAt,
      createdByName: users.name,
      createdByEmail: users.email,
    })
    .from(businessCards)
    .leftJoin(users, eq(businessCards.userId, users.id))
    .leftJoin(events, eq(businessCards.eventId, events.id))
    .where(eq(businessCards.userId, userId))
    .orderBy(desc(businessCards.createdAt));

  return result;
}

export async function getBusinessCardById(id: number, userId: number): Promise<BusinessCard | undefined> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select().from(businessCards)
    .where(and(eq(businessCards.id, id), eq(businessCards.userId, userId)))
    .limit(1);

  return result[0];
}

export async function updateBusinessCard(
  id: number,
  userId: number,
  data: Partial<Pick<BusinessCard, 'name' | 'email' | 'phone' | 'title' | 'company' | 'notes' | 'eventId'>>
): Promise<boolean> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.update(businessCards)
    .set(data)
    .where(and(eq(businessCards.id, id), eq(businessCards.userId, userId)));

  return result[0].affectedRows > 0;
}

export async function deleteBusinessCard(id: number, userId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.delete(businessCards)
    .where(and(eq(businessCards.id, id), eq(businessCards.userId, userId)));

  return result[0].affectedRows > 0;
}
