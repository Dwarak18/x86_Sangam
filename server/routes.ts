import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertTaskSchema, insertTargetSchema, insertTaskCommentSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Task routes
  app.post('/api/tasks', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || (user.role !== 'admin' && user.role !== 'mentor')) {
        return res.status(403).json({ message: "Unauthorized to create tasks" });
      }

      const taskData = insertTaskSchema.parse({ ...req.body, assignerId: userId });
      const task = await storage.createTask(taskData);
      
      // If students are specified, assign the task
      if (req.body.studentIds && Array.isArray(req.body.studentIds)) {
        for (const studentId of req.body.studentIds) {
          await storage.assignTaskToStudent(task.id, studentId);
        }
      }

      await storage.logActivity(userId, 'task_created', 'task', task.id);
      
      // Broadcast to WebSocket clients
      broadcastTaskUpdate(task, 'created');
      
      res.json(task);
    } catch (error) {
      console.error("Error creating task:", error);
      res.status(400).json({ message: "Failed to create task" });
    }
  });

  app.get('/api/tasks', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { startDate, endDate } = req.query;
      
      const start = startDate ? new Date(startDate as string) : undefined;
      const end = endDate ? new Date(endDate as string) : undefined;
      
      const tasks = await storage.getTasksForUser(userId, start, end);
      res.json(tasks);
    } catch (error) {
      console.error("Error fetching tasks:", error);
      res.status(500).json({ message: "Failed to fetch tasks" });
    }
  });

  app.put('/api/tasks/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const taskId = req.params.id;
      
      const task = await storage.getTask(taskId);
      if (!task) {
        return res.status(404).json({ message: "Task not found" });
      }

      const user = await storage.getUser(userId);
      if (!user || (user.role !== 'admin' && user.role !== 'mentor' && task.assignerId !== userId)) {
        return res.status(403).json({ message: "Unauthorized to update task" });
      }

      const updates = req.body;
      const updatedTask = await storage.updateTask(taskId, updates);
      
      await storage.logActivity(userId, 'task_updated', 'task', taskId);
      
      // Broadcast to WebSocket clients
      broadcastTaskUpdate(updatedTask, 'updated');
      
      res.json(updatedTask);
    } catch (error) {
      console.error("Error updating task:", error);
      res.status(400).json({ message: "Failed to update task" });
    }
  });

  app.post('/api/tasks/:id/complete', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const taskId = req.params.id;
      
      const assignment = await storage.updateTaskAssignment(taskId, userId, {
        status: 'completed',
        completedAt: new Date(),
      });
      
      // Award points and check for achievements
      const task = await storage.getTask(taskId);
      if (task) {
        const user = await storage.getUser(userId);
        if (user) {
          // Update user points
          await storage.upsertUser({ 
            ...user, 
            points: user.points + task.points 
          });
          
          // Check for streak achievements
          await checkAndAwardAchievements(userId);
        }
      }
      
      await storage.logActivity(userId, 'task_completed', 'task', taskId);
      
      res.json(assignment);
    } catch (error) {
      console.error("Error completing task:", error);
      res.status(400).json({ message: "Failed to complete task" });
    }
  });

  // Target routes
  app.post('/api/targets', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const targetData = insertTargetSchema.parse({ ...req.body, ownerId: userId });
      const target = await storage.createTarget(targetData);
      
      await storage.logActivity(userId, 'target_created', 'target', target.id);
      
      res.json(target);
    } catch (error) {
      console.error("Error creating target:", error);
      res.status(400).json({ message: "Failed to create target" });
    }
  });

  app.get('/api/targets', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const targets = await storage.getTargetsForUser(userId);
      res.json(targets);
    } catch (error) {
      console.error("Error fetching targets:", error);
      res.status(500).json({ message: "Failed to fetch targets" });
    }
  });

  // Comment routes
  app.post('/api/tasks/:id/comments', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const taskId = req.params.id;
      
      const commentData = insertTaskCommentSchema.parse({
        taskId,
        authorId: userId,
        content: req.body.content,
      });
      
      const comment = await storage.addTaskComment(commentData);
      res.json(comment);
    } catch (error) {
      console.error("Error adding comment:", error);
      res.status(400).json({ message: "Failed to add comment" });
    }
  });

  app.get('/api/tasks/:id/comments', isAuthenticated, async (req: any, res) => {
    try {
      const taskId = req.params.id;
      const comments = await storage.getTaskComments(taskId);
      res.json(comments);
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).json({ message: "Failed to fetch comments" });
    }
  });

  // Achievement routes
  app.get('/api/achievements', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const achievements = await storage.getAchievementsForUser(userId);
      res.json(achievements);
    } catch (error) {
      console.error("Error fetching achievements:", error);
      res.status(500).json({ message: "Failed to fetch achievements" });
    }
  });

  // Perk routes
  app.get('/api/perks', isAuthenticated, async (req: any, res) => {
    try {
      const perks = await storage.getPerks();
      res.json(perks);
    } catch (error) {
      console.error("Error fetching perks:", error);
      res.status(500).json({ message: "Failed to fetch perks" });
    }
  });

  app.post('/api/perks/:id/redeem', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const perkId = req.params.id;
      
      const redemption = await storage.redeemPerk(userId, perkId);
      await storage.logActivity(userId, 'perk_redeemed', 'perk', perkId);
      
      res.json(redemption);
    } catch (error) {
      console.error("Error redeeming perk:", error);
      res.status(400).json({ message: error instanceof Error ? error.message : 'Failed to redeem perk' });
    }
  });

  // Analytics routes
  app.get('/api/dashboard/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const stats = await storage.getUserStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // Group routes (for mentors and admins)
  app.get('/api/groups', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      let groups;
      if (user.role === 'admin') {
        groups = await storage.getGroups();
      } else if (user.role === 'mentor') {
        groups = await storage.getGroupsForMentor(userId);
      } else {
        return res.status(403).json({ message: "Unauthorized" });
      }
      
      res.json(groups);
    } catch (error) {
      console.error("Error fetching groups:", error);
      res.status(500).json({ message: "Failed to fetch groups" });
    }
  });

  const httpServer = createServer(app);
  
  // WebSocket setup
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  wss.on('connection', (ws: WebSocket, req) => {
    console.log('WebSocket client connected');
    
    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        // Handle WebSocket messages
        console.log('Received WebSocket message:', data);
      } catch (error) {
        console.error('Invalid WebSocket message:', error);
      }
    });
    
    ws.on('close', () => {
      console.log('WebSocket client disconnected');
    });
  });

  // Function to broadcast task updates
  function broadcastTaskUpdate(task: any, action: string) {
    const message = JSON.stringify({
      type: 'task_update',
      action,
      data: task,
    });
    
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  // Function to check and award achievements
  async function checkAndAwardAchievements(userId: string) {
    try {
      const stats = await storage.getUserStats(userId);
      
      // Award streak achievements
      if (stats.currentStreak >= 7) {
        await storage.createAchievement(userId, '7-Day Streak', 'Completed tasks for 7 consecutive days', 100);
      }
      
      // Award completion achievements
      if (stats.tasksCompleted >= 50) {
        await storage.createAchievement(userId, 'Code Master', 'Completed 50 coding challenges', 250);
      }
    } catch (error) {
      console.error('Error checking achievements:', error);
    }
  }

  return httpServer;
}
