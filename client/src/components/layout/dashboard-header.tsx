import { Download, Moon, Sun, Coins } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

interface DashboardHeaderProps {
  title: string;
  description?: string;
  showExport?: boolean;
  onExport?: () => void;
}

export function DashboardHeader({ 
  title, 
  description, 
  showExport = false,
  onExport 
}: DashboardHeaderProps) {
  const { user } = useAuth();

  const toggleDarkMode = () => {
    document.documentElement.classList.toggle('dark');
  };

  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        <h2 className="text-2xl font-bold" data-testid="page-title">{title}</h2>
        {description && (
          <p className="text-muted-foreground" data-testid="page-description">
            {description}
          </p>
        )}
      </div>
      <div className="flex items-center space-x-4">
        {showExport && onExport && (
          <Button
            variant="secondary"
            className="flex items-center space-x-2"
            onClick={onExport}
            data-testid="button-export"
          >
            <Download className="w-4 h-4" />
            <span>Export</span>
          </Button>
        )}
        
        <div className="flex items-center space-x-2 text-sm">
          <Coins className="w-4 h-4 text-warning" />
          <span data-testid="user-points">{user?.points || 0}</span>
          <span className="text-muted-foreground">points</span>
        </div>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleDarkMode}
          data-testid="button-toggle-theme"
        >
          <Moon className="w-4 h-4 dark:hidden" />
          <Sun className="w-4 h-4 hidden dark:block" />
        </Button>
      </div>
    </div>
  );
}
