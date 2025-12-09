import { int, mysqlTable, text, timestamp, varchar, date } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: varchar("role", { length: 20 }).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Events table - stores event information for categorizing business cards (Leads resource)
 */
export const events = mysqlTable("events", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Event = typeof events.$inferSelect;
export type InsertEvent = typeof events.$inferInsert;

/**
 * Industries table - stores industry options for dropdown
 */
export const industries = mysqlTable("industries", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Industry = typeof industries.$inferSelect;
export type InsertIndustry = typeof industries.$inferInsert;

/**
 * Statuses table - stores status options for dropdown
 */
export const statuses = mysqlTable("statuses", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Status = typeof statuses.$inferSelect;
export type InsertStatus = typeof statuses.$inferInsert;

/**
 * Business cards table - stores OCR extracted information and manual inputs
 * Fields based on JP team requirements
 */
export const businessCards = mysqlTable("business_cards", {
  id: int("id").autoincrement().primaryKey(),
  
  // OCR extracted fields
  name: varchar("name", { length: 255 }),                    // 名前
  email: varchar("email", { length: 320 }),                  // メールアドレス
  companyWebsite: varchar("companyWebsite", { length: 512 }), // 会社のホームページリンク
  companyAddress: text("companyAddress"),                    // 会社の住所
  company: varchar("company", { length: 255 }),              // 会社名
  mobile: varchar("mobile", { length: 50 }),                 // 携帯番号
  title: varchar("title", { length: 255 }),                  // 肩書き (very important)
  department: varchar("department", { length: 255 }),        // 部署
  phone: varchar("phone", { length: 50 }),                   // 電話番号
  
  // Manual input fields
  leadsResource: int("leadsResource"),                       // Leads resource - どのイベントからもらったか (eventId)
  contactPerson: varchar("contactPerson", { length: 255 }),  // Contact Person - who will follow this guy
  industry: varchar("industry", { length: 255 }),            // Industry (can use AI)
  currentStatus: varchar("currentStatus", { length: 100 }),  // Current Status - following status
  concerns: text("concerns"),                                // Concern - meeting notes after MTG
  lastFollowUpDate: date("lastFollowUpDate"),               // Last Follow-up Date
  nextFollowUpDate: date("nextFollowUpDate"),               // Next Follow-up Date
  meetingNotes: text("meetingNotes"),                        // meeting notes - can attach meeting file
  
  // Image storage
  imageUrl: text("imageUrl"),
  imageKey: varchar("imageKey", { length: 512 }),
  
  // Metadata
  createdBy: varchar("createdBy", { length: 255 }),          // Who created this record
  createdAt: timestamp("createdAt").defaultNow().notNull(),  // created time
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type BusinessCard = typeof businessCards.$inferSelect;
export type InsertBusinessCard = typeof businessCards.$inferInsert;
