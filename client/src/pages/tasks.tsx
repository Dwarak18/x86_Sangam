import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TaskCard } from '@/components/ui/task-card';
import { DashboardHeader } from '@/components/layout/dashboard-header';
import { Sidebar } from '@/components/layout/sidebar';
import { apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { isUnauthorizedError } from '@/lib/authUtils';
import type { TaskAssignment } from '@shared/schema';

export default function Tasks() {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('all');

  // Fetch tasks
  const { data: tasks = [], isLoading } = useQuery<TaskAssignment[]>({
    queryKey: ['/api/tasks'],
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

  if (!isAuthenticated || !user) {
    return null;
  }

  const handleCompleteTask = (taskId: string) => {
    completeTaskMutation.mutate(taskId);
  };

  // Filter tasks based on status
  const filterTasks = (status?: string) => {
    if (!status || status === 'all') return tasks;
    return tasks.filter((task: any) => task.status === status);
  };

  const todoTasks = filterTasks('todo');
  const inProgressTasks = filterTasks('in_progress');
  const completedTasks = filterTasks('completed');
  const overdueTasks = filterTasks('overdue');

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      
      <main className="flex-1 overflow-y-auto bg-background">
        <div className="p-6">
          <DashboardHeader
            title="Tasks"
            description="Manage your assignments and track progress"
          />
          
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-4">
              <Button variant="outline" className="flex items-center space-x-2">
                <Filter className="w-4 h-4" />
                <span>Filter</span>
              </Button>
            </div>
            
            {(user.role === 'admin' || user.role === 'mentor') && (
              <Button className="flex items-center space-x-2" data-testid="button-create-task">
                <Plus className="w-4 h-4" />
                <span>Create Task</span>
              </Button>
            )}
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="all" data-testid="tab-all-tasks">
                All ({tasks.length})
              </TabsTrigger>
              <TabsTrigger value="todo" data-testid="tab-todo-tasks">
                To Do ({todoTasks.length})
              </TabsTrigger>
              <TabsTrigger value="in_progress" data-testid="tab-in-progress-tasks">
                In Progress ({inProgressTasks.length})
              </TabsTrigger>
              <TabsTrigger value="completed" data-testid="tab-completed-tasks">
                Completed ({completedTasks.length})
              </TabsTrigger>
              <TabsTrigger value="overdue" data-testid="tab-overdue-tasks">
                Overdue ({overdueTasks.length})
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="all" className="mt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <Card key={i} className="animate-pulse">
                      <CardContent className="p-4">
                        <div className="h-4 bg-muted rounded mb-2"></div>
                        <div className="h-3 bg-muted rounded mb-2"></div>
                        <div className="h-3 bg-muted rounded w-1/2"></div>
                      </CardContent>
                    </Card>
                  ))
                ) : tasks.length > 0 ? (
                  tasks.map((taskAssignment: any) => (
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
                      onComplete={taskAssignment.status !== 'completed' ? handleCompleteTask : undefined}
                    />
                  ))
                ) : (
                  <div className="col-span-full text-center py-12">
                    <p className="text-muted-foreground">No tasks found</p>
                  </div>
                )}
              </div>
            </TabsContent>
            
            <TabsContent value="todo" className="mt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {todoTasks.map((taskAssignment: any) => (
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
                ))}
                {todoTasks.length === 0 && (
                  <div className="col-span-full text-center py-12">
                    <p className="text-muted-foreground">No pending tasks</p>
                  </div>
                )}
              </div>
            </TabsContent>
            
            <TabsContent value="in_progress" className="mt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {inProgressTasks.map((taskAssignment: any) => (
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
                ))}
                {inProgressTasks.length === 0 && (
                  <div className="col-span-full text-center py-12">
                    <p className="text-muted-foreground">No tasks in progress</p>
                  </div>
                )}
              </div>
            </TabsContent>
            
            <TabsContent value="completed" className="mt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {completedTasks.map((taskAssignment: any) => (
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
                  />
                ))}
                {completedTasks.length === 0 && (
                  <div className="col-span-full text-center py-12">
                    <p className="text-muted-foreground">No completed tasks</p>
                  </div>
                )}
              </div>
            </TabsContent>
            
            <TabsContent value="overdue" className="mt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {overdueTasks.map((taskAssignment: any) => (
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
                ))}
                {overdueTasks.length === 0 && (
                  <div className="col-span-full text-center py-12">
                    <p className="text-muted-foreground">No overdue tasks</p>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
