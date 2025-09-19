import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { HeatmapCalendar } from '@/components/ui/heatmap-calendar';
import { TaskCard } from '@/components/ui/task-card';
import { DashboardHeader } from '@/components/layout/dashboard-header';
import { Sidebar } from '@/components/layout/sidebar';
import { useAuth } from '@/hooks/useAuth';
import type { TaskAssignment } from '@shared/schema';

export default function Calendar() {
  const { user, isAuthenticated } = useAuth();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // Fetch tasks
  const { data: tasks = [] } = useQuery<TaskAssignment[]>({
    queryKey: ['/api/tasks'],
    enabled: isAuthenticated,
  });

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

  // Get tasks for selected date
  const selectedDateTasks = selectedDate
    ? tasks.filter((task: any) => {
        if (!task.task?.dueDate) return false;
        const taskDate = new Date(task.task.dueDate).toISOString().split('T')[0];
        return taskDate === selectedDate;
      })
    : [];

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      
      <main className="flex-1 overflow-y-auto bg-background">
        <div className="p-6">
          <DashboardHeader
            title="Calendar"
            description="View your task schedule and activity patterns"
          />
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Calendar */}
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
                  {selectedDate && (
                    <div className="mt-4 p-4 bg-muted/50 rounded-lg">
                      <h3 className="font-medium mb-2">
                        Tasks for {new Date(selectedDate).toLocaleDateString()}
                      </h3>
                      {selectedDateTasks.length > 0 ? (
                        <div className="space-y-2">
                          {selectedDateTasks.map((taskAssignment: any) => (
                            <div key={taskAssignment.id} className="text-sm">
                              <span className="font-medium">{taskAssignment.task.title}</span>
                              <span className={`ml-2 px-2 py-1 rounded text-xs ${
                                taskAssignment.status === 'completed' 
                                  ? 'bg-success/10 text-success'
                                  : 'bg-warning/10 text-warning'
                              }`}>
                                {taskAssignment.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">No tasks for this date</p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
            
            {/* Upcoming Tasks Sidebar */}
            <div>
              <Card>
                <CardHeader>
                  <CardTitle>Upcoming Tasks</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {tasks
                    .filter((task: any) => task.status !== 'completed' && task.task?.dueDate)
                    .sort((a: any, b: any) => new Date(a.task.dueDate).getTime() - new Date(b.task.dueDate).getTime())
                    .slice(0, 5)
                    .map((taskAssignment: any) => (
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
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
