import {
  users,
  tasks,
  taskAssignments,
  targets,
  achievements,
  perks,
  perkRedemptions,
  groups,
  taskComments,
  activityLog,
  mentorGroups,
  studentGroups,
  type User,
  type UpsertUser,
  type Task,
  type InsertTask,
  type TaskAssignment,
  type Target,
  type InsertTarget,
  type Achievement,
  type Perk,
  type PerkRedemption,
  type Group,
  type InsertGroup,
  type TaskComment,
  type InsertTaskComment,
  type ActivityLog,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, sql, gte, lte, inArray } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Task operations
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: string, updates: Partial<InsertTask>): Promise<Task>;
  deleteTask(id: string): Promise<void>;
  getTask(id: string): Promise<Task | undefined>;
  getTasksForUser(userId: string, startDate?: Date, endDate?: Date): Promise<TaskAssignment[]>;
  getTasksForGroup(groupId: string): Promise<Task[]>;
  assignTaskToStudent(taskId: string, studentId: string): Promise<TaskAssignment>;
  updateTaskAssignment(taskId: string, studentId: string, updates: Partial<TaskAssignment>): Promise<TaskAssignment>;
  
  // Target operations
  createTarget(target: InsertTarget): Promise<Target>;
  updateTarget(id: string, updates: Partial<InsertTarget>): Promise<Target>;
  getTargetsForUser(userId: string): Promise<Target[]>;
  
  // Group operations
  createGroup(group: InsertGroup): Promise<Group>;
  getGroups(): Promise<Group[]>;
  getGroupsForMentor(mentorId: string): Promise<Group[]>;
  getStudentsInGroup(groupId: string): Promise<User[]>;
  assignMentorToGroup(mentorId: string, groupId: string): Promise<void>;
  assignStudentToGroup(studentId: string, groupId: string, mentorId?: string): Promise<void>;
  
  // Achievement operations
  createAchievement(userId: string, title: string, description: string, points: number): Promise<Achievement>;
  getAchievementsForUser(userId: string): Promise<Achievement[]>;
  
  // Perk operations
  getPerks(): Promise<Perk[]>;
  redeemPerk(userId: string, perkId: string): Promise<PerkRedemption>;
  
  // Comment operations
  addTaskComment(comment: InsertTaskComment): Promise<TaskComment>;
  getTaskComments(taskId: string): Promise<TaskComment[]>;
  
  // Analytics operations
  getUserStats(userId: string): Promise<any>;
  getGroupStats(groupId: string): Promise<any>;
  getSystemStats(): Promise<any>;
  
  // Activity log
  logActivity(userId: string, action: string, entityType?: string, entityId?: string, metadata?: any): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.email,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Task operations
  async createTask(task: InsertTask): Promise<Task> {
    const [newTask] = await db.insert(tasks).values(task).returning();
    return newTask;
  }

  async updateTask(id: string, updates: Partial<InsertTask>): Promise<Task> {
    const [updatedTask] = await db
      .update(tasks)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(tasks.id, id))
      .returning();
    return updatedTask;
  }

  async deleteTask(id: string): Promise<void> {
    await db.delete(tasks).where(eq(tasks.id, id));
  }

  async getTask(id: string): Promise<Task | undefined> {
    const [task] = await db.select().from(tasks).where(eq(tasks.id, id));
    return task;
  }

  async getTasksForUser(userId: string, startDate?: Date, endDate?: Date): Promise<TaskAssignment[]> {
    const whereConditions = [eq(taskAssignments.studentId, userId)];
    
    if (startDate && endDate) {
      whereConditions.push(
        gte(tasks.dueDate, startDate),
        lte(tasks.dueDate, endDate)
      );
    }
    
    return db
      .select({
        id: taskAssignments.id,
        taskId: taskAssignments.taskId,
        studentId: taskAssignments.studentId,
        status: taskAssignments.status,
        completedAt: taskAssignments.completedAt,
        score: taskAssignments.score,
        task: tasks,
      })
      .from(taskAssignments)
      .innerJoin(tasks, eq(taskAssignments.taskId, tasks.id))
      .where(and(...whereConditions))
      .orderBy(desc(tasks.dueDate));
  }

  async getTasksForGroup(groupId: string): Promise<Task[]> {
    return db
      .select()
      .from(tasks)
      .where(eq(tasks.groupId, groupId))
      .orderBy(desc(tasks.createdAt));
  }

  async assignTaskToStudent(taskId: string, studentId: string): Promise<TaskAssignment> {
    const [assignment] = await db
      .insert(taskAssignments)
      .values({ taskId, studentId })
      .returning();
    return assignment;
  }

  async updateTaskAssignment(taskId: string, studentId: string, updates: Partial<TaskAssignment>): Promise<TaskAssignment> {
    const [updated] = await db
      .update(taskAssignments)
      .set(updates)
      .where(and(eq(taskAssignments.taskId, taskId), eq(taskAssignments.studentId, studentId)))
      .returning();
    return updated;
  }

  // Target operations
  async createTarget(target: InsertTarget): Promise<Target> {
    const [newTarget] = await db.insert(targets).values(target).returning();
    return newTarget;
  }

  async updateTarget(id: string, updates: Partial<InsertTarget>): Promise<Target> {
    const [updated] = await db
      .update(targets)
      .set(updates)
      .where(eq(targets.id, id))
      .returning();
    return updated;
  }

  async getTargetsForUser(userId: string): Promise<Target[]> {
    return db
      .select()
      .from(targets)
      .where(eq(targets.ownerId, userId))
      .orderBy(desc(targets.createdAt));
  }

  // Group operations
  async createGroup(group: InsertGroup): Promise<Group> {
    const [newGroup] = await db.insert(groups).values(group).returning();
    return newGroup;
  }

  async getGroups(): Promise<Group[]> {
    return db.select().from(groups).orderBy(asc(groups.name));
  }

  async getGroupsForMentor(mentorId: string): Promise<Group[]> {
    return db
      .select({
        id: groups.id,
        name: groups.name,
        description: groups.description,
        createdAt: groups.createdAt,
      })
      .from(groups)
      .innerJoin(mentorGroups, eq(groups.id, mentorGroups.groupId))
      .where(eq(mentorGroups.mentorId, mentorId));
  }

  async getStudentsInGroup(groupId: string): Promise<User[]> {
    return db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        profileImageUrl: users.profileImageUrl,
        role: users.role,
        points: users.points,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .innerJoin(studentGroups, eq(users.id, studentGroups.studentId))
      .where(eq(studentGroups.groupId, groupId));
  }

  async assignMentorToGroup(mentorId: string, groupId: string): Promise<void> {
    await db.insert(mentorGroups).values({ mentorId, groupId });
  }

  async assignStudentToGroup(studentId: string, groupId: string, mentorId?: string): Promise<void> {
    await db.insert(studentGroups).values({ studentId, groupId, mentorId });
  }

  // Achievement operations
  async createAchievement(userId: string, title: string, description: string, points: number): Promise<Achievement> {
    const [achievement] = await db
      .insert(achievements)
      .values({ userId, title, description, points })
      .returning();
    
    // Update user points
    await db
      .update(users)
      .set({ points: sql`${users.points} + ${points}` })
      .where(eq(users.id, userId));
    
    return achievement;
  }

  async getAchievementsForUser(userId: string): Promise<Achievement[]> {
    return db
      .select()
      .from(achievements)
      .where(eq(achievements.userId, userId))
      .orderBy(desc(achievements.earnedAt));
  }

  // Perk operations
  async getPerks(): Promise<Perk[]> {
    return db
      .select()
      .from(perks)
      .where(eq(perks.isActive, true))
      .orderBy(asc(perks.costPoints));
  }

  async redeemPerk(userId: string, perkId: string): Promise<PerkRedemption> {
    const [perk] = await db.select().from(perks).where(eq(perks.id, perkId));
    if (!perk) throw new Error('Perk not found');

    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user || user.points < perk.costPoints) {
      throw new Error('Insufficient points');
    }

    // Deduct points
    await db
      .update(users)
      .set({ points: sql`${users.points} - ${perk.costPoints}` })
      .where(eq(users.id, userId));

    // Create redemption record
    const [redemption] = await db
      .insert(perkRedemptions)
      .values({ userId, perkId })
      .returning();

    return redemption;
  }

  // Comment operations
  async addTaskComment(comment: InsertTaskComment): Promise<TaskComment> {
    const [newComment] = await db.insert(taskComments).values(comment).returning();
    return newComment;
  }

  async getTaskComments(taskId: string): Promise<TaskComment[]> {
    return db
      .select({
        id: taskComments.id,
        taskId: taskComments.taskId,
        authorId: taskComments.authorId,
        content: taskComments.content,
        createdAt: taskComments.createdAt,
        author: users,
      })
      .from(taskComments)
      .innerJoin(users, eq(taskComments.authorId, users.id))
      .where(eq(taskComments.taskId, taskId))
      .orderBy(asc(taskComments.createdAt));
  }

  // Analytics operations
  async getUserStats(userId: string): Promise<any> {
    const tasksCompleted = await db
      .select({ count: sql<number>`count(*)` })
      .from(taskAssignments)
      .where(and(eq(taskAssignments.studentId, userId), eq(taskAssignments.status, 'completed')));

    const totalTasks = await db
      .select({ count: sql<number>`count(*)` })
      .from(taskAssignments)
      .where(eq(taskAssignments.studentId, userId));

    const currentStreak = await this.calculateStreak(userId);
    
    return {
      tasksCompleted: tasksCompleted[0]?.count || 0,
      totalTasks: totalTasks[0]?.count || 0,
      completionRate: totalTasks[0]?.count ? (tasksCompleted[0]?.count / totalTasks[0]?.count) * 100 : 0,
      currentStreak,
    };
  }

  async getGroupStats(groupId: string): Promise<any> {
    // Implementation for group analytics
    return {};
  }

  async getSystemStats(): Promise<any> {
    // Implementation for system-wide analytics
    return {};
  }

  private async calculateStreak(userId: string): Promise<number> {
    // Simple streak calculation - count consecutive days with completed tasks
    // This is a simplified version; a more robust implementation would be needed
    return 0;
  }

  // Activity log
  async logActivity(userId: string, action: string, entityType?: string, entityId?: string, metadata?: any): Promise<void> {
    await db.insert(activityLog).values({
      userId,
      action,
      entityType,
      entityId,
      metadata,
    });
  }
}

export const storage = new DatabaseStorage();