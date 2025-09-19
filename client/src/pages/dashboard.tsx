import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Flame, Check, PieChart, Target as TargetIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { HeatmapCalendar } from '@/components/ui/heatmap-calendar';
import { TaskCard } from '@/components/ui/task-card';
import { ProgressRing } from '@/components/ui/progress-ring';
import { DashboardHeader } from '@/components/layout/dashboard-header';
import { Sidebar } from '@/components/layout/sidebar';
import { apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/hooks/useAuth';
import type { TaskAssignment, Target, Achievement } from '@shared/schema';
import { useToast } from '@/hooks/use-toast';
import { isUnauthorizedError } from '@/lib/authUtils';

export default function Dashboard() {
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, authLoading, toast]);

  // Fetch user stats
  const { data: stats } = useQuery<{
    currentStreak?: number;
    tasksCompleted?: number;
    totalTasks?: number;
    completionRate?: number;
  }>({
    queryKey: ['/api/dashboard/stats'],
    enabled: isAuthenticated,
  });

  // Fetch tasks
  const { data: tasks = [] } = useQuery<TaskAssignment[]>({
    queryKey: ['/api/tasks'],
    enabled: isAuthenticated,
  });

  // Fetch targets
  const { data: targets = [] } = useQuery<Target[]>({
    queryKey: ['/api/targets'],
    enabled: isAuthenticated,
  });

  // Fetch achievements
  const { data: achievements = [] } = useQuery<Achievement[]>({
    queryKey: ['/api/achievements'],
    enabled: isAuthenticated,
  });

  // Complete task mutation
  const completeTaskMutation = useMutation({
    mutationFn: async (taskId: string) => {
      await apiRequest('POST', `/api/tasks/${taskId}/complete`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tasks'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      toast({
        title: "Task completed!",
        description: "Great job! Keep up the good work.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to complete task. Please try again.",
        variant: "destructive",
      });
    },
  });

  // WebSocket connection for real-time updates
  useEffect(() => {
    if (!isAuthenticated) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const socket = new WebSocket(wsUrl);

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'task_update') {
          queryClient.invalidateQueries({ queryKey: ['/api/tasks'] });
          queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    return () => {
      socket.close();
    };
  }, [isAuthenticated, queryClient]);

  if (authLoading) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  // Generate activity data for heatmap
  const activityData = tasks
    .filter((task: any) => task.completedAt)
    .reduce((acc: any[], task: any) => {
      const date = new Date(task.completedAt).toISOString().split('T')[0];
      const existing = acc.find(item => item.date === date);
      if (existing) {
        existing.count++;
      } else {
        acc.push({ date, count: 1 });
      }
      return acc;
    }, []);

  // Get upcoming tasks (not completed and with due dates)
  const upcomingTasks = tasks
    .filter((task: any) => task.status !== 'completed' && task.task?.dueDate)
    .sort((a: any, b: any) => new Date(a.task.dueDate).getTime() - new Date(b.task.dueDate).getTime())
    .slice(0, 5);

  // Get recent achievements
  const recentAchievements = achievements.slice(0, 3);

  const handleCompleteTask = (taskId: string) => {
    completeTaskMutation.mutate(taskId);
  };

  const handleExport = () => {
    // TODO: Implement export functionality
    toast({
      title: "Export",
      description: "Export functionality coming soon!",
    });
  };

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      
      <main className="flex-1 overflow-y-auto bg-background">
        <div className="p-6">
          <DashboardHeader
            title="Student Dashboard"
            description="Track your progress and upcoming tasks"
            showExport
            onExport={handleExport}
          />
          
          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            <Card className="metric-card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Current Streak</p>
                    <p className="text-2xl font-bold text-success" data-testid="stat-streak">
                      {stats?.currentStreak || 0} days
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-success/10 rounded-lg flex items-center justify-center">
                    <Flame className="w-6 h-6 text-success" />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">Keep it up!</p>
              </CardContent>
            </Card>
            
            <Card className="metric-card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Tasks Completed</p>
                    <p className="text-2xl font-bold" data-testid="stat-completed">
                      {stats?.tasksCompleted || 0}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                    <Check className="w-6 h-6 text-primary" />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">This month</p>
              </CardContent>
            </Card>
            
            <Card className="metric-card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Completion Rate</p>
                    <p className="text-2xl font-bold text-primary" data-testid="stat-completion-rate">
                      {Math.round(stats?.completionRate || 0)}%
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-chart-2/10 rounded-lg flex items-center justify-center">
                    <PieChart className="w-6 h-6 text-chart-2" />
                  </div>
                </div>
                <p className="text-xs text-success mt-2">↗ Great progress!</p>
              </CardContent>
            </Card>
            
            <Card className="metric-card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Active Targets</p>
                    <p className="text-2xl font-bold text-warning" data-testid="stat-active-targets">
                      {targets.filter((t: any) => !t.isCompleted).length}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-warning/10 rounded-lg flex items-center justify-center">
                    <TargetIcon className="w-6 h-6 text-warning" />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">Keep pushing!</p>
              </CardContent>
            </Card>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Activity Calendar */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    Activity Calendar
                    <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                      <span>Less</span>
                      <div className="flex space-x-1">
                        <div className="heatmap-day bg-muted"></div>
                        <div className="heatmap-day bg-success/20"></div>
                        <div className="heatmap-day bg-success/50"></div>
                        <div className="heatmap-day bg-success/80"></div>
                        <div className="heatmap-day bg-success"></div>
                      </div>
                      <span>More</span>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <HeatmapCalendar
                    data={activityData}
                    onDateClick={setSelectedDate}
                  />
                  <div className="mt-4 text-sm text-muted-foreground">
                    <span data-testid="yearly-task-count">
                      {stats?.tasksCompleted || 0} tasks
                    </span> completed this year
                  </div>
                </CardContent>
              </Card>
            </div>
            
            {/* Upcoming Tasks */}
            <div>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    Upcoming Tasks
                    <span className="text-sm text-primary hover:text-primary/80 cursor-pointer">
                      View all
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {upcomingTasks.length > 0 ? (
                    upcomingTasks.map((taskAssignment: any) => (
                      <TaskCard
                        key={taskAssignment.id}
                        task={{
                          id: taskAssignment.taskId,
                          title: taskAssignment.task.title,
                          description: taskAssignment.task.description,
                          priority: taskAssignment.task.priority,
                          points: taskAssignment.task.points,
                          dueDate: taskAssignment.task.dueDate ? new Date(taskAssignment.task.dueDate) : undefined,
                          status: taskAssignment.status,
                        }}
                        onComplete={handleCompleteTask}
                      />
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No upcoming tasks
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
            {/* Progress Targets */}
            <Card>
              <CardHeader>
                <CardTitle>Progress Targets</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {targets.slice(0, 3).map((target: any) => (
                  <div key={target.id} className="flex items-center space-x-4">
                    <div className="relative">
                      <ProgressRing
                        progress={Math.round((target.progressValue / target.targetValue) * 100)}
                      />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium" data-testid="target-title">{target.title}</h4>
                      <p className="text-sm text-muted-foreground">{target.description}</p>
                      <div className="flex items-center space-x-4 mt-1 text-xs text-muted-foreground">
                        <span>{target.progressValue} of {target.targetValue} completed</span>
                        {target.deadline && (
                          <span>Due {new Date(target.deadline).toLocaleDateString()}</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {targets.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No active targets
                  </p>
                )}
              </CardContent>
            </Card>
            
            {/* Recent Achievements */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Recent Achievements
                  <span className="text-sm text-primary hover:text-primary/80 cursor-pointer">
                    View all
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {recentAchievements.map((achievement: any) => (
                  <div key={achievement.id} className="flex items-center space-x-4 p-3 bg-muted/50 rounded-lg">
                    <div className="w-12 h-12 bg-warning rounded-full flex items-center justify-center">
                      <span className="text-white text-lg">🏆</span>
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium text-sm" data-testid="achievement-title">
                        {achievement.title}
                      </h4>
                      <p className="text-xs text-muted-foreground">{achievement.description}</p>
                      <p className="text-xs text-muted-foreground">
                        Earned {new Date(achievement.earnedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center space-x-1 text-xs text-warning">
                        <span>+{achievement.points}</span>
                      </div>
                    </div>
                  </div>
                ))}
                {recentAchievements.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No achievements yet
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
