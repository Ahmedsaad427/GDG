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
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
  Search,
  Shield,
  UserCog,
  Briefcase,
  ArrowLeft,
  ChevronsUpDown,
  Check,
} from "lucide-react";
import { QRScanner } from "@/components/qr-scanner";
import { Link, useLocation, Redirect } from "wouter";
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
import type { Session, Assignment, StaffRole, StudentProfile } from "@shared/schema";
import { TRACKS, TRACK_LABELS, STAFF_ROLE_LABELS } from "@shared/schema";
import type { User } from "@shared/models/auth";

const sessionFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  date: z.string().min(1, "Date is required"),
  location: z.string().optional(),
  speaker: z.string().optional(),
  pointsValue: z.coerce.number().min(0).default(10),
  sessionType: z.enum(["offline", "online"]).default("offline"),
  codeExpiryMinutes: z.coerce.number().min(5).max(180).default(30),
});

const assignmentFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  dueDate: z.string().optional(),
  pointsValue: z.coerce.number().min(0).default(20),
});

function StaffAttendanceTab({ track }: { track: string }) {
  const { toast } = useToast();
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [lastScannedStudent, setLastScannedStudent] = useState<string | null>(null);
  const [manualUserId, setManualUserId] = useState("");
  const [studentSearchOpen, setStudentSearchOpen] = useState(false);

  const { data: sessions, isLoading } = useQuery<Session[]>({
    queryKey: ["/api/track/sessions"],
  });

  const { data: students } = useQuery<Array<{ id: string; firstName: string | null; lastName: string | null; email: string }>>({
    queryKey: ["/api/bonus/students"],
  });

  const activeSessions = sessions?.filter((s) => s.isActive) || [];

  const checkinMutation = useMutation({
    mutationFn: async (data: { qrCode: string; sessionId: string }) => {
      const res = await apiRequest("POST", "/api/admin/qr-checkin", data);
      return res.json();
    },
    onSuccess: (data: any) => {
      setLastScannedStudent(data.studentName || "Student");
      toast({ 
        title: "Check-in successful!", 
        description: `${data.studentName || "Student"} earned ${data.points} points.` 
      });
    },
    onError: (error: any) => {
      const message = error?.message || "Failed to check in student";
      toast({ title: "Check-in failed", description: message, variant: "destructive" });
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
      setLastScannedStudent(data.studentName || "Student");
    },
    onError: (error: any) => {
      const message = error?.message || "Failed to check in student";
      toast({ title: "Check-in failed", description: message, variant: "destructive" });
    },
  });

  const handleScan = (qrCode: string) => {
    if (!selectedSessionId) {
      toast({ title: "Please select a session first", variant: "destructive" });
      return;
    }
    checkinMutation.mutate({ qrCode, sessionId: selectedSessionId });
  };

  const handleManualCheckin = () => {
    if (!selectedSessionId || !manualUserId) return;
    manualCheckinMutation.mutate({ userId: manualUserId, sessionId: selectedSessionId });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Take Attendance</h2>
        <Badge variant="secondary">
          {activeSessions.length} active session{activeSessions.length !== 1 ? "s" : ""}
        </Badge>
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Select Session</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoading ? (
            <Skeleton className="h-10 w-full" />
          ) : activeSessions.length === 0 ? (
            <div className="py-8 text-center">
              <Calendar className="mx-auto h-12 w-12 text-muted-foreground/50" />
              <p className="mt-4 text-muted-foreground">No active sessions for your track.</p>
              <p className="text-sm text-muted-foreground">Activate a session to take attendance.</p>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="text-sm font-medium">Active Session</label>
              <select
                className="w-full p-2 border rounded-md bg-background"
                value={selectedSessionId || ""}
                onChange={(e) => setSelectedSessionId(e.target.value || null)}
                data-testid="select-attendance-session"
              >
                <option value="">Choose a session...</option>
                {activeSessions.map((session) => (
                  <option key={session.id} value={session.id}>
                    {session.title} - {new Date(session.date).toLocaleDateString()}
                  </option>
                ))}
              </select>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedSessionId && (
        <>
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">QR Code Scanner</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                onClick={() => setIsScannerOpen(true)}
                disabled={checkinMutation.isPending}
                className="w-full"
                data-testid="button-open-scanner"
              >
                <Camera className="mr-2 h-4 w-4" />
                {checkinMutation.isPending ? "Processing..." : "Open QR Scanner"}
              </Button>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">Manual Check-in</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Search Student</label>
                <Popover open={studentSearchOpen} onOpenChange={setStudentSearchOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={studentSearchOpen}
                      className="w-full justify-between"
                      data-testid="select-manual-student"
                    >
                      {manualUserId
                        ? students?.find((s) => s.id === manualUserId)
                          ? (() => {
                              const s = students.find((s) => s.id === manualUserId)!;
                              return s.firstName ? `${s.firstName} ${s.lastName || ''}` : s.email;
                            })()
                          : "Select student..."
                        : "Search for a student..."}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Search by name or email..." data-testid="input-search-student" />
                      <CommandList>
                        <CommandEmpty>No student found.</CommandEmpty>
                        <CommandGroup>
                          {students?.map((student) => (
                            <CommandItem
                              key={student.id}
                              value={`${student.firstName || ''} ${student.lastName || ''} ${student.email}`}
                              onSelect={() => {
                                setManualUserId(student.id);
                                setStudentSearchOpen(false);
                              }}
                              data-testid={`student-option-${student.id}`}
                            >
                              <Check
                                className={`mr-2 h-4 w-4 ${manualUserId === student.id ? "opacity-100" : "opacity-0"}`}
                              />
                              <div className="flex flex-col">
                                <span>{student.firstName ? `${student.firstName} ${student.lastName || ''}` : 'No name'}</span>
                                <span className="text-xs text-muted-foreground">{student.email}</span>
                              </div>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              <Button
                onClick={handleManualCheckin}
                disabled={!manualUserId || manualCheckinMutation.isPending}
                className="w-full"
                data-testid="button-manual-checkin"
              >
                {manualCheckinMutation.isPending ? "Processing..." : "Check In Student"}
              </Button>
            </CardContent>
          </Card>

          {lastScannedStudent && (
            <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <span className="font-medium text-green-800 dark:text-green-200">
                  Last check-in: {lastScannedStudent}
                </span>
              </div>
            </div>
          )}
        </>
      )}

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">How it works</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>1. Select an active session from your track</p>
          <p>2. Use QR Scanner to scan student codes OR select a student manually</p>
          <p>3. Points are automatically awarded upon check-in</p>
          <p className="mt-2 font-medium text-[#FBBC05]">Note: Each student can only check in once per session</p>
        </CardContent>
      </Card>

      <Dialog open={isScannerOpen} onOpenChange={setIsScannerOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Scan Student QR Code</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <QRScanner
              onScan={handleScan}
              isActive={!checkinMutation.isPending}
            />
            <p className="text-sm text-center text-muted-foreground">
              Point the camera at a student's QR code to check them in.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function TrackSessionsTab({ track }: { track: string }) {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const { data: sessions, isLoading } = useQuery<Session[]>({
    queryKey: ["/api/track/sessions"],
  });

  const form = useForm<z.infer<typeof sessionFormSchema>>({
    resolver: zodResolver(sessionFormSchema),
    defaultValues: {
      title: "",
      description: "",
      date: "",
      location: "",
      speaker: "",
      pointsValue: 10,
      sessionType: "offline",
      codeExpiryMinutes: 30,
    },
  });

  const sessionType = form.watch("sessionType");

  const createMutation = useMutation({
    mutationFn: (data: z.infer<typeof sessionFormSchema>) =>
      apiRequest("POST", "/api/track/sessions", {
        ...data,
        date: new Date(data.date).toISOString(),
        track,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/track/sessions"] });
      setIsDialogOpen(false);
      form.reset();
      toast({ title: "Session created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create session", variant: "destructive" });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Track Sessions</h2>
          <p className="text-sm text-muted-foreground">
            Sessions for {TRACK_LABELS[track as keyof typeof TRACK_LABELS]}
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-track-session">
              <Plus className="mr-2 h-4 w-4" />
              Create Session
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Session for {TRACK_LABELS[track as keyof typeof TRACK_LABELS]}</DialogTitle>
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
                        <Input placeholder="Session title" {...field} data-testid="input-track-session-title" />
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
                        <Textarea placeholder="Session description" {...field} data-testid="input-track-session-description" />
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
                        <Input type="datetime-local" {...field} data-testid="input-track-session-date" />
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
                          <Input placeholder="Room/Venue" {...field} data-testid="input-track-session-location" />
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
                          <Input type="number" min="0" {...field} data-testid="input-track-session-points" />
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
                        <Input placeholder="Speaker name" {...field} data-testid="input-track-session-speaker" />
                      </FormControl>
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
                          <SelectTrigger data-testid="select-track-session-type">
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
                            data-testid="input-track-code-expiry"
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
                  data-testid="button-submit-track-session"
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
                          <span className="font-mono font-bold text-primary">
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

function TrackAssignmentsTab({ track }: { track: string }) {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const { data: assignments, isLoading } = useQuery<Assignment[]>({
    queryKey: ["/api/track/assignments"],
  });

  const form = useForm<z.infer<typeof assignmentFormSchema>>({
    resolver: zodResolver(assignmentFormSchema),
    defaultValues: {
      title: "",
      description: "",
      dueDate: "",
      pointsValue: 20,
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: z.infer<typeof assignmentFormSchema>) =>
      apiRequest("POST", "/api/track/assignments", {
        ...data,
        dueDate: data.dueDate ? new Date(data.dueDate).toISOString() : null,
        track,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/track/assignments"] });
      setIsDialogOpen(false);
      form.reset();
      toast({ title: "Assignment created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create assignment", variant: "destructive" });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Track Assignments</h2>
          <p className="text-sm text-muted-foreground">
            Assignments for {TRACK_LABELS[track as keyof typeof TRACK_LABELS]}
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-track-assignment">
              <Plus className="mr-2 h-4 w-4" />
              Create Assignment
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Assignment for {TRACK_LABELS[track as keyof typeof TRACK_LABELS]}</DialogTitle>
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
                        <Input placeholder="Assignment title" {...field} data-testid="input-track-assignment-title" />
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
                        <Textarea placeholder="Assignment description" {...field} data-testid="input-track-assignment-description" />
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
                          <Input type="datetime-local" {...field} data-testid="input-track-assignment-duedate" />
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
                          <Input type="number" min="0" {...field} data-testid="input-track-assignment-points" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={createMutation.isPending}
                  data-testid="button-submit-track-assignment"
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

function InstructorManagementTab({ track, canAddInstructors }: { track: string; canAddInstructors: boolean }) {
  const { toast } = useToast();
  const [searchEmail, setSearchEmail] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const { data: staffList, isLoading } = useQuery<Array<StaffRole & { userName: string; userEmail: string }>>({
    queryKey: ["/api/track/staff"],
  });

  const { data: searchResults, isLoading: searchLoading } = useQuery<User[]>({
    queryKey: ["/api/staff/search-users", searchEmail],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/staff/search-users?email=${encodeURIComponent(searchEmail)}`);
      return res.json();
    },
    enabled: searchEmail.length >= 2,
  });

  const assignMutation = useMutation({
    mutationFn: (userId: string) =>
      apiRequest("POST", "/api/staff/roles", { userId, role: "instructor", track }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/track/staff"] });
      setIsDialogOpen(false);
      setSelectedUserId("");
      setSearchEmail("");
      toast({ title: "Instructor added successfully" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Failed to add instructor", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const trackStaff = staffList?.filter(s => s.track === track) || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Track Staff</h2>
          <p className="text-sm text-muted-foreground">
            Instructors for {TRACK_LABELS[track as keyof typeof TRACK_LABELS]}
          </p>
        </div>
        {canAddInstructors && (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-instructor">
                <Plus className="mr-2 h-4 w-4" />
                Add Instructor
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Instructor</DialogTitle>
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
                      data-testid="input-search-instructor"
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
                          data-testid={`instructor-option-${user.id}`}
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

                <Button
                  className="w-full"
                  onClick={() => selectedUserId && assignMutation.mutate(selectedUserId)}
                  disabled={!selectedUserId || assignMutation.isPending}
                  data-testid="button-confirm-add-instructor"
                >
                  {assignMutation.isPending ? "Adding..." : "Add Instructor"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Card className="border-0 shadow-sm">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </div>
          ) : trackStaff.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {trackStaff.map((staff) => (
                  <TableRow key={staff.id}>
                    <TableCell className="font-medium">{staff.userName}</TableCell>
                    <TableCell>{staff.userEmail}</TableCell>
                    <TableCell>
                      <Badge className={staff.role === "head_of_track" ? "bg-[#4285F4]" : "bg-[#34A853]"}>
                        {STAFF_ROLE_LABELS[staff.role as keyof typeof STAFF_ROLE_LABELS]}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="py-12 text-center">
              <Users className="mx-auto h-12 w-12 text-muted-foreground/50" />
              <p className="mt-4 text-muted-foreground">No staff members for this track</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function BonusPointsTab({ track }: { track: string }) {
  const { toast } = useToast();
  const [selectedStudent, setSelectedStudent] = useState<string>("");
  const [points, setPoints] = useState<string>("");
  const [reason, setReason] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const { data: students, isLoading } = useQuery<Array<User & { points: number }>>({
    queryKey: ["/api/bonus/students"],
  });

  const addBonusMutation = useMutation({
    mutationFn: (data: { studentUserId: string; points: number; reason: string }) =>
      apiRequest("POST", "/api/bonus/add", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bonus/students"] });
      setSelectedStudent("");
      setPoints("");
      setReason("");
      toast({ title: "Bonus points added successfully" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Failed to add bonus points", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const filteredStudents = students?.filter(student => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    const name = `${student.firstName || ''} ${student.lastName || ''}`.toLowerCase();
    const email = (student.email || '').toLowerCase();
    return name.includes(query) || email.includes(query);
  });

  const handleSubmit = () => {
    const pointsNum = parseInt(points);
    if (!selectedStudent || !pointsNum || pointsNum < 1 || !reason.trim()) {
      toast({ title: "Please fill all fields", variant: "destructive" });
      return;
    }
    addBonusMutation.mutate({ studentUserId: selectedStudent, points: pointsNum, reason: reason.trim() });
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Add Bonus Points</h2>
      <p className="text-muted-foreground">
        Award bonus points to students in your track for exceptional performance.
      </p>

      <Card className="border-0 shadow-sm">
        <CardContent className="p-6 space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Search Student</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-bonus-search"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Select Student</label>
              <select
                className="w-full rounded-md border bg-background px-3 py-2"
                value={selectedStudent}
                onChange={(e) => setSelectedStudent(e.target.value)}
                data-testid="select-bonus-student"
              >
                <option value="">Choose a student...</option>
                {filteredStudents?.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.firstName ? `${student.firstName} ${student.lastName || ''}` : student.email} ({student.points} pts)
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Points to Add</label>
              <Input
                type="number"
                min="1"
                placeholder="Enter points..."
                value={points}
                onChange={(e) => setPoints(e.target.value)}
                data-testid="input-bonus-points"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Reason (Required)</label>
            <Textarea
              placeholder="Explain why you're giving these bonus points..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              data-testid="input-bonus-reason"
            />
          </div>

          <Button
            onClick={handleSubmit}
            disabled={!selectedStudent || !points || !reason.trim() || addBonusMutation.isPending}
            data-testid="button-add-bonus"
          >
            {addBonusMutation.isPending ? "Adding..." : "Add Bonus Points"}
          </Button>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle>Students in {TRACK_LABELS[track as keyof typeof TRACK_LABELS]}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </div>
          ) : filteredStudents && filteredStudents.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Current Points</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStudents.map((student) => (
                  <TableRow key={student.id}>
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
                    <TableCell>{student.points} pts</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="py-12 text-center">
              <Users className="mx-auto h-12 w-12 text-muted-foreground/50" />
              <p className="mt-4 text-muted-foreground">No students in this track</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function HRStudentsTab() {
  const { toast } = useToast();
  const [selectedStudent, setSelectedStudent] = useState<string>("");
  const [newTrack, setNewTrack] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const { data: students, isLoading } = useQuery<Array<User & { points: number; rank: number; track?: string }>>({
    queryKey: ["/api/hr/students"],
  });

  const updateTrackMutation = useMutation({
    mutationFn: (data: { userId: string; track: string }) =>
      apiRequest("PATCH", `/api/hr/students/${data.userId}/track`, { track: data.track }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hr/students"] });
      setSelectedStudent("");
      setNewTrack("");
      toast({ title: "Track updated successfully" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Failed to update track", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const selectedStudentData = students?.find(s => s.id === selectedStudent);
  
  const filteredStudents = students?.filter(student => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    const name = `${student.firstName || ''} ${student.lastName || ''}`.toLowerCase();
    const email = (student.email || '').toLowerCase();
    return name.includes(query) || email.includes(query);
  });

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Change Student Track</h2>
      <p className="text-muted-foreground">
        Select a student and choose their new track. This will update their profile immediately.
      </p>

      <Card className="border-0 shadow-sm">
        <CardContent className="p-6 space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Select Student</label>
              <select
                className="w-full rounded-md border bg-background px-3 py-2"
                value={selectedStudent}
                onChange={(e) => setSelectedStudent(e.target.value)}
                data-testid="select-hr-student"
              >
                <option value="">Choose a student...</option>
                {students?.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.firstName ? `${student.firstName} ${student.lastName || ''}` : student.email}
                  </option>
                ))}
              </select>
              {selectedStudentData && (
                <p className="text-sm text-muted-foreground">
                  Current track: <span className="font-medium text-foreground">{selectedStudentData.track ? TRACK_LABELS[selectedStudentData.track as keyof typeof TRACK_LABELS] || selectedStudentData.track : "Not assigned"}</span>
                </p>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">New Track</label>
              <Select value={newTrack} onValueChange={setNewTrack}>
                <SelectTrigger data-testid="select-hr-new-track">
                  <SelectValue placeholder="Choose new track..." />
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
          </div>
          <Button
            onClick={() => selectedStudent && newTrack && updateTrackMutation.mutate({ userId: selectedStudent, track: newTrack })}
            disabled={!selectedStudent || !newTrack || updateTrackMutation.isPending}
            data-testid="button-update-student-track"
          >
            {updateTrackMutation.isPending ? "Updating..." : "Update Track"}
          </Button>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <CardTitle>All Students</CardTitle>
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              data-testid="input-hr-search"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </div>
          ) : filteredStudents && filteredStudents.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Track</TableHead>
                  <TableHead>Points</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStudents.map((student) => (
                  <TableRow key={student.id}>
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
                      {student.track ? (
                        <Badge variant="secondary">{TRACK_LABELS[student.track as keyof typeof TRACK_LABELS] || student.track}</Badge>
                      ) : (
                        <span className="text-muted-foreground">Not assigned</span>
                      )}
                    </TableCell>
                    <TableCell>{student.points} pts</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="py-12 text-center">
              <Users className="mx-auto h-12 w-12 text-muted-foreground/50" />
              <p className="mt-4 text-muted-foreground">{searchQuery ? "No students match your search" : "No students yet"}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function StaffPanelPage() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();

  const { data: roleData, isLoading: roleLoading } = useQuery<{ role: StaffRole | null }>({
    queryKey: ["/api/auth/role"],
  });

  const userName = user?.firstName
    ? `${user.firstName}${user.lastName ? ` ${user.lastName}` : ""}`
    : user?.email || "Staff";

  if (roleLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <Skeleton className="h-12 w-12 rounded-full mx-auto" />
          <Skeleton className="h-4 w-32 mx-auto" />
        </div>
      </div>
    );
  }

  const staffRole = roleData?.role;

  if (!staffRole) {
    return <Redirect to="/" />;
  }

  const isLeader = staffRole.role === "leader";
  const isHeadOfTrack = staffRole.role === "head_of_track";
  const isInstructor = staffRole.role === "instructor";
  const isHR = staffRole.role === "hr";
  const hasTrack = staffRole.track;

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
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <GDGLogo className="h-9 w-9" />
              <div className="flex flex-col">
                <span className="text-lg font-semibold leading-tight">Staff Panel</span>
                <span className="text-xs text-muted-foreground leading-tight">GDG on Campus BNU</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge className={getRoleBadgeColor(staffRole.role)}>
                {STAFF_ROLE_LABELS[staffRole.role as keyof typeof STAFF_ROLE_LABELS]}
              </Badge>
              {hasTrack && (
                <Badge variant="outline">
                  {TRACK_LABELS[staffRole.track as keyof typeof TRACK_LABELS]}
                </Badge>
              )}
              <ThemeToggle />
              <Link href="/">
                <Button variant="ghost" size="icon" data-testid="link-dashboard">
                  <LayoutDashboard className="h-5 w-5" />
                </Button>
              </Link>
              {isLeader && (
                <Link href="/admin">
                  <Button variant="ghost" size="icon" data-testid="link-admin">
                    <Shield className="h-5 w-5" />
                  </Button>
                </Link>
              )}
              <div className="flex items-center gap-2">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user?.profileImageUrl || undefined} />
                  <AvatarFallback>{userName.charAt(0)}</AvatarFallback>
                </Avatar>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => logout()}
                data-testid="button-logout-staff"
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
            {isLeader ? "Leader Dashboard" : 
             isHeadOfTrack ? "Head of Track Dashboard" : 
             isInstructor ? "Instructor Dashboard" : 
             "HR Dashboard"}
          </h1>
          <p className="mt-1 text-muted-foreground">
            {isLeader && "Full access to all GDG management features"}
            {isHeadOfTrack && `Manage ${TRACK_LABELS[staffRole.track as keyof typeof TRACK_LABELS]} track`}
            {isInstructor && `Instructor for ${TRACK_LABELS[staffRole.track as keyof typeof TRACK_LABELS]}`}
            {isHR && "Manage student track assignments"}
          </p>
        </div>

        {isLeader && (
          <Card className="mb-6 border-l-4 border-l-[#EA4335]">
            <CardContent className="py-4">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-[#EA4335]" />
                <span>As a Leader, you have full admin access.</span>
                <Link href="/admin">
                  <Button variant="ghost" className="text-[#4285F4] underline" data-testid="link-full-admin">
                    Go to Full Admin Panel
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        {(isHeadOfTrack || isInstructor) && hasTrack && (
          <Tabs defaultValue="attendance" className="space-y-6">
            <TabsList className="grid w-full grid-cols-5 lg:w-auto lg:inline-grid gap-1">
              <TabsTrigger value="attendance" className="gap-2" data-testid="tab-attendance">
                <QrCode className="h-4 w-4" />
                <span className="hidden sm:inline">Attendance</span>
              </TabsTrigger>
              <TabsTrigger value="sessions" className="gap-2" data-testid="tab-track-sessions">
                <Calendar className="h-4 w-4" />
                <span className="hidden sm:inline">Sessions</span>
              </TabsTrigger>
              <TabsTrigger value="assignments" className="gap-2" data-testid="tab-track-assignments">
                <FileText className="h-4 w-4" />
                <span className="hidden sm:inline">Assignments</span>
              </TabsTrigger>
              {isHeadOfTrack && (
                <TabsTrigger value="bonus" className="gap-2" data-testid="tab-bonus-points">
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline">Bonus</span>
                </TabsTrigger>
              )}
              {isHeadOfTrack && (
                <TabsTrigger value="staff" className="gap-2" data-testid="tab-track-staff">
                  <Users className="h-4 w-4" />
                  <span className="hidden sm:inline">Instructors</span>
                </TabsTrigger>
              )}
            </TabsList>

            <TabsContent value="attendance">
              <StaffAttendanceTab track={staffRole.track!} />
            </TabsContent>
            <TabsContent value="sessions">
              <TrackSessionsTab track={staffRole.track!} />
            </TabsContent>
            <TabsContent value="assignments">
              <TrackAssignmentsTab track={staffRole.track!} />
            </TabsContent>
            {isHeadOfTrack && (
              <TabsContent value="bonus">
                <BonusPointsTab track={staffRole.track!} />
              </TabsContent>
            )}
            {isHeadOfTrack && (
              <TabsContent value="staff">
                <InstructorManagementTab track={staffRole.track!} canAddInstructors={true} />
              </TabsContent>
            )}
          </Tabs>
        )}

        {isHR && <HRStudentsTab />}
      </main>
    </div>
  );
}
