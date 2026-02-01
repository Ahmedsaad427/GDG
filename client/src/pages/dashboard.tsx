import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ThemeToggle } from "@/components/theme-toggle";
import { GDGLogo, GoogleColors } from "@/components/gdg-logo";
import { QRCodeDisplay } from "@/components/qr-code";
import {
  Calendar,
  FileText,
  Trophy,
  TrendingUp,
  CheckCircle,
  Clock,
  LogOut,
  Settings,
  Upload,
  QrCode,
  Wifi,
  XCircle,
  Award,
} from "lucide-react";
import { PartnerAdsSlider } from "@/components/partner-ads-slider";
import { SiFacebook, SiLinkedin, SiInstagram, SiTiktok } from "react-icons/si";
import { Link } from "wouter";
import type { Session, Assignment, UserPoints, StudentProfile, Highlight, Announcement } from "@shared/schema";
import { TRACK_LABELS } from "@shared/schema";
import { Bell, Star } from "lucide-react";

const HIGHLIGHT_TYPE_LABELS: Record<string, string> = {
  track_of_month: "Best Track of the Month",
  best_technical: "Best in Team (Technical)",
  best_non_technical: "Best in Team (Non-Technical)",
};

function AnnouncementsSection() {
  const { data: announcements, isLoading } = useQuery<Announcement[]>({
    queryKey: ["/api/announcements"],
  });

  if (isLoading) {
    return <Skeleton className="h-24" />;
  }

  if (!announcements?.length) {
    return null;
  }

  const priorityColors: Record<string, string> = {
    normal: "border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-900/20",
    important: "border-yellow-200 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-900/20",
    urgent: "border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20",
  };

  const priorityIconColors: Record<string, string> = {
    normal: "text-blue-600",
    important: "text-yellow-600",
    urgent: "text-red-600",
  };

  return (
    <section>
      <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
        <Bell className="h-5 w-5" />
        Announcements
      </h2>
      <div className="space-y-3">
        {announcements.map((announcement) => (
          <div
            key={announcement.id}
            className={`p-4 rounded-lg border ${priorityColors[announcement.priority || "normal"]}`}
            data-testid={`announcement-${announcement.id}`}
          >
            <div className="flex items-start gap-3">
              <Bell className={`h-5 w-5 mt-0.5 ${priorityIconColors[announcement.priority || "normal"]}`} />
              <div className="flex-1">
                <h3 className="font-semibold">{announcement.title}</h3>
                <p className="text-sm text-muted-foreground mt-1">{announcement.content}</p>
                <p className="text-xs text-muted-foreground mt-2">
                  {new Date(announcement.createdAt!).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function HighlightsSection() {
  const { data: highlights, isLoading } = useQuery<Highlight[]>({
    queryKey: ["/api/highlights"],
  });

  if (isLoading) {
    return (
      <section className="mb-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 rounded-xl bg-gradient-to-br from-[#FBBC05] to-[#EA4335]">
            <Trophy className="h-6 w-6 text-white" />
          </div>
          <h2 className="text-2xl font-bold">Hall of Fame</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-56 rounded-xl" />
          <Skeleton className="h-56 rounded-xl" />
          <Skeleton className="h-56 rounded-xl" />
        </div>
      </section>
    );
  }

  if (!highlights?.length) {
    return null;
  }

  const typeConfig: Record<string, { gradient: string; icon: typeof Trophy; color: string }> = {
    track_of_month: {
      gradient: "from-[#4285F4] via-[#1a73e8] to-[#0d47a1]",
      icon: Trophy,
      color: "#4285F4",
    },
    best_technical: {
      gradient: "from-[#34A853] via-[#1e8e3e] to-[#0d652d]",
      icon: Award,
      color: "#34A853",
    },
    best_non_technical: {
      gradient: "from-[#FBBC05] via-[#f9a825] to-[#e65100]",
      icon: Star,
      color: "#FBBC05",
    },
  };

  return (
    <section className="mb-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2.5 rounded-xl bg-gradient-to-br from-[#FBBC05] to-[#EA4335] shadow-lg">
          <Trophy className="h-6 w-6 text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-bold">Hall of Fame</h2>
          <p className="text-sm text-muted-foreground">Celebrating our outstanding achievers</p>
        </div>
      </div>
      
      <div className="flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent">
        {highlights.map((highlight) => {
          const config = typeConfig[highlight.type] || typeConfig.track_of_month;
          const IconComponent = config.icon;
          const trackLabel = highlight.trackName ? (TRACK_LABELS as Record<string, string>)[highlight.trackName] || highlight.trackName : null;
          
          return (
            <Card 
              key={highlight.id} 
              className="flex-shrink-0 w-[320px] sm:w-[360px] border shadow-sm hover-elevate overflow-hidden transition-all duration-300 snap-start" 
              data-testid={`highlight-${highlight.id}`}
            >
              <div className={`relative p-6 bg-gradient-to-br ${config.gradient}`}>
                <div className="absolute top-0 right-0 w-40 h-40 opacity-10">
                  <IconComponent className="w-full h-full text-white" />
                </div>
                
                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2.5 rounded-xl bg-white/20 backdrop-blur-sm">
                      <IconComponent className="h-6 w-6 text-white" />
                    </div>
                    <Badge className="bg-white/20 text-white border-0 text-sm px-3 py-1">
                      {HIGHLIGHT_TYPE_LABELS[highlight.type] || highlight.type}
                    </Badge>
                  </div>
                  
                  {trackLabel && (
                    <h3 className="text-2xl font-bold text-white mb-2">
                      {trackLabel}
                    </h3>
                  )}
                  
                  <p className="text-white/90 text-base font-medium">
                    {highlight.title}
                  </p>
                </div>
              </div>
              
              <CardContent className="p-5">
                {highlight.description ? (
                  <p className="text-sm text-muted-foreground line-clamp-3 mb-4">
                    {highlight.description}
                  </p>
                ) : (
                  <div className="mb-4" />
                )}
                
                <div className="flex items-center justify-between pt-3 border-t">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>{highlight.month || "This Month"}</span>
                  </div>
                  <div className="flex">
                    {[...Array(3)].map((_, i) => (
                      <Star 
                        key={i} 
                        className="h-5 w-5 -ml-1 first:ml-0" 
                        style={{ color: config.color, fill: config.color, opacity: 1 - (i * 0.25) }}
                      />
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

function StatsCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
}: {
  title: string;
  value: string | number;
  subtitle: string;
  icon: any;
  color: string;
}) {
  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="mt-1 text-3xl font-bold">{value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
          </div>
          <div className={`rounded-lg p-3 ${color}`}>
            <Icon className="h-5 w-5 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SessionCard({
  session,
  attended,
}: {
  session: Session;
  attended: boolean;
}) {
  const date = new Date(session.date);
  const isPast = date < new Date();

  return (
    <Card className="border-0 shadow-sm hover-elevate overflow-visible">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-medium truncate">{session.title}</h3>
              {attended && (
                <Badge variant="secondary" className="bg-[#34A853]/10 text-[#34A853]">
                  <CheckCircle className="mr-1 h-3 w-3" />
                  Attended
                </Badge>
              )}
              {!attended && session.isActive && !isPast && (
                <Badge variant="outline" className="text-[#FBBC05] border-[#FBBC05]">
                  <Clock className="mr-1 h-3 w-3" />
                  Show QR to check in
                </Badge>
              )}
            </div>
            <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
              {session.description}
            </p>
            <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {date.toLocaleDateString()}
              </span>
              {session.location && <span>{session.location}</span>}
              {session.speaker && <span>by {session.speaker}</span>}
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge variant={isPast ? "secondary" : "default"}>
              {session.pointsValue} pts
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function AssignmentCard({
  assignment,
  submitted,
  status,
  feedback,
  onSubmit,
}: {
  assignment: Assignment;
  submitted: boolean;
  status?: string;
  feedback?: string;
  onSubmit: () => void;
}) {
  const dueDate = assignment.dueDate ? new Date(assignment.dueDate) : null;
  const isOverdue = dueDate && dueDate < new Date();
  const canResubmit = status === "rejected" && assignment.isActive;

  return (
    <Card className="border-0 shadow-sm hover-elevate overflow-visible">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-medium truncate">{assignment.title}</h3>
              {submitted && (
                <Badge
                  variant="secondary"
                  className={
                    status === "approved"
                      ? "bg-[#34A853]/10 text-[#34A853]"
                      : status === "rejected"
                      ? "bg-[#EA4335]/10 text-[#EA4335]"
                      : "bg-[#FBBC05]/10 text-[#FBBC05]"
                  }
                >
                  {status === "approved" ? (
                    <>
                      <CheckCircle className="mr-1 h-3 w-3" />
                      Approved
                    </>
                  ) : status === "rejected" ? (
                    <>
                      <XCircle className="mr-1 h-3 w-3" />
                      Rejected
                    </>
                  ) : (
                    <>
                      <Clock className="mr-1 h-3 w-3" />
                      Pending
                    </>
                  )}
                </Badge>
              )}
            </div>
            <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
              {assignment.description}
            </p>
            {status === "rejected" && feedback && (
              <div className="mt-2 p-2 bg-destructive/10 border border-destructive/20 rounded-md">
                <p className="text-xs font-medium text-destructive">Rejection Reason:</p>
                <p className="text-xs text-muted-foreground mt-1">{feedback}</p>
              </div>
            )}
            {dueDate && (
              <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                Due: {dueDate.toLocaleDateString()}
                {isOverdue && !submitted && (
                  <Badge variant="destructive" className="ml-2 text-xs">
                    Overdue
                  </Badge>
                )}
              </div>
            )}
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge variant="outline">{assignment.pointsValue} pts</Badge>
            {(!submitted || canResubmit) && assignment.isActive && (
              <Button
                size="sm"
                variant={canResubmit ? "default" : "outline"}
                onClick={onSubmit}
                data-testid={`button-submit-${assignment.id}`}
              >
                <Upload className="mr-1 h-3 w-3" />
                {canResubmit ? "Resubmit" : "Submit"}
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function LeaderboardRow({
  rank,
  name,
  points,
  imageUrl,
  isCurrentUser,
}: {
  rank: number;
  name: string;
  points: number;
  imageUrl?: string;
  isCurrentUser?: boolean;
}) {
  const medals = ["", "bg-[#FBBC05]", "bg-gray-400", "bg-amber-700"];

  return (
    <div
      className={`flex items-center gap-3 rounded-lg p-3 ${
        isCurrentUser ? "bg-primary/5 ring-1 ring-primary/20" : "hover-elevate"
      }`}
    >
      <div
        className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
          rank <= 3 ? `${medals[rank]} text-white` : "bg-muted text-muted-foreground"
        }`}
      >
        {rank}
      </div>
      <Avatar className="h-8 w-8">
        <AvatarImage src={imageUrl} />
        <AvatarFallback>{name.charAt(0)}</AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <p className="font-medium truncate">{name}</p>
      </div>
      <div className="text-right">
        <p className="font-bold">{points}</p>
        <p className="text-xs text-muted-foreground">points</p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const [submitDialogOpen, setSubmitDialogOpen] = useState(false);
  const [qrDialogOpen, setQrDialogOpen] = useState(false);
  const [onlineCheckinOpen, setOnlineCheckinOpen] = useState(false);
  const [onlineCode, setOnlineCode] = useState("");
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [submissionUrl, setSubmissionUrl] = useState("");
  const [submissionType, setSubmissionType] = useState("github");

  const { data: roleData } = useQuery<{ role: any }>({
    queryKey: ["/api/auth/role"],
    enabled: !!user,
  });

  const isLeader = roleData?.role?.role === "leader";
  const isStaff = !!roleData?.role;

  const onlineCheckinMutation = useMutation({
    mutationFn: async (code: string) => {
      const res = await apiRequest("POST", "/api/attendance/online-checkin", { code });
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/attendance"] });
      setOnlineCheckinOpen(false);
      setOnlineCode("");
      toast({ 
        title: "Successfully checked in!", 
        description: `You earned ${data.points} points for ${data.session}` 
      });
    },
    onError: (error: any) => {
      const errorMsg = error.message || "Invalid or expired code";
      // Parse error message if it contains JSON
      let displayMsg = errorMsg;
      if (errorMsg.includes("already checked in")) {
        displayMsg = "You have already checked in to this session";
      } else if (errorMsg.includes("expired")) {
        displayMsg = "This attendance code has expired";
      } else if (errorMsg.includes("Invalid")) {
        displayMsg = "Invalid attendance code";
      } else if (errorMsg.includes("track")) {
        displayMsg = errorMsg.split(": ").pop() || errorMsg;
      }
      toast({ 
        title: "Check-in Failed", 
        description: displayMsg,
        variant: "destructive" 
      });
    },
  });

  const { data: profile, isLoading: profileLoading } = useQuery<StudentProfile>({
    queryKey: ["/api/profile"],
  });

  const { data: stats, isLoading: statsLoading } = useQuery<{
    points: UserPoints | null;
    rank: number;
    totalStudents: number;
  }>({
    queryKey: ["/api/stats"],
  });

  const { data: sessions, isLoading: sessionsLoading } = useQuery<{
    sessions: Session[];
    attended: string[];
  }>({
    queryKey: ["/api/sessions"],
  });

  const { data: assignments, isLoading: assignmentsLoading } = useQuery<{
    assignments: Assignment[];
    submissions: Record<string, string>;
    submissionFeedback: Record<string, string>;
  }>({
    queryKey: ["/api/assignments"],
  });

  const { data: leaderboard, isLoading: leaderboardLoading } = useQuery<
    Array<{
      userId: string;
      name: string;
      points: number;
      imageUrl?: string;
    }>
  >({
    queryKey: ["/api/leaderboard"],
  });

  const submitMutation = useMutation({
    mutationFn: (data: { assignmentId: string; submissionUrl: string; submissionType: string }) =>
      apiRequest("POST", `/api/assignments/${data.assignmentId}/submit`, {
        submissionUrl: data.submissionUrl,
        submissionType: data.submissionType,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/assignments"] });
      setSubmitDialogOpen(false);
      setSubmissionUrl("");
      setSelectedAssignment(null);
      toast({ title: "Assignment submitted!", description: "Waiting for review." });
    },
    onError: () => {
      toast({ title: "Failed to submit", variant: "destructive" });
    },
  });

  const handleSubmitAssignment = () => {
    if (!selectedAssignment || !submissionUrl) return;
    submitMutation.mutate({
      assignmentId: selectedAssignment.id,
      submissionUrl,
      submissionType,
    });
  };

  const userName = user?.firstName
    ? `${user.firstName}${user.lastName ? ` ${user.lastName}` : ""}`
    : user?.email || "Student";

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <GDGLogo className="h-9 w-9" />
              <div className="flex flex-col">
                <span className="text-lg font-semibold leading-tight">GDG on Campus</span>
                <span className="text-xs text-muted-foreground leading-tight">BNU</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              {isStaff && !isLeader && (
                <Link href="/staff">
                  <Button variant="ghost" size="icon" data-testid="link-staff-panel">
                    <Settings className="h-5 w-5" />
                  </Button>
                </Link>
              )}
              {isLeader && (
                <Link href="/admin">
                  <Button variant="ghost" size="icon" data-testid="link-admin">
                    <Settings className="h-5 w-5" />
                  </Button>
                </Link>
              )}
              <div className="flex items-center gap-2">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user?.profileImageUrl || undefined} />
                  <AvatarFallback>{userName.charAt(0)}</AvatarFallback>
                </Avatar>
                <span className="hidden sm:inline text-sm font-medium">{userName}</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => logout()}
                data-testid="button-logout"
              >
                <LogOut className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold sm:text-3xl">
            Welcome back, {user?.firstName || "Student"}!
          </h1>
          <p className="mt-1 text-muted-foreground">
            Track your progress and stay engaged with the GDG community.
          </p>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 flex flex-col items-center">
              <Button
                variant="outline"
                className="w-full flex flex-col items-center justify-center gap-2"
                onClick={() => setQrDialogOpen(true)}
                data-testid="button-show-qr"
              >
                <QrCode className="h-5 w-5 text-[#4285F4]" />
                <span className="text-xs">My QR Code</span>
              </Button>
              {profile?.track && (
                <Badge 
                  variant="secondary" 
                  className="mt-2 w-full justify-center py-1 text-xs bg-[#4285F4]/10 text-[#4285F4]"
                  data-testid="text-track"
                >
                  {TRACK_LABELS[profile.track as keyof typeof TRACK_LABELS]}
                </Badge>
              )}
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 flex flex-col items-center">
              <Button
                variant="outline"
                className="w-full flex flex-col items-center justify-center gap-2 border-[#0F9D58] text-[#0F9D58]"
                onClick={() => setOnlineCheckinOpen(true)}
                data-testid="button-online-checkin-open"
              >
                <Wifi className="h-5 w-5" />
                <span className="text-xs">Online Check-in</span>
              </Button>
              <p className="mt-2 text-xs text-muted-foreground text-center">
                For online sessions
              </p>
            </CardContent>
          </Card>
          {statsLoading ? (
            <>
              <Skeleton className="h-32" />
              <Skeleton className="h-32" />
              <Skeleton className="h-32" />
              <Skeleton className="h-32" />
            </>
          ) : (
            <>
              <StatsCard
                title="Total Points"
                value={stats?.points?.points || 0}
                subtitle="Keep earning!"
                icon={Trophy}
                color="bg-[#FBBC05]"
              />
              <StatsCard
                title="Your Rank"
                value={stats?.rank || "-"}
                subtitle={`of ${stats?.totalStudents || 0} students`}
                icon={TrendingUp}
                color="bg-[#4285F4]"
              />
              <StatsCard
                title="Sessions Attended"
                value={stats?.points?.attendanceCount || 0}
                subtitle="sessions"
                icon={Calendar}
                color="bg-[#34A853]"
              />
              <StatsCard
                title="Submissions Approved"
                value={stats?.points?.submissionsApproved || 0}
                subtitle="assignments"
                icon={FileText}
                color="bg-[#EA4335]"
              />
            </>
          )}
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-8">
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-[#4285F4]" />
                  Upcoming Sessions
                </h2>
              </div>
              <div className="space-y-3">
                {sessionsLoading ? (
                  <>
                    <Skeleton className="h-24" />
                    <Skeleton className="h-24" />
                  </>
                ) : sessions?.sessions && sessions.sessions.length > 0 ? (
                  sessions.sessions.slice(0, 3).map((session) => (
                    <SessionCard
                      key={session.id}
                      session={session}
                      attended={sessions.attended.includes(session.id)}
                    />
                  ))
                ) : (
                  <Card className="border-0 shadow-sm">
                    <CardContent className="py-12 text-center">
                      <Calendar className="mx-auto h-12 w-12 text-muted-foreground/50" />
                      <p className="mt-4 text-muted-foreground">No upcoming sessions</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </section>

            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                  <FileText className="h-5 w-5 text-[#EA4335]" />
                  Active Assignments
                </h2>
              </div>
              <div className="space-y-3">
                {assignmentsLoading ? (
                  <>
                    <Skeleton className="h-24" />
                    <Skeleton className="h-24" />
                  </>
                ) : assignments?.assignments && assignments.assignments.length > 0 ? (
                  assignments.assignments.slice(0, 3).map((assignment) => (
                    <AssignmentCard
                      key={assignment.id}
                      assignment={assignment}
                      submitted={!!assignments.submissions[assignment.id]}
                      status={assignments.submissions[assignment.id]}
                      feedback={assignments.submissionFeedback?.[assignment.id]}
                      onSubmit={() => {
                        setSelectedAssignment(assignment);
                        setSubmitDialogOpen(true);
                      }}
                    />
                  ))
                ) : (
                  <Card className="border-0 shadow-sm">
                    <CardContent className="py-12 text-center">
                      <FileText className="mx-auto h-12 w-12 text-muted-foreground/50" />
                      <p className="mt-4 text-muted-foreground">No active assignments</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </section>
          </div>

          <div className="space-y-8">
            <AnnouncementsSection />
            <HighlightsSection />
            <section>
              <PartnerAdsSlider />
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-4">Follow GDG on Campus BNU</h2>
              <Card className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex justify-center gap-4">
                    <a
                      href="https://www.facebook.com/gdgbnu/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full bg-[#1877F2]/10 p-3 transition-colors hover-elevate"
                      data-testid="link-facebook"
                    >
                      <SiFacebook className="h-6 w-6 text-[#1877F2]" />
                    </a>
                    <a
                      href="https://www.linkedin.com/company/gdg-on-campus-bnu/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full bg-[#0A66C2]/10 p-3 transition-colors hover-elevate"
                      data-testid="link-linkedin"
                    >
                      <SiLinkedin className="h-6 w-6 text-[#0A66C2]" />
                    </a>
                    <a
                      href="https://www.instagram.com/gdg_on_campus_bnu"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full bg-[#E4405F]/10 p-3 transition-colors hover-elevate"
                      data-testid="link-instagram"
                    >
                      <SiInstagram className="h-6 w-6 text-[#E4405F]" />
                    </a>
                    <a
                      href="https://www.tiktok.com/@gdgoncampusbnu"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full bg-foreground/10 p-3 transition-colors hover-elevate"
                      data-testid="link-tiktok"
                    >
                      <SiTiktok className="h-6 w-6" />
                    </a>
                  </div>
                </CardContent>
              </Card>
            </section>
            
            <section>
              <h2 className="text-xl font-semibold flex items-center gap-2 mb-4">
                <Trophy className="h-5 w-5 text-[#FBBC05]" />
                Leaderboard
              </h2>
              <Card className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="space-y-2">
                    {leaderboardLoading ? (
                      <>
                        <Skeleton className="h-14" />
                        <Skeleton className="h-14" />
                        <Skeleton className="h-14" />
                        <Skeleton className="h-14" />
                        <Skeleton className="h-14" />
                      </>
                    ) : leaderboard && leaderboard.length > 0 ? (
                      leaderboard.slice(0, 10).map((entry, index) => (
                        <LeaderboardRow
                          key={entry.userId}
                          rank={index + 1}
                          name={entry.name}
                          points={entry.points}
                          imageUrl={entry.imageUrl}
                          isCurrentUser={entry.userId === user?.id}
                        />
                      ))
                    ) : (
                      <div className="py-8 text-center">
                        <Trophy className="mx-auto h-12 w-12 text-muted-foreground/50" />
                        <p className="mt-4 text-muted-foreground">No rankings yet</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </section>
          </div>
        </div>
      </main>

      <Dialog open={submitDialogOpen} onOpenChange={setSubmitDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Assignment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {selectedAssignment?.title}
            </p>
            <div className="space-y-2">
              <label className="text-sm font-medium">Submission Type</label>
              <Select value={submissionType} onValueChange={setSubmissionType}>
                <SelectTrigger data-testid="select-submission-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="github">GitHub Link</SelectItem>
                  <SelectItem value="pdf">PDF Link</SelectItem>
                  <SelectItem value="zip">ZIP File Link</SelectItem>
                  <SelectItem value="other">Other Link</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Submission URL</label>
              <Input
                placeholder="https://github.com/username/repo"
                value={submissionUrl}
                onChange={(e) => setSubmissionUrl(e.target.value)}
                data-testid="input-submission-url"
              />
            </div>
            <Button
              className="w-full"
              onClick={handleSubmitAssignment}
              disabled={!submissionUrl || submitMutation.isPending}
              data-testid="button-confirm-submit"
            >
              {submitMutation.isPending ? "Submitting..." : "Submit Assignment"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={qrDialogOpen} onOpenChange={setQrDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center">Your Check-in QR Code</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center space-y-4 py-4">
            {profileLoading ? (
              <Skeleton className="h-48 w-48" />
            ) : profile?.qrCode ? (
              <>
                <div className="bg-white p-4 rounded-lg">
                  <QRCodeDisplay value={profile.qrCode} size={200} />
                </div>
                <p className="text-sm text-muted-foreground text-center">
                  Show this QR code to the admin to check in at sessions
                </p>
                {profile.track && (
                  <Badge variant="outline" className="text-sm">
                    {TRACK_LABELS[profile.track as keyof typeof TRACK_LABELS] || profile.track}
                  </Badge>
                )}
              </>
            ) : (
              <p className="text-muted-foreground">Loading your QR code...</p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={onlineCheckinOpen} onOpenChange={setOnlineCheckinOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center">Online Session Check-in</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center space-y-4 py-4">
            <div className="rounded-full bg-[#4285F4]/10 p-4">
              <Wifi className="h-12 w-12 text-[#4285F4]" />
            </div>
            <p className="text-sm text-muted-foreground text-center">
              Enter the attendance code provided by your instructor to check in to the online session.
            </p>
            <Input
              placeholder="Enter attendance code (e.g., GDG-ABC123)"
              value={onlineCode}
              onChange={(e) => setOnlineCode(e.target.value.toUpperCase())}
              className="text-center font-mono text-lg"
              data-testid="input-online-code"
            />
            <Button
              className="w-full"
              onClick={() => onlineCheckinMutation.mutate(onlineCode)}
              disabled={!onlineCode || onlineCheckinMutation.isPending}
              data-testid="button-online-checkin"
            >
              {onlineCheckinMutation.isPending ? "Checking in..." : "Check In"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
