import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { GraduationCap, Target, Trophy, Users } from 'lucide-react';

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <div className="flex items-center justify-center mb-6">
            <div className="w-16 h-16 bg-primary rounded-lg flex items-center justify-center">
              <GraduationCap className="w-10 h-10 text-primary-foreground" />
            </div>
          </div>
          <h1 className="text-4xl font-bold mb-4" data-testid="hero-title">
            Welcome to EduTracker
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto" data-testid="hero-description">
            Track your learning progress, achieve your goals, and unlock your potential with our comprehensive student progress monitoring platform.
          </p>
          <Button 
            size="lg" 
            className="px-8 py-3 text-lg"
            onClick={() => window.location.href = '/api/login'}
            data-testid="button-login"
          >
            Get Started
          </Button>
        </div>

        {/* Features Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          <Card className="text-center">
            <CardHeader>
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Target className="w-6 h-6 text-primary" />
              </div>
              <CardTitle>Goal Tracking</CardTitle>
              <CardDescription>
                Set and track your learning targets with visual progress indicators
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="w-12 h-12 bg-success/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Trophy className="w-6 h-6 text-success" />
              </div>
              <CardTitle>Achievements</CardTitle>
              <CardDescription>
                Earn badges and rewards as you complete tasks and reach milestones
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="w-12 h-12 bg-warning/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Users className="w-6 h-6 text-warning" />
              </div>
              <CardTitle>Mentorship</CardTitle>
              <CardDescription>
                Connect with mentors and receive personalized feedback on your progress
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* Benefits Section */}
        <div className="bg-muted/50 rounded-lg p-8 text-center">
          <h2 className="text-2xl font-bold mb-4">Why Choose EduTracker?</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
            <div>
              <h3 className="font-semibold mb-2">Real-time Progress Tracking</h3>
              <p className="text-muted-foreground">
                Monitor your daily activities with GitHub-style contribution graphs and detailed analytics.
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-2">Gamified Learning</h3>
              <p className="text-muted-foreground">
                Stay motivated with points, badges, and rewards for completing tasks and achieving goals.
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-2">Mentor Collaboration</h3>
              <p className="text-muted-foreground">
                Work closely with mentors who can assign tasks, provide feedback, and track your progress.
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-2">Comprehensive Analytics</h3>
              <p className="text-muted-foreground">
                Get insights into your learning patterns with detailed reports and visualizations.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
