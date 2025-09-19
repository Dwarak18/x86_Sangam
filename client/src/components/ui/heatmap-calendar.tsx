import { format, eachDayOfInterval, startOfYear, endOfYear, startOfWeek, endOfWeek } from 'date-fns';
import { cn } from '@/lib/utils';

interface ActivityData {
  date: string;
  count: number;
}

interface HeatmapCalendarProps {
  data: ActivityData[];
  onDateClick?: (date: string) => void;
  className?: string;
}

export function HeatmapCalendar({ data, onDateClick, className }: HeatmapCalendarProps) {
  const currentYear = new Date().getFullYear();
  const yearStart = startOfYear(new Date(currentYear, 0, 1));
  const yearEnd = endOfYear(new Date(currentYear, 11, 31));
  
  const allDays = eachDayOfInterval({
    start: startOfWeek(yearStart),
    end: endOfWeek(yearEnd),
  });

  const dataMap = new Map(data.map(d => [d.date, d.count]));

  const getIntensity = (count: number): string => {
    if (count === 0) return 'bg-muted';
    if (count <= 1) return 'bg-success/20';
    if (count <= 2) return 'bg-success/50';
    if (count <= 3) return 'bg-success/80';
    return 'bg-success';
  };

  const weeks: Date[][] = [];
  for (let i = 0; i < allDays.length; i += 7) {
    weeks.push(allDays.slice(i, i + 7));
  }

  return (
    <div className={cn('space-y-1', className)}>
      <div className="flex space-x-1 text-xs text-muted-foreground mb-2">
        <div className="w-12"></div>
        <div className="w-12 text-center">Mon</div>
        <div className="w-12 text-center">Wed</div>
        <div className="w-12 text-center">Fri</div>
      </div>
      
      {weeks.map((week, weekIndex) => (
        <div key={weekIndex} className="flex items-center space-x-1">
          <div className="w-12 text-xs text-muted-foreground">
            {weekIndex % 4 === 0 ? format(week[0], 'MMM') : ''}
          </div>
          {week.map((day, dayIndex) => {
            const dateStr = format(day, 'yyyy-MM-dd');
            const count = dataMap.get(dateStr) || 0;
            
            return (
              <div
                key={dayIndex}
                className={cn(
                  'heatmap-day cursor-pointer',
                  getIntensity(count)
                )}
                data-testid={`heatmap-day-${dateStr}`}
                onClick={() => onDateClick?.(dateStr)}
                title={`${format(day, 'MMM d, yyyy')}: ${count} tasks`}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
