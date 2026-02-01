import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { GDGLogo, GoogleColors } from "@/components/gdg-logo";
import {
  Calendar,
  FileText,
  Trophy,
  Users,
  Handshake,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

const features = [
  {
    icon: Calendar,
    title: "Session Attendance",
    description:
      "Check in to sessions with a simple button click. Earn points for every session you attend.",
    color: "text-[#4285F4]",
    bgColor: "bg-[#4285F4]/10",
  },
  {
    icon: FileText,
    title: "Assignment Submission",
    description:
      "Upload your assignments as PDF, ZIP files, or share GitHub links. Get points when your work is approved.",
    color: "text-[#EA4335]",
    bgColor: "bg-[#EA4335]/10",
  },
  {
    icon: Trophy,
    title: "Points System",
    description:
      "Earn points for attendance and approved assignments. Track your progress and compete with peers.",
    color: "text-[#FBBC05]",
    bgColor: "bg-[#FBBC05]/10",
  },
  {
    icon: Users,
    title: "Community Dashboard",
    description:
      "View your rank, track your achievements, and see how you compare with other students in the community.",
    color: "text-[#34A853]",
    bgColor: "bg-[#34A853]/10",
  },
];

export default function LandingPage() {
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 left-0 right-0 z-50 border-b bg-background/80 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <GDGLogo className="h-9 w-9" />
              <div className="flex flex-col">
                <span className="text-lg font-semibold leading-tight">GDG on Campus</span>
                <span className="text-xs text-muted-foreground leading-tight">BNU</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Button variant="ghost" onClick={() => navigate("/auth")} data-testid="link-signin">
                Sign In
              </Button>
              <Button onClick={() => navigate("/auth")} data-testid="link-get-started">Get Started</Button>
            </div>
          </div>
        </div>
      </nav>

      <main className="pt-16">
        <section className="relative overflow-hidden py-20 sm:py-32">
          <div className="absolute inset-0 -z-10">
            <div className="absolute inset-0 bg-gradient-to-br from-[#4285F4]/5 via-transparent to-[#34A853]/5" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[600px] w-[600px] rounded-full bg-[#FBBC05]/5 blur-3xl" />
          </div>
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mb-6 flex justify-center">
                <GoogleColors />
              </div>
              <h1 className="mb-6 text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
                GDG Student
                <br />
                <span className="bg-gradient-to-r from-[#4285F4] via-[#EA4335] to-[#34A853] bg-clip-text text-transparent">
                  Management System
                </span>
              </h1>
              <p className="mb-10 text-lg text-muted-foreground sm:text-xl">
                Track your attendance, submit assignments, earn points, and stay
                connected with the Google Developer Groups community.
              </p>
              <div className="flex flex-col gap-4 sm:flex-row sm:justify-center">
                <Button size="lg" className="w-full sm:w-auto gap-2" onClick={() => navigate("/auth")} data-testid="button-get-started-hero">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button size="lg" variant="outline" className="w-full sm:w-auto" onClick={() => navigate("/auth")} data-testid="button-signin-hero">
                  Sign In
                </Button>
              </div>
              <div className="mt-8 flex flex-wrap justify-center gap-6 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#34A853]" />
                  <span>Free for all students</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#34A853]" />
                  <span>Track your progress</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#34A853]" />
                  <span>Join the community</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 sm:py-32 bg-muted/30">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center mb-16">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Everything you need to succeed
              </h2>
              <p className="mt-4 text-lg text-muted-foreground">
                Our comprehensive system helps students track their progress and
                stay engaged with the GDG community.
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((feature) => (
                <Card
                  key={feature.title}
                  className="group relative overflow-visible border-0 bg-card shadow-sm hover-elevate"
                >
                  <CardContent className="p-6">
                    <div
                      className={`mb-4 inline-flex rounded-lg p-3 ${feature.bgColor}`}
                    >
                      <feature.icon className={`h-6 w-6 ${feature.color}`} />
                    </div>
                    <h3 className="mb-2 text-lg font-semibold">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 sm:py-32">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Card className="overflow-hidden border-0 bg-gradient-to-br from-[#4285F4] to-[#1a73e8]">
              <CardContent className="p-8 sm:p-12">
                <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
                  <div className="flex items-center gap-4">
                    <div className="rounded-full bg-white/10 p-4">
                      <Handshake className="h-8 w-8 text-white" />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-white sm:text-2xl">
                        Partnership Opportunity
                      </h3>
                      <p className="mt-1 text-white/80">
                        Join our growing community of sponsors and partners
                      </p>
                    </div>
                  </div>
                  <a 
                    href="https://wa.me/201005005414" 
                    target="_blank" 
                    rel="noopener noreferrer"
                  >
                    <Button
                      size="lg"
                      variant="secondary"
                      className="bg-white text-[#4285F4]"
                      data-testid="button-become-partner"
                    >
                      Become a Partner
                    </Button>
                  </a>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        <section className="py-20 sm:py-32 bg-muted/30">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Ready to get started?
              </h2>
              <p className="mt-4 text-lg text-muted-foreground">
                Join the GDG community today and start tracking your progress.
              </p>
              <div className="mt-8">
                <Button size="lg" className="gap-2" onClick={() => navigate("/auth")} data-testid="button-create-account">
                  Create Your Account
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-2">
              <GDGLogo className="h-6 w-6" />
              <span className="text-sm text-muted-foreground">
                GDG on Campus BNU
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              &copy; {new Date().getFullYear()} Google Developer Groups. All rights
              reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
