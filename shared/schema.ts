import { sql, relations } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
  pgEnum,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Enums
export const userRoleEnum = pgEnum('user_role', ['admin', 'mentor', 'student']);
export const taskStatusEnum = pgEnum('task_status', ['todo', 'in_progress', 'completed', 'overdue']);
export const taskPriorityEnum = pgEnum('task_priority', ['low', 'medium', 'high']);
export const taskDifficultyEnum = pgEnum('task_difficulty', ['easy', 'medium', 'hard']);

// Core tables
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: userRoleEnum('role').notNull().default('student'),
  points: integer('points').notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const groups = pgTable("groups", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const mentorGroups = pgTable("mentor_groups", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  mentorId: varchar("mentor_id").notNull().references(() => users.id),
  groupId: varchar("group_id").notNull().references(() => groups.id),
});

export const studentGroups = pgTable("student_groups", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull().references(() => users.id),
  groupId: varchar("group_id").notNull().references(() => groups.id),
  mentorId: varchar("mentor_id").references(() => users.id),
});

export const tasks = pgTable("tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title").notNull(),
  description: text("description"),
  assignerId: varchar("assigner_id").notNull().references(() => users.id),
  groupId: varchar("group_id").references(() => groups.id),
  priority: taskPriorityEnum('priority').notNull().default('medium'),
  difficulty: taskDifficultyEnum('difficulty').notNull().default('medium'),
  points: integer('points').notNull().default(10),
  status: taskStatusEnum('status').notNull().default('todo'),
  dueDate: timestamp("due_date"),
  isRecurring: boolean("is_recurring").notNull().default(false),
  recurrencePattern: text("recurrence_pattern"),
  estimatedTime: integer("estimated_time_minutes"),
  mentorNotes: text("mentor_notes"),
  studentNotes: text("student_notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const taskAssignments = pgTable("task_assignments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull().references(() => tasks.id),
  studentId: varchar("student_id").notNull().references(() => users.id),
  status: taskStatusEnum('status').notNull().default('todo'),
  completedAt: timestamp("completed_at"),
  score: integer('score'),
});

export const targets = pgTable("targets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ownerId: varchar("owner_id").notNull().references(() => users.id),
  title: varchar("title").notNull(),
  description: text("description"),
  targetType: varchar("target_type").notNull(), // 'daily', 'weekly', 'monthly', 'quarterly'
  targetValue: integer("target_value").notNull(),
  progressValue: integer("progress_value").notNull().default(0),
  deadline: timestamp("deadline"),
  isCompleted: boolean("is_completed").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const achievements = pgTable("achievements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  title: varchar("title").notNull(),
  description: text("description"),
  badgeIcon: varchar("badge_icon"),
  points: integer('points').notNull().default(0),
  earnedAt: timestamp("earned_at").defaultNow(),
});

export const perks = pgTable("perks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title").notNull(),
  description: text("description"),
  costPoints: integer("cost_points").notNull(),
  quantity: integer("quantity"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const perkRedemptions = pgTable("perk_redemptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  perkId: varchar("perk_id").notNull().references(() => perks.id),
  redeemedAt: timestamp("redeemed_at").defaultNow(),
  isApproved: boolean("is_approved").notNull().default(false),
});

export const taskComments = pgTable("task_comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull().references(() => tasks.id),
  authorId: varchar("author_id").notNull().references(() => users.id),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const activityLog = pgTable("activity_log", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  action: varchar("action").notNull(),
  entityType: varchar("entity_type"),
  entityId: varchar("entity_id"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  assignedTasks: many(tasks),
  taskAssignments: many(taskAssignments),
  targets: many(targets),
  achievements: many(achievements),
  perkRedemptions: many(perkRedemptions),
  comments: many(taskComments),
  activityLogs: many(activityLog),
  mentorGroups: many(mentorGroups),
  studentGroups: many(studentGroups),
}));

export const tasksRelations = relations(tasks, ({ one, many }) => ({
  assigner: one(users, {
    fields: [tasks.assignerId],
    references: [users.id],
  }),
  group: one(groups, {
    fields: [tasks.groupId],
    references: [groups.id],
  }),
  assignments: many(taskAssignments),
  comments: many(taskComments),
}));

export const taskAssignmentsRelations = relations(taskAssignments, ({ one }) => ({
  task: one(tasks, {
    fields: [taskAssignments.taskId],
    references: [tasks.id],
  }),
  student: one(users, {
    fields: [taskAssignments.studentId],
    references: [users.id],
  }),
}));

export const groupsRelations = relations(groups, ({ many }) => ({
  tasks: many(tasks),
  mentorGroups: many(mentorGroups),
  studentGroups: many(studentGroups),
}));

// Insert schemas
export const upsertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTaskSchema = createInsertSchema(tasks).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTargetSchema = createInsertSchema(targets).omit({
  id: true,
  createdAt: true,
});

export const insertGroupSchema = createInsertSchema(groups).omit({
  id: true,
  createdAt: true,
});

export const insertTaskCommentSchema = createInsertSchema(taskComments).omit({
  id: true,
  createdAt: true,
});

// Types
export type UpsertUser = z.infer<typeof upsertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;
export type Task = typeof tasks.$inferSelect;
export type TaskAssignment = typeof taskAssignments.$inferSelect;
export type Target = typeof targets.$inferSelect;
export type InsertTarget = z.infer<typeof insertTargetSchema>;
export type Achievement = typeof achievements.$inferSelect;
export type Perk = typeof perks.$inferSelect;
export type PerkRedemption = typeof perkRedemptions.$inferSelect;
export type Group = typeof groups.$inferSelect;
export type InsertGroup = z.infer<typeof insertGroupSchema>;
export type TaskComment = typeof taskComments.$inferSelect;
export type InsertTaskComment = z.infer<typeof insertTaskCommentSchema>;
export type ActivityLog = typeof activityLog.$inferSelect;
