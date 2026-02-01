import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ThemeToggle } from "@/components/theme-toggle";
import { GDGLogo } from "@/components/gdg-logo";
import {
  Calendar,
  FileText,
  Users,
  Plus,
  LogOut,
  LayoutDashboard,
  CheckCircle,
  XCircle,
  Clock,
  Trash2,
  Eye,
  QrCode,
  Camera,
  BarChart3,
  Megaphone,
  Link as LinkIcon,
  Image,
  Copy,
  Wifi,
} from "lucide-react";
import { QRScanner } from "@/components/qr-scanner";
import { Link, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Session, Assignment, Submission, StudentProfile, StaffRole, Highlight, Announcement, PartnerAd } from "@shared/schema";
import { TRACKS, TRACK_LABELS, STAFF_ROLES, STAFF_ROLE_LABELS, HIGHLIGHT_TYPES } from "@shared/schema";
import type { User } from "@shared/models/auth";
import { Search, Shield, UserCog, Briefcase, Gift, Trophy, Star, Bell } from "lucide-react";

const sessionFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  date: z.string().min(1, "Date is required"),
  location: z.string().optional(),
  speaker: z.string().optional(),
  track: z.string().min(1, "Track is required"),
  pointsValue: z.coerce.number().min(0).default(10),
  sessionType: z.enum(["offline", "online"]).default("offline"),
  codeExpiryMinutes: z.coerce.number().min(5).max(180).default(30),
});

const assignmentFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  dueDate: z.string().optional(),
  track: z.string().min(1, "Track is required"),
  pointsValue: z.coerce.number().min(0).default(20),
});

const partnerAdFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  imageUrl: z.string().optional(),
  linkUrl: z.string().optional(),
  partnerName: z.string().min(1, "Partner name is required"),
  displayOrder: z.coerce.number().min(0).default(0),
});

type DashboardStats = {
  totalSessions: number;
  totalStudents: number;
  totalPoints: number;
  totalAttendance: number;
  totalAssignments: number;
  totalSubmissions: number;
  activeStaff: number;
};

const highlightFormSchema = z.object({
  type: z.enum(["track_of_month", "best_technical", "best_non_technical"]),
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  imageUrl: z.string().optional(),
  studentUserId: z.string().optional(),
  trackName: z.string().optional(),
  month: z.string().optional(),
});

const announcementFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  content: z.string().min(1, "Content is required"),
  priority: z.enum(["normal", "important", "urgent"]).default("normal"),
  expiresAt: z.string().optional(),
});

const HIGHLIGHT_TYPE_LABELS: Record<string, string> = {
  track_of_month: "Best Track of the Month",
  best_technical: "Best in Team (Technical)",
  best_non_technical: "Best in Team (Non-Technical)",
};

