import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/contexts/auth-context";
import { useAuth } from "@/hooks/use-auth";
import LandingPage from "@/pages/landing";
import AuthPage from "@/pages/auth";
import DashboardPage from "@/pages/dashboard";
import AdminPage from "@/pages/admin";
import StaffPanelPage from "@/pages/staff-panel";
import OnboardingPage from "@/pages/onboarding";
import NotFound from "@/pages/not-found";
import { Skeleton } from "@/components/ui/skeleton";
import type { StudentProfile } from "@shared/schema";

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="space-y-4 text-center">
        <Skeleton className="mx-auto h-16 w-16 rounded-full" />
        <Skeleton className="mx-auto h-4 w-32" />
      </div>
    </div>
  );
}

function Router() {
  const { user, isLoading } = useAuth();
  
  const { data: profile, isLoading: profileLoading } = useQuery<StudentProfile>({
    queryKey: ["/api/profile"],
    enabled: !!user,
  });

  if (isLoading || (user && profileLoading)) {
    return <LoadingScreen />;
  }

  // If user is logged in but not onboarded, show onboarding
  const needsOnboarding = user && profile && !profile.isOnboarded;

  return (
    <Switch>
      <Route path="/">
        {user ? (needsOnboarding ? <OnboardingPage /> : <DashboardPage />) : <LandingPage />}
      </Route>
      <Route path="/auth">
        {user ? <Redirect to="/" /> : <AuthPage />}
      </Route>
      <Route path="/onboarding">
        {user ? <OnboardingPage /> : <Redirect to="/auth" />}
      </Route>
      <Route path="/dashboard">
        {user ? (needsOnboarding ? <OnboardingPage /> : <DashboardPage />) : <Redirect to="/auth" />}
      </Route>
      <Route path="/admin">
        {user ? <AdminPage /> : <Redirect to="/auth" />}
      </Route>
      <Route path="/staff">
        {user ? <StaffPanelPage /> : <Redirect to="/auth" />}
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ThemeProvider defaultTheme="light" storageKey="gdg-bnu-theme">
          <TooltipProvider>
            <Toaster />
            <Router />
          </TooltipProvider>
        </ThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
