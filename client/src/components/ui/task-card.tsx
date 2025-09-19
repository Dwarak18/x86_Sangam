import { format } from 'date-fns';
import { Clock, Coins } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface TaskCardProps {
  task: {
    id: string;
    title: string;
    description?: string;
    priority: 'low' | 'medium' | 'high';
    points: number;
    dueDate?: Date;
    status: 'todo' | 'in_progress' | 'completed' | 'overdue';
  };
  onComplete?: (taskId: string) => void;
  onClick?: (taskId: string) => void;
  className?: string;
}

export function TaskCard({ task, onComplete, onClick, className }: TaskCardProps) {
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-destructive/10 text-destructive';
      case 'medium': return 'bg-warning/10 text-warning';
      case 'low': return 'bg-success/10 text-success';
      default: return 'bg-muted/10 text-muted-foreground';
    }
  };

  const getDueDateColor = (dueDate?: Date) => {
    if (!dueDate) return 'text-muted-foreground';
    const now = new Date();
    const diff = dueDate.getTime() - now.getTime();
    const daysUntilDue = Math.ceil(diff / (1000 * 60 * 60 * 24));
    
    if (daysUntilDue < 0) return 'text-destructive';
    if (daysUntilDue <= 1) return 'text-warning';
    return 'text-muted-foreground';
  };

  return (
    <Card 
      className={cn('task-card cursor-pointer', className)}
      onClick={() => onClick?.(task.id)}
      data-testid={`task-card-${task.id}`}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center space-x-2 mb-1">
              <h4 className="font-medium text-sm" data-testid="task-title">
                {task.title}
              </h4>
              <Badge variant="outline" className={getPriorityColor(task.priority)}>
                {task.priority}
              </Badge>
            </div>
            
            {task.description && (
              <p className="text-xs text-muted-foreground mb-2" data-testid="task-description">
                {task.description}
              </p>
            )}
            
            <div className="flex items-center space-x-4 text-xs text-muted-foreground">
              {task.dueDate && (
                <span className={cn("flex items-center space-x-1", getDueDateColor(task.dueDate))}>
                  <Clock className="w-3 h-3" />
                  <span data-testid="task-due-date">
                    Due {format(task.dueDate, 'MMM d')}
                  </span>
                </span>
              )}
              
              <span className="flex items-center space-x-1">
                <Coins className="w-3 h-3 text-warning" />
                <span data-testid="task-points">{task.points} pts</span>
              </span>
            </div>
          </div>
          
          {task.status !== 'completed' && onComplete && (
            <Button
              size="sm"
              className="ml-2 px-3 py-1 text-xs"
              onClick={(e) => {
                e.stopPropagation();
                onComplete(task.id);
              }}
              data-testid="button-complete-task"
            >
              Complete
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