function DashboardStatsTab() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/admin/stats"],
  });

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(8)].map((_, i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
    );
  }

  const statCards = [
    { title: "Total Sessions", value: stats?.totalSessions || 0, icon: Calendar, color: "text-[#4285F4]" },
    { title: "Total Students", value: stats?.totalStudents || 0, icon: Users, color: "text-[#0F9D58]" },
    { title: "Total Points Awarded", value: stats?.totalPoints || 0, icon: BarChart3, color: "text-[#F4B400]" },
    { title: "Total Attendance", value: stats?.totalAttendance || 0, icon: CheckCircle, color: "text-[#4285F4]" },
    { title: "Total Assignments", value: stats?.totalAssignments || 0, icon: FileText, color: "text-[#DB4437]" },
    { title: "Total Submissions", value: stats?.totalSubmissions || 0, icon: Eye, color: "text-[#0F9D58]" },
    { title: "Active Staff", value: stats?.activeStaff || 0, icon: Shield, color: "text-[#F4B400]" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold mb-4">Overview Statistics</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {statCards.map((stat, index) => (
            <Card key={index} data-testid={`stat-card-${index}`}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.title}</p>
                    <p className="text-3xl font-bold">{stat.value.toLocaleString()}</p>
                  </div>
                  <stat.icon className={`h-8 w-8 ${stat.color}`} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

function PartnerAdsTab() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const { data: ads, isLoading } = useQuery<PartnerAd[]>({
    queryKey: ["/api/admin/partner-ads"],
  });

  const form = useForm<z.infer<typeof partnerAdFormSchema>>({
    resolver: zodResolver(partnerAdFormSchema),
    defaultValues: {
      title: "",
      description: "",
      imageUrl: "",
      linkUrl: "",
      partnerName: "",
      displayOrder: 0,
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: z.infer<typeof partnerAdFormSchema>) =>
      apiRequest("POST", "/api/admin/partner-ads", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/partner-ads"] });
      setIsDialogOpen(false);
      form.reset();
      toast({ title: "Partner ad created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create partner ad", variant: "destructive" });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      apiRequest("PATCH", `/api/admin/partner-ads/${id}`, { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/partner-ads"] });
      toast({ title: "Partner ad updated" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/admin/partner-ads/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/partner-ads"] });
      toast({ title: "Partner ad deleted" });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Manage Partner Ads</h2>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-partner-ad">
              <Plus className="mr-2 h-4 w-4" />
              Add Partner Ad
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Partner Ad</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit((data) => createMutation.mutate(data))}
                className="space-y-4"
              >
                <FormField
                  control={form.control}
                  name="partnerName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Partner Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Partner company name" {...field} data-testid="input-partner-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ad Title</FormLabel>
                      <FormControl>
                        <Input placeholder="Ad title" {...field} data-testid="input-ad-title" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Ad description" {...field} data-testid="input-ad-description" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="imageUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Image URL</FormLabel>
                      <FormControl>
                        <Input placeholder="https://..." {...field} data-testid="input-image-url" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="linkUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Link URL</FormLabel>
                      <FormControl>
                        <Input placeholder="https://..." {...field} data-testid="input-link-url" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="displayOrder"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Display Order</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} data-testid="input-display-order" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={createMutation.isPending} data-testid="button-submit-partner-ad">
                  {createMutation.isPending ? "Creating..." : "Create Partner Ad"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : ads?.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Megaphone className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="mt-4 text-muted-foreground">No partner ads yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {ads?.map((ad) => (
            <Card key={ad.id} data-testid={`partner-ad-${ad.id}`}>
              <CardContent className="flex items-center gap-4 py-4">
                {ad.imageUrl ? (
                  <img src={ad.imageUrl} alt={ad.title} className="h-16 w-24 rounded object-cover" />
                ) : (
                  <div className="flex h-16 w-24 items-center justify-center rounded bg-muted">
                    <Image className="h-8 w-8 text-muted-foreground" />
                  </div>
                )}
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{ad.title}</h3>
                    <Badge variant={ad.isActive ? "default" : "secondary"}>
                      {ad.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{ad.partnerName}</p>
                  {ad.description && (
                    <p className="text-sm text-muted-foreground line-clamp-1">{ad.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toggleMutation.mutate({ id: ad.id, isActive: !ad.isActive })}
                    data-testid={`button-toggle-ad-${ad.id}`}
                  >
                    {ad.isActive ? "Deactivate" : "Activate"}
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => deleteMutation.mutate(ad.id)}
                    data-testid={`button-delete-ad-${ad.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function HighlightsTab() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const { data: highlightsList, isLoading } = useQuery<Highlight[]>({
    queryKey: ["/api/admin/highlights"],
  });

  const { data: students } = useQuery<Array<{ id: string; firstName: string | null; lastName: string | null; email: string }>>({
    queryKey: ["/api/admin/students"],
  });

  const form = useForm<z.infer<typeof highlightFormSchema>>({
    resolver: zodResolver(highlightFormSchema),
    defaultValues: {
      type: "track_of_month",
      title: "",
      description: "",
      imageUrl: "",
      studentUserId: "",
      trackName: "",
      month: new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" }),
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: z.infer<typeof highlightFormSchema>) =>
      apiRequest("POST", "/api/admin/highlights", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/highlights"] });
      setIsDialogOpen(false);
      form.reset();
      toast({ title: "Highlight created successfully" });
    },
    onError: (error: any) => {
      console.error("Error creating highlight:", error);
      toast({ title: "Failed to create highlight", description: error?.message || "Unknown error", variant: "destructive" });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      apiRequest("PATCH", `/api/admin/highlights/${id}`, { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/highlights"] });
      toast({ title: "Highlight updated" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/admin/highlights/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/highlights"] });
      toast({ title: "Highlight deleted" });
    },
  });

  const watchType = form.watch("type");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Manage Highlights (Best Of)</h2>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-highlight">
              <Plus className="mr-2 h-4 w-4" />
              Add Highlight
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Highlight</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit((data) => createMutation.mutate(data))}
                className="space-y-4"
              >
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Highlight Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-highlight-type">
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {Object.entries(HIGHLIGHT_TYPE_LABELS).map(([key, label]) => (
                            <SelectItem key={key} value={key}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Outstanding Performance" {...field} data-testid="input-highlight-title" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (optional)</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Why this person/track was selected..." {...field} data-testid="input-highlight-description" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="month"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Month</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., January 2026" {...field} data-testid="input-highlight-month" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {watchType === "track_of_month" ? (
                  <FormField
                    control={form.control}
                    name="trackName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Track</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-highlight-track">
                              <SelectValue placeholder="Select track" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {TRACKS.map((track) => (
                              <SelectItem key={track} value={track}>{TRACK_LABELS[track]}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ) : (
                  <FormField
                    control={form.control}
                    name="studentUserId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Student</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-highlight-student">
                              <SelectValue placeholder="Select student" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {students?.map((student: any) => (
                              <SelectItem key={student.id} value={student.id}>
                                {student.firstName ? `${student.firstName} ${student.lastName || ''}` : student.email}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                <FormField
                  control={form.control}
                  name="imageUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Image URL (optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="https://..." {...field} data-testid="input-highlight-image" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={createMutation.isPending} data-testid="button-submit-highlight">
                  {createMutation.isPending ? "Creating..." : "Create Highlight"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-40" />)}
        </div>
      ) : !highlightsList?.length ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="py-12 text-center">
            <Trophy className="mx-auto h-12 w-12 text-muted-foreground/50" />
            <p className="mt-4 text-muted-foreground">No highlights created yet</p>
            <p className="text-sm text-muted-foreground">Create your first "Best Of" highlight</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {highlightsList.map((highlight) => (
            <Card key={highlight.id} className={`border-0 shadow-sm ${!highlight.isActive ? "opacity-60" : ""}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 flex-1">
                    <Badge variant={highlight.isActive ? "default" : "secondary"} className="mb-2">
                      {HIGHLIGHT_TYPE_LABELS[highlight.type] || highlight.type}
                    </Badge>
                    <h3 className="font-semibold">{highlight.title}</h3>
                    {highlight.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2">{highlight.description}</p>
                    )}
                    <p className="text-xs text-muted-foreground">{highlight.month}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-4">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toggleMutation.mutate({ id: highlight.id, isActive: !highlight.isActive })}
                    data-testid={`button-toggle-highlight-${highlight.id}`}
                  >
                    {highlight.isActive ? "Deactivate" : "Activate"}
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => deleteMutation.mutate(highlight.id)}
                    data-testid={`button-delete-highlight-${highlight.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function AnnouncementsTab() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const { data: announcementsList, isLoading } = useQuery<Announcement[]>({
    queryKey: ["/api/admin/announcements"],
  });

  const form = useForm<z.infer<typeof announcementFormSchema>>({
    resolver: zodResolver(announcementFormSchema),
    defaultValues: {
      title: "",
      content: "",
      priority: "normal",
      expiresAt: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: z.infer<typeof announcementFormSchema>) =>
      apiRequest("POST", "/api/admin/announcements", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/announcements"] });
      setIsDialogOpen(false);
      form.reset();
      toast({ title: "Announcement created successfully" });
    },
    onError: (error: any) => {
      console.error("Error creating announcement:", error);
      toast({ title: "Failed to create announcement", description: error?.message || "Unknown error", variant: "destructive" });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      apiRequest("PATCH", `/api/admin/announcements/${id}`, { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/announcements"] });
      toast({ title: "Announcement updated" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/admin/announcements/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/announcements"] });
      toast({ title: "Announcement deleted" });
    },
  });

  const priorityColors: Record<string, string> = {
    normal: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
    important: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
    urgent: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Manage Announcements</h2>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-announcement">
              <Plus className="mr-2 h-4 w-4" />
              Add Announcement
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Announcement</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit((data) => createMutation.mutate(data))}
                className="space-y-4"
              >
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input placeholder="Announcement title" {...field} data-testid="input-announcement-title" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="content"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Content</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Announcement content..." {...field} data-testid="input-announcement-content" rows={4} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="priority"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Priority</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-announcement-priority">
                            <SelectValue placeholder="Select priority" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="normal">Normal</SelectItem>
                          <SelectItem value="important">Important</SelectItem>
                          <SelectItem value="urgent">Urgent</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={createMutation.isPending} data-testid="button-submit-announcement">
                  {createMutation.isPending ? "Creating..." : "Create Announcement"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
      ) : !announcementsList?.length ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="py-12 text-center">
            <Bell className="mx-auto h-12 w-12 text-muted-foreground/50" />
            <p className="mt-4 text-muted-foreground">No announcements yet</p>
            <p className="text-sm text-muted-foreground">Create your first announcement</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {announcementsList.map((announcement) => (
            <Card key={announcement.id} className={`border-0 shadow-sm ${!announcement.isActive ? "opacity-60" : ""}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2">
                      <Badge className={priorityColors[announcement.priority || "normal"]}>
                        {announcement.priority?.toUpperCase() || "NORMAL"}
                      </Badge>
                      {!announcement.isActive && <Badge variant="secondary">Inactive</Badge>}
                    </div>
                    <h3 className="font-semibold">{announcement.title}</h3>
                    <p className="text-sm text-muted-foreground">{announcement.content}</p>
                    <p className="text-xs text-muted-foreground">
                      Created: {new Date(announcement.createdAt!).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleMutation.mutate({ id: announcement.id, isActive: !announcement.isActive })}
                      data-testid={`button-toggle-announcement-${announcement.id}`}
                    >
                      {announcement.isActive ? "Deactivate" : "Activate"}
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => deleteMutation.mutate(announcement.id)}
                      data-testid={`button-delete-announcement-${announcement.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

interface BonusLogEntry {
  id: string;
  studentUserId: string;
  givenByUserId: string;
  points: number;
  reason: string;
  track: string;
  createdAt: string;
  studentName: string;
  givenByName: string;
}

function BonusLogTab() {
  const { data: bonusLog, isLoading } = useQuery<BonusLogEntry[]>({
    queryKey: ["/api/bonus/log"],
  });

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Bonus Points Log</h2>
        <Badge variant="secondary">
          {bonusLog?.length || 0} entries
        </Badge>
      </div>

      <Card className="border-0 shadow-sm">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </div>
          ) : bonusLog && bonusLog.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Points</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Track</TableHead>
                  <TableHead>Given By</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bonusLog.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(log.createdAt)}
                    </TableCell>
                    <TableCell className="font-medium">{log.studentName}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="bg-green-100 text-green-800">
                        +{log.points} pts
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-xs truncate">{log.reason}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {TRACK_LABELS[log.track as keyof typeof TRACK_LABELS] || log.track}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{log.givenByName}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="py-12 text-center">
              <Gift className="mx-auto h-12 w-12 text-muted-foreground/50" />
              <p className="mt-4 text-muted-foreground">No bonus points awarded yet</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function SessionsTab() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const { data: sessions, isLoading } = useQuery<Session[]>({
    queryKey: ["/api/admin/sessions"],
  });

  const form = useForm<z.infer<typeof sessionFormSchema>>({
    resolver: zodResolver(sessionFormSchema),
    defaultValues: {
      title: "",
      description: "",
      date: "",
      location: "",
      speaker: "",
      track: "",
      pointsValue: 10,
      sessionType: "offline",
      codeExpiryMinutes: 30,
    },
  });

  const sessionType = form.watch("sessionType");

  const createMutation = useMutation({
    mutationFn: (data: z.infer<typeof sessionFormSchema>) =>
      apiRequest("POST", "/api/admin/sessions", {
        ...data,
        date: new Date(data.date).toISOString(),
      }),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/sessions"] });
      setIsDialogOpen(false);
      form.reset();
      if (data.sessionType === "online" && data.onlineCode) {
        toast({ 
          title: "Online session created!", 
          description: `Attendance code: ${data.onlineCode}. Share this with your students.` 
        });
      } else {
        toast({ title: "Session created successfully" });
      }
    },
    onError: () => {
      toast({ title: "Failed to create session", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/admin/sessions/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/sessions"] });
      toast({ title: "Session deleted" });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Manage Sessions</h2>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-session">
              <Plus className="mr-2 h-4 w-4" />
              Create Session
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Session</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit((data) => createMutation.mutate(data))}
                className="space-y-4"
              >
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input placeholder="Session title" {...field} data-testid="input-session-title" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Session description" {...field} data-testid="input-session-description" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date & Time</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} data-testid="input-session-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Location</FormLabel>
                        <FormControl>
                          <Input placeholder="Room/Venue" {...field} data-testid="input-session-location" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="pointsValue"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Points</FormLabel>
                        <FormControl>
                          <Input type="number" min="0" {...field} data-testid="input-session-points" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="speaker"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Speaker</FormLabel>
                      <FormControl>
                        <Input placeholder="Speaker name" {...field} data-testid="input-session-speaker" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="track"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Track</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-session-track">
                            <SelectValue placeholder="Select track" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {TRACKS.map((track) => (
                            <SelectItem key={track} value={track}>
                              {TRACK_LABELS[track]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="sessionType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Session Type</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-session-type">
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="offline">Offline (In-person)</SelectItem>
                          <SelectItem value="online">Online (Virtual)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {sessionType === "online" && (
                  <FormField
                    control={form.control}
                    name="codeExpiryMinutes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Code Expiry (minutes)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="5" 
                            max="180" 
                            {...field} 
                            data-testid="input-code-expiry"
                          />
                        </FormControl>
                        <p className="text-xs text-muted-foreground">
                          Attendance code will expire after this many minutes (5-180)
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                <Button
                  type="submit"
                  className="w-full"
                  disabled={createMutation.isPending}
                  data-testid="button-submit-session"
                >
                  {createMutation.isPending ? "Creating..." : "Create Session"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-0 shadow-sm">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </div>
          ) : sessions && sessions.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Location / Code</TableHead>
                  <TableHead>Points</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.map((session) => (
                  <TableRow key={session.id}>
                    <TableCell className="font-medium">{session.title}</TableCell>
                    <TableCell>
                      <Badge variant={session.sessionType === "online" ? "outline" : "secondary"}>
                        {session.sessionType === "online" ? "Online" : "Offline"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {new Date(session.date).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      {session.sessionType === "online" && session.onlineCode ? (
                        <div className="flex flex-col gap-1">
                          <span className="font-mono font-bold text-primary" data-testid={`text-session-code-${session.id}`}>
                            {session.onlineCode}
                          </span>
                          {session.onlineCodeExpiry && (
                            <span className="text-xs text-muted-foreground">
                              Expires: {new Date(session.onlineCodeExpiry).toLocaleTimeString()}
                            </span>
                          )}
                        </div>
                      ) : (
                        session.location || "-"
                      )}
                    </TableCell>
                    <TableCell>{session.pointsValue}</TableCell>
                    <TableCell>
                      <Badge variant={session.isActive ? "default" : "secondary"}>
                        {session.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteMutation.mutate(session.id)}
                        data-testid={`button-delete-session-${session.id}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="py-12 text-center">
              <Calendar className="mx-auto h-12 w-12 text-muted-foreground/50" />
              <p className="mt-4 text-muted-foreground">No sessions created yet</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function AssignmentsTab() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const { data: assignments, isLoading } = useQuery<Assignment[]>({
    queryKey: ["/api/admin/assignments"],
  });

  const form = useForm<z.infer<typeof assignmentFormSchema>>({
    resolver: zodResolver(assignmentFormSchema),
    defaultValues: {
      title: "",
      description: "",
      dueDate: "",
      track: "",
      pointsValue: 20,
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: z.infer<typeof assignmentFormSchema>) =>
      apiRequest("POST", "/api/admin/assignments", {
        ...data,
        dueDate: data.dueDate ? new Date(data.dueDate).toISOString() : null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/assignments"] });
      setIsDialogOpen(false);
      form.reset();
      toast({ title: "Assignment created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create assignment", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/admin/assignments/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/assignments"] });
      toast({ title: "Assignment deleted" });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Manage Assignments</h2>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-assignment">
              <Plus className="mr-2 h-4 w-4" />
              Create Assignment
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Assignment</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit((data) => createMutation.mutate(data))}
                className="space-y-4"
              >
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input placeholder="Assignment title" {...field} data-testid="input-assignment-title" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Assignment description" {...field} data-testid="input-assignment-description" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="dueDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Due Date</FormLabel>
                        <FormControl>
                          <Input type="datetime-local" {...field} data-testid="input-assignment-duedate" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="pointsValue"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Points</FormLabel>
                        <FormControl>
                          <Input type="number" min="0" {...field} data-testid="input-assignment-points" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="track"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Track</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-assignment-track">
                            <SelectValue placeholder="Select track" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {TRACKS.map((track) => (
                            <SelectItem key={track} value={track}>
                              {TRACK_LABELS[track]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  className="w-full"
                  disabled={createMutation.isPending}
                  data-testid="button-submit-assignment"
                >
                  {createMutation.isPending ? "Creating..." : "Create Assignment"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-0 shadow-sm">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </div>
          ) : assignments && assignments.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Points</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assignments.map((assignment) => (
                  <TableRow key={assignment.id}>
                    <TableCell className="font-medium">{assignment.title}</TableCell>
                    <TableCell>
                      {assignment.dueDate
                        ? new Date(assignment.dueDate).toLocaleDateString()
                        : "No deadline"}
                    </TableCell>
                    <TableCell>{assignment.pointsValue}</TableCell>
                    <TableCell>
                      <Badge variant={assignment.isActive ? "default" : "secondary"}>
                        {assignment.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteMutation.mutate(assignment.id)}
                        data-testid={`button-delete-assignment-${assignment.id}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="py-12 text-center">
              <FileText className="mx-auto h-12 w-12 text-muted-foreground/50" />
              <p className="mt-4 text-muted-foreground">No assignments created yet</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function SubmissionsTab() {
  const { toast } = useToast();
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const { data: submissions, isLoading } = useQuery<
    Array<Submission & { userName: string; assignmentTitle: string }>
  >({
    queryKey: ["/api/admin/submissions"],
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, status, feedback }: { id: string; status: string; feedback?: string }) =>
      apiRequest("PATCH", `/api/admin/submissions/${id}`, { status, feedback }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/submissions"] });
      setRejectingId(null);
      setRejectReason("");
      toast({ title: "Submission reviewed" });
    },
    onError: (error: any) => {
      toast({ title: "Failed to review", description: error.message, variant: "destructive" });
    },
  });

  const handleReject = () => {
    if (!rejectingId || !rejectReason.trim()) {
      toast({ title: "Please provide a rejection reason", variant: "destructive" });
      return;
    }
    reviewMutation.mutate({ id: rejectingId, status: "rejected", feedback: rejectReason.trim() });
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Review Submissions</h2>

      <Dialog open={!!rejectingId} onOpenChange={(open) => { if (!open) { setRejectingId(null); setRejectReason(""); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Submission</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Please provide a reason for rejecting this submission. The student will be able to see this feedback and resubmit.
            </p>
            <Textarea
              placeholder="Enter rejection reason..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              data-testid="input-reject-reason"
            />
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => { setRejectingId(null); setRejectReason(""); }}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleReject}
                disabled={!rejectReason.trim() || reviewMutation.isPending}
                data-testid="button-confirm-reject"
              >
                {reviewMutation.isPending ? "Rejecting..." : "Reject Submission"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Card className="border-0 shadow-sm">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </div>
          ) : submissions && submissions.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Assignment</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Feedback</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {submissions.map((submission) => (
                  <TableRow key={submission.id}>
                    <TableCell className="font-medium">{submission.userName}</TableCell>
                    <TableCell>{submission.assignmentTitle}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{submission.submissionType}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          submission.status === "approved"
                            ? "default"
                            : submission.status === "rejected"
                            ? "destructive"
                            : "secondary"
                        }
                        className={
                          submission.status === "approved"
                            ? "bg-[#34A853]"
                            : submission.status === "pending"
                            ? "bg-[#FBBC05]"
                            : ""
                        }
                      >
                        {submission.status === "pending" && <Clock className="mr-1 h-3 w-3" />}
                        {submission.status === "approved" && <CheckCircle className="mr-1 h-3 w-3" />}
                        {submission.status === "rejected" && <XCircle className="mr-1 h-3 w-3" />}
                        {submission.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-xs">
                      {submission.feedback ? (
                        <span className="text-sm text-muted-foreground truncate block" title={submission.feedback}>
                          {submission.feedback}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {submission.submittedAt
                        ? new Date(submission.submittedAt).toLocaleDateString()
                        : "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          asChild
                        >
                          <a
                            href={submission.submissionUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-testid={`link-view-submission-${submission.id}`}
                          >
                            <Eye className="h-4 w-4" />
                          </a>
                        </Button>
                        {submission.status === "pending" && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                reviewMutation.mutate({
                                  id: submission.id,
                                  status: "approved",
                                })
                              }
                              data-testid={`button-approve-${submission.id}`}
                            >
                              <CheckCircle className="h-4 w-4 text-[#34A853]" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setRejectingId(submission.id)}
                              data-testid={`button-reject-${submission.id}`}
                            >
                              <XCircle className="h-4 w-4 text-destructive" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="py-12 text-center">
              <FileText className="mx-auto h-12 w-12 text-muted-foreground/50" />
              <p className="mt-4 text-muted-foreground">No submissions yet</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StudentsTab() {
  const { data: students, isLoading } = useQuery<
    Array<User & { points: number; rank: number }>
  >({
    queryKey: ["/api/admin/students"],
  });

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">All Students</h2>

      <Card className="border-0 shadow-sm">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </div>
          ) : students && students.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rank</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Points</TableHead>
                  <TableHead>Joined</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.map((student) => (
                  <TableRow key={student.id}>
                    <TableCell>
                      <Badge
                        variant={student.rank <= 3 ? "default" : "secondary"}
                        className={
                          student.rank === 1
                            ? "bg-[#FBBC05]"
                            : student.rank === 2
                            ? "bg-gray-400"
                            : student.rank === 3
                            ? "bg-amber-700"
                            : ""
                        }
                      >
                        #{student.rank}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={student.profileImageUrl || undefined} />
                          <AvatarFallback>
                            {(student.firstName || student.email || "?").charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">
                          {student.firstName
                            ? `${student.firstName} ${student.lastName || ""}`
                            : student.email}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>{student.email}</TableCell>
                    <TableCell>
                      <span className="font-bold">{student.points}</span> pts
                    </TableCell>
                    <TableCell>
                      {student.createdAt
                        ? new Date(student.createdAt).toLocaleDateString()
                        : "-"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="py-12 text-center">
              <Users className="mx-auto h-12 w-12 text-muted-foreground/50" />
              <p className="mt-4 text-muted-foreground">No students yet</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function QRCheckinTab() {
  const { toast } = useToast();
  const [isScanning, setIsScanning] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string>("");
  const [lastScanned, setLastScanned] = useState<string | null>(null);
  const [manualUserId, setManualUserId] = useState("");
  const [showManualCheckin, setShowManualCheckin] = useState(false);

  const { data: sessions } = useQuery<Session[]>({
    queryKey: ["/api/admin/sessions"],
  });

  const { data: students } = useQuery<Array<User & { points: number; rank: number }>>({
    queryKey: ["/api/admin/students"],
  });

  const checkinMutation = useMutation({
    mutationFn: async (data: { qrCode: string; sessionId: string }) => {
      const res = await apiRequest("POST", "/api/admin/qr-checkin", data);
      return res.json();
    },
    onSuccess: (data: any) => {
      toast({ 
        title: "Student checked in!", 
        description: `${data.studentName || 'Student'} awarded ${data.points || 10} points` 
      });
      setLastScanned(null);
    },
    onError: (error: any) => {
      const errorMsg = error.message || "Could not check in student";
      let displayMsg = errorMsg;
      if (errorMsg.includes("already checked in")) {
        displayMsg = "This student has already checked in to this session";
      } else if (errorMsg.includes("not found")) {
        displayMsg = "Student or session not found";
      } else if (errorMsg.includes("not active")) {
        displayMsg = "This session is not active";
      }
      toast({ 
        title: "Check-in Failed", 
        description: displayMsg,
        variant: "destructive" 
      });
    },
  });

  const manualCheckinMutation = useMutation({
    mutationFn: async (data: { userId: string; sessionId: string }) => {
      const res = await apiRequest("POST", "/api/admin/manual-checkin", data);
      return res.json();
    },
    onSuccess: (data: any) => {
      toast({ 
        title: "Check-in Successful!", 
        description: `Student awarded ${data.points || 10} points` 
      });
      setManualUserId("");
    },
    onError: (error: any) => {
      const errorMsg = error.message || "Could not check in student";
      let displayMsg = errorMsg;
      if (errorMsg.includes("already checked in")) {
        displayMsg = "This student has already checked in to this session";
      } else if (errorMsg.includes("not found")) {
        displayMsg = "Student or session not found";
      } else if (errorMsg.includes("not active")) {
        displayMsg = "This session is not active";
      }
      toast({ 
        title: "Check-in Failed", 
        description: displayMsg,
        variant: "destructive" 
      });
    },
  });

  const handleScan = (result: string) => {
    if (result === lastScanned) return;
    setLastScanned(result);
    
    if (!selectedSessionId) {
      toast({ title: "Select a session first", variant: "destructive" });
      return;
    }

    checkinMutation.mutate({ qrCode: result, sessionId: selectedSessionId });
  };

  const handleManualCheckin = () => {
    if (!selectedSessionId || !manualUserId) {
      toast({ title: "Select session and student", variant: "destructive" });
      return;
    }
    manualCheckinMutation.mutate({ userId: manualUserId, sessionId: selectedSessionId });
  };

  const activeSessions = sessions?.filter(s => s.isActive) || [];

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-[#4285F4]" />
            QR Check-in Scanner
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Select Session</label>
            <select
              className="w-full rounded-md border bg-background px-3 py-2"
              value={selectedSessionId}
              onChange={(e) => setSelectedSessionId(e.target.value)}
              data-testid="select-checkin-session"
            >
              <option value="">Choose a session...</option>
              {activeSessions.map((session) => (
                <option key={session.id} value={session.id}>
                  {session.title} - {new Date(session.date).toLocaleDateString()}
                </option>
              ))}
            </select>
          </div>

          {selectedSessionId && (
            <div className="space-y-4">
              {!isScanning ? (
                <Button
                  className="w-full"
                  onClick={() => setIsScanning(true)}
                  data-testid="button-start-scanner"
                >
                  <Camera className="mr-2 h-4 w-4" />
                  Start QR Scanner
                </Button>
              ) : (
                <>
                  <QRScanner 
                    onScan={handleScan}
                    onError={(err) => toast({ title: "Camera error", description: err, variant: "destructive" })}
                    isActive={isScanning}
                  />
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => setIsScanning(false)}
                    data-testid="button-stop-scanner"
                  >
                    Stop Scanner
                  </Button>
                </>
              )}
            </div>
          )}

          {checkinMutation.isPending && (
            <div className="text-center text-muted-foreground">
              Processing check-in...
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCog className="h-5 w-5 text-[#FBBC05]" />
            Manual Check-in
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Use this if QR scanning has issues. Select a student to manually mark attendance.
          </p>
          
          {selectedSessionId ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Select Student</label>
                <select
                  className="w-full rounded-md border bg-background px-3 py-2"
                  value={manualUserId}
                  onChange={(e) => setManualUserId(e.target.value)}
                  data-testid="select-manual-student"
                >
                  <option value="">Choose a student...</option>
                  {students?.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.firstName ? `${student.firstName} ${student.lastName || ''}` : student.email}
                    </option>
                  ))}
                </select>
              </div>
              <Button
                onClick={handleManualCheckin}
                disabled={!manualUserId || manualCheckinMutation.isPending}
                className="w-full"
                data-testid="button-manual-checkin"
              >
                {manualCheckinMutation.isPending ? "Processing..." : "Check In Student"}
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground italic">
              Select a session above first
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">How it works</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>1. Select the session you want to take attendance for</p>
          <p>2. Click "Start QR Scanner" to open your camera</p>
          <p>3. Scan each student's QR code from their dashboard</p>
          <p>4. Points are automatically awarded upon check-in</p>
          <p className="mt-2 font-medium text-[#FBBC05]">Note: Each student can only check in once per session</p>
        </CardContent>
      </Card>
    </div>
  );
}

function StaffManagementTab() {
  const { toast } = useToast();
  const [searchEmail, setSearchEmail] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [selectedTrack, setSelectedTrack] = useState<string>("");
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);

  const { data: staffRoles, isLoading: rolesLoading } = useQuery<Array<StaffRole & { userName: string; userEmail: string }>>({
    queryKey: ["/api/staff/roles"],
  });

  const { data: searchResults, isLoading: searchLoading } = useQuery<User[]>({
    queryKey: ["/api/staff/search-users", searchEmail],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/staff/search-users?email=${encodeURIComponent(searchEmail)}`);
      return res.json();
    },
    enabled: searchEmail.length >= 2,
  });

  const assignRoleMutation = useMutation({
    mutationFn: (data: { userId: string; role: string; track?: string }) =>
      apiRequest("POST", "/api/staff/roles", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/staff/roles"] });
      setIsAssignDialogOpen(false);
      setSelectedUserId("");
      setSelectedRole("");
      setSelectedTrack("");
      setSearchEmail("");
      toast({ title: "Role assigned successfully" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Failed to assign role", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const removeRoleMutation = useMutation({
    mutationFn: (userId: string) =>
      apiRequest("DELETE", `/api/staff/roles/${userId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/staff/roles"] });
      toast({ title: "Role removed" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Failed to remove role", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const handleAssignRole = () => {
    if (!selectedUserId || !selectedRole) {
      toast({ title: "Select user and role", variant: "destructive" });
      return;
    }
    
    const needsTrack = selectedRole === "head_of_track" || selectedRole === "instructor";
    if (needsTrack && !selectedTrack) {
      toast({ title: "Select a track for this role", variant: "destructive" });
      return;
    }

    assignRoleMutation.mutate({
      userId: selectedUserId,
      role: selectedRole,
      track: needsTrack ? selectedTrack : undefined,
    });
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "leader": return "bg-[#EA4335]";
      case "head_of_track": return "bg-[#4285F4]";
      case "instructor": return "bg-[#34A853]";
      case "hr": return "bg-[#FBBC05]";
      default: return "";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Staff Management</h2>
        <Dialog open={isAssignDialogOpen} onOpenChange={setIsAssignDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-assign-role">
              <Plus className="mr-2 h-4 w-4" />
              Assign Role
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Assign Staff Role</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Search by Email</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Type email to search..."
                    value={searchEmail}
                    onChange={(e) => setSearchEmail(e.target.value)}
                    className="pl-9"
                    data-testid="input-search-user"
                  />
                </div>
                {searchLoading && <p className="text-sm text-muted-foreground">Searching...</p>}
                {searchResults && searchResults.length > 0 && (
                  <div className="mt-2 max-h-40 overflow-y-auto rounded-md border">
                    {searchResults.map((user) => (
                      <div
                        key={user.id}
                        className={`cursor-pointer p-2 hover-elevate ${selectedUserId === user.id ? 'bg-accent' : ''}`}
                        onClick={() => setSelectedUserId(user.id)}
                        data-testid={`user-option-${user.id}`}
                      >
                        <p className="font-medium">
                          {user.firstName ? `${user.firstName} ${user.lastName || ''}` : user.email}
                        </p>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Select Role</label>
                <Select value={selectedRole} onValueChange={setSelectedRole}>
                  <SelectTrigger data-testid="select-role">
                    <SelectValue placeholder="Choose a role..." />
                  </SelectTrigger>
                  <SelectContent>
                    {STAFF_ROLES.map((role) => (
                      <SelectItem key={role} value={role}>
                        {STAFF_ROLE_LABELS[role]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {(selectedRole === "head_of_track" || selectedRole === "instructor") && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Select Track</label>
                  <Select value={selectedTrack} onValueChange={setSelectedTrack}>
                    <SelectTrigger data-testid="select-staff-track">
                      <SelectValue placeholder="Choose a track..." />
                    </SelectTrigger>
                    <SelectContent>
                      {TRACKS.map((track) => (
                        <SelectItem key={track} value={track}>
                          {TRACK_LABELS[track]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <Button
                className="w-full"
                onClick={handleAssignRole}
                disabled={!selectedUserId || !selectedRole || assignRoleMutation.isPending}
                data-testid="button-confirm-assign-role"
              >
                {assignRoleMutation.isPending ? "Assigning..." : "Assign Role"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-l-4 border-l-[#EA4335]">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-[#EA4335]" />
              <span className="font-semibold">Leaders</span>
            </div>
            <p className="text-2xl font-bold mt-2">
              {staffRoles?.filter(r => r.role === "leader").length || 0}
            </p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-[#4285F4]">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <UserCog className="h-5 w-5 text-[#4285F4]" />
              <span className="font-semibold">Head of Track</span>
            </div>
            <p className="text-2xl font-bold mt-2">
              {staffRoles?.filter(r => r.role === "head_of_track").length || 0}
            </p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-[#34A853]">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-[#34A853]" />
              <span className="font-semibold">Instructors</span>
            </div>
            <p className="text-2xl font-bold mt-2">
              {staffRoles?.filter(r => r.role === "instructor").length || 0}
            </p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-[#FBBC05]">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-[#FBBC05]" />
              <span className="font-semibold">HR</span>
            </div>
            <p className="text-2xl font-bold mt-2">
              {staffRoles?.filter(r => r.role === "hr").length || 0}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-sm">
        <CardContent className="p-0">
          {rolesLoading ? (
            <div className="p-6 space-y-4">
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </div>
          ) : staffRoles && staffRoles.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Staff Member</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Track</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staffRoles.map((staff) => (
                  <TableRow key={staff.id}>
                    <TableCell className="font-medium">{staff.userName}</TableCell>
                    <TableCell>{staff.userEmail}</TableCell>
                    <TableCell>
                      <Badge className={getRoleBadgeColor(staff.role)}>
                        {STAFF_ROLE_LABELS[staff.role as keyof typeof STAFF_ROLE_LABELS] || staff.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {staff.track ? TRACK_LABELS[staff.track as keyof typeof TRACK_LABELS] : "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeRoleMutation.mutate(staff.userId)}
                        data-testid={`button-remove-role-${staff.userId}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="py-12 text-center">
              <Shield className="mx-auto h-12 w-12 text-muted-foreground/50" />
              <p className="mt-4 text-muted-foreground">No staff roles assigned yet</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function AdminPage() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();

  const { data: roleData, isLoading: roleLoading } = useQuery<{ role: any }>({
    queryKey: ["/api/auth/role"],
    enabled: !!user,
  });

  const userName = user?.firstName
    ? `${user.firstName}${user.lastName ? ` ${user.lastName}` : ""}`
    : user?.email || "Admin";

  if (roleLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <Skeleton className="h-12 w-12 rounded-full mx-auto" />
          <Skeleton className="h-4 w-32 mx-auto" />
          <p className="text-muted-foreground">Checking permissions...</p>
        </div>
      </div>
    );
  }

  const staffRole = roleData?.role;
  if (!staffRole || staffRole.role !== "leader") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <Shield className="h-16 w-16 text-destructive mx-auto" />
          <h1 className="text-2xl font-bold">Access Denied</h1>
          <p className="text-muted-foreground">You don't have permission to access the admin panel.</p>
          <p className="text-sm text-muted-foreground">Only the Leader can access this page.</p>
          <Link href="/">
            <Button data-testid="button-back-home">Back to Dashboard</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <GDGLogo className="h-9 w-9" />
              <div className="flex flex-col">
                <span className="text-lg font-semibold leading-tight">GDG Admin</span>
                <span className="text-xs text-muted-foreground leading-tight">BNU</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <Link href="/">
                <Button variant="ghost" size="icon" data-testid="link-dashboard">
                  <LayoutDashboard className="h-5 w-5" />
                </Button>
              </Link>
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
                data-testid="button-logout-admin"
              >
                <LogOut className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold sm:text-3xl">Admin Dashboard</h1>
          <p className="mt-1 text-muted-foreground">
            Manage sessions, assignments, and students
          </p>
        </div>

        <Tabs defaultValue="dashboard" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:grid-cols-11 lg:w-auto lg:inline-grid gap-1">
            <TabsTrigger value="dashboard" className="gap-2" data-testid="tab-dashboard">
              <BarChart3 className="h-4 w-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </TabsTrigger>
            <TabsTrigger value="sessions" className="gap-2" data-testid="tab-sessions">
              <Calendar className="h-4 w-4" />
              <span className="hidden sm:inline">Sessions</span>
            </TabsTrigger>
            <TabsTrigger value="assignments" className="gap-2" data-testid="tab-assignments">
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">Assignments</span>
            </TabsTrigger>
            <TabsTrigger value="submissions" className="gap-2" data-testid="tab-submissions">
              <CheckCircle className="h-4 w-4" />
              <span className="hidden sm:inline">Submissions</span>
            </TabsTrigger>
            <TabsTrigger value="students" className="gap-2" data-testid="tab-students">
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">Students</span>
            </TabsTrigger>
            <TabsTrigger value="qr-checkin" className="gap-2" data-testid="tab-qr-checkin">
              <QrCode className="h-4 w-4" />
              <span className="hidden sm:inline">Check-in</span>
            </TabsTrigger>
            <TabsTrigger value="staff" className="gap-2" data-testid="tab-staff">
              <Shield className="h-4 w-4" />
              <span className="hidden sm:inline">Staff</span>
            </TabsTrigger>
            <TabsTrigger value="partners" className="gap-2" data-testid="tab-partners">
              <Megaphone className="h-4 w-4" />
              <span className="hidden sm:inline">Partners</span>
            </TabsTrigger>
            <TabsTrigger value="bonus-log" className="gap-2" data-testid="tab-bonus-log">
              <Gift className="h-4 w-4" />
              <span className="hidden sm:inline">Bonus Log</span>
            </TabsTrigger>
            <TabsTrigger value="highlights" className="gap-2" data-testid="tab-highlights">
              <Trophy className="h-4 w-4" />
              <span className="hidden sm:inline">Best Of</span>
            </TabsTrigger>
            <TabsTrigger value="announcements" className="gap-2" data-testid="tab-announcements">
              <Bell className="h-4 w-4" />
              <span className="hidden sm:inline">Announce</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard">
            <DashboardStatsTab />
          </TabsContent>
          <TabsContent value="sessions">
            <SessionsTab />
          </TabsContent>
          <TabsContent value="assignments">
            <AssignmentsTab />
          </TabsContent>
          <TabsContent value="submissions">
            <SubmissionsTab />
          </TabsContent>
          <TabsContent value="students">
            <StudentsTab />
          </TabsContent>
          <TabsContent value="qr-checkin">
            <QRCheckinTab />
          </TabsContent>
          <TabsContent value="staff">
            <StaffManagementTab />
          </TabsContent>
          <TabsContent value="partners">
            <PartnerAdsTab />
          </TabsContent>
          <TabsContent value="bonus-log">
            <BonusLogTab />
          </TabsContent>
          <TabsContent value="highlights">
            <HighlightsTab />
          </TabsContent>
          <TabsContent value="announcements">
            <AnnouncementsTab />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
