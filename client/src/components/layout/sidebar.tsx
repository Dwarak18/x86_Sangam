import { Link, useLocation } from 'wouter';
import { 
  LayoutDashboard, 
  Calendar, 
  CheckSquare, 
  Target, 
  Trophy, 
  Gift, 
  Users, 
  BarChart3,
  GraduationCap,
  Settings,
  LogOut
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';

interface SidebarProps {
  className?: string;
}

export function Sidebar({ className }: SidebarProps) {
  const [location] = useLocation();
  const { user } = useAuth();

  const getInitials = (firstName?: string, lastName?: string) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase() || 'U';
  };

  const navigation = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'Calendar', href: '/calendar', icon: Calendar, badge: '3' },
    { name: 'Tasks', href: '/tasks', icon: CheckSquare },
    { name: 'Targets', href: '/targets', icon: Target },
    { name: 'Achievements', href: '/achievements', icon: Trophy },
    { name: 'Perks', href: '/perks', icon: Gift },
  ];

  const mentorNavigation = [
    { name: 'My Mentees', href: '/mentees', icon: Users },
    { name: 'Analytics', href: '/analytics', icon: BarChart3 },
  ];

  const adminNavigation = [
    { name: 'Admin Dashboard', href: '/admin', icon: Settings },
    { name: 'User Management', href: '/admin/users', icon: Users },
  ];

  const isActive = (href: string) => {
    if (href === '/') return location === '/';
    return location.startsWith(href);
  };

  return (
    <aside className={cn("w-64 bg-card border-r border-border flex-shrink-0", className)}>
      <div className="p-4 border-b border-border">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
            <GraduationCap className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-bold text-lg" data-testid="app-title">EduTracker</h1>
            <p className="text-sm text-muted-foreground capitalize" data-testid="user-role">
              {user?.role || 'Student'}
            </p>
          </div>
        </div>
      </div>
      
      <nav className="p-4 space-y-2">
        {navigation.map((item) => (
          <Link key={item.name} href={item.href}>
            <a
              className={cn(
                'sidebar-item flex items-center space-x-3 px-3 py-2 rounded-md text-sm font-medium transition-all',
                isActive(item.href)
                  ? 'active bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-accent'
              )}
              data-testid={`nav-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
            >
              <item.icon className="w-5 h-5" />
              <span>{item.name}</span>
              {item.badge && (
                <Badge variant="outline" className="ml-auto bg-primary text-primary-foreground">
                  {item.badge}
                </Badge>
              )}
            </a>
          </Link>
        ))}
        
        {(user?.role === 'mentor' || user?.role === 'admin') && (
          <div className="border-t border-border pt-4 mt-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Mentor Area
            </p>
            {mentorNavigation.map((item) => (
              <Link key={item.name} href={item.href}>
                <a
                  className={cn(
                    'sidebar-item flex items-center space-x-3 px-3 py-2 rounded-md text-sm font-medium transition-all',
                    isActive(item.href)
                      ? 'active bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                  )}
                  data-testid={`nav-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <item.icon className="w-5 h-5" />
                  <span>{item.name}</span>
                </a>
              </Link>
            ))}
          </div>
        )}
        
        {user?.role === 'admin' && (
          <div className="border-t border-border pt-4 mt-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Admin Area
            </p>
            {adminNavigation.map((item) => (
              <Link key={item.name} href={item.href}>
                <a
                  className={cn(
                    'sidebar-item flex items-center space-x-3 px-3 py-2 rounded-md text-sm font-medium transition-all',
                    isActive(item.href)
                      ? 'active bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                  )}
                  data-testid={`nav-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <item.icon className="w-5 h-5" />
                  <span>{item.name}</span>
                </a>
              </Link>
            ))}
          </div>
        )}
      </nav>
      
      <div className="absolute bottom-4 left-4 right-4">
        <div className="flex items-center space-x-3 p-3 bg-muted rounded-lg">
          <Avatar className="w-8 h-8">
            <AvatarImage src={user?.profileImageUrl || undefined} />
            <AvatarFallback className="bg-primary text-primary-foreground text-sm">
              {getInitials(user?.firstName || undefined, user?.lastName || undefined)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate" data-testid="user-name">
              {user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'User'}
            </p>
            <p className="text-xs text-muted-foreground truncate" data-testid="user-email">
              {user?.email || 'user@example.com'}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="p-1"
            onClick={() => window.location.href = '/api/logout'}
            data-testid="button-logout"
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </aside>
  );
}
