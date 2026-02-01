import type { Express, RequestHandler } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupSupabaseAuth, isAuthenticated } from "./supabaseAuth";
import { insertSessionSchema, insertAssignmentSchema, insertSubmissionSchema, insertPartnerAdSchema, insertHighlightSchema, insertAnnouncementSchema, TRACKS, INSTITUTIONS, onboardingSchema, STAFF_ROLES, HIGHLIGHT_TYPES } from "@shared/schema";
import { z } from "zod";

// Validation schemas
const updateTrackSchema = z.object({
  track: z.enum(TRACKS),
});

const qrCheckinSchema = z.object({
  qrCode: z.string().min(1, "QR code is required"),
  sessionId: z.string().min(1, "Session ID is required"),
});

const manualCheckinSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  sessionId: z.string().min(1, "Session ID is required"),
});

const assignRoleSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  role: z.enum(STAFF_ROLES),
  track: z.string().optional(),
});

const generateOnlineCodeSchema = z.object({
  sessionId: z.string().min(1, "Session ID is required"),
  expiryMinutes: z.number().min(5).max(180).default(30),
});

const onlineCheckinSchema = z.object({
  code: z.string().min(1, "Code is required"),
});

// Helper to get user role and permissions
async function getUserRole(userId: string) {
  const staffRole = await storage.getStaffRole(userId);
  return staffRole;
}

// Check if user has a specific role or higher
function hasPermission(role: string | null, allowedRoles: string[]): boolean {
  if (!role) return false;
  return allowedRoles.includes(role);
}

// Role-based authorization middleware
const requireRole = (...allowedRoles: string[]): RequestHandler => {
  return async (req: any, res, next) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const staffRole = await getUserRole(userId);
      if (!staffRole || !hasPermission(staffRole.role, allowedRoles)) {
        return res.status(403).json({ message: "Access denied. Insufficient permissions." });
      }
      
      // Attach role info to request for use in handlers
      (req as any).staffRole = staffRole;
      next();
    } catch (error) {
      console.error("Error checking role:", error);
      res.status(500).json({ message: "Authorization check failed" });
    }
  };
};

// Check if user can manage a specific track
const requireTrackAccess = (allowedRoles: string[]): RequestHandler => {
  return async (req: any, res, next) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const staffRole = await getUserRole(userId);
      if (!staffRole || !hasPermission(staffRole.role, allowedRoles)) {
        return res.status(403).json({ message: "Access denied. Insufficient permissions." });
      }
      
      // Leaders have access to all tracks
      if (staffRole.role === "leader") {
        (req as any).staffRole = staffRole;
        return next();
      }
      
      // Head of track and instructors only access their assigned track
      const track = req.body.track || req.query.track;
      if (staffRole.track && track && staffRole.track !== track) {
        return res.status(403).json({ message: "Access denied. You can only manage your assigned track." });
      }
      
      (req as any).staffRole = staffRole;
      next();
    } catch (error) {
      console.error("Error checking track access:", error);
      res.status(500).json({ message: "Authorization check failed" });
    }
  };
};

// Admin middleware - requires leader role or legacy admin OR any staff role for check-in actions
const isAdmin: RequestHandler = async (req: any, res, next) => {
  try {
    const userId = req.user?.claims?.sub;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    // Check new role system - any staff role can perform check-ins
    const staffRole = await getUserRole(userId);
    if (staffRole) {
      (req as any).staffRole = staffRole;
      return next();
    }
    
    // Fall back to legacy admin check
    const admin = await storage.isAdmin(userId);
    if (admin) {
      return next();
    }
    
    return res.status(403).json({ message: "Access denied. Staff privileges required." });
  } catch (error) {
    console.error("Error checking admin status:", error);
    res.status(500).json({ message: "Authorization check failed" });
  }
};

// Leader-only middleware for full admin access
const isLeader: RequestHandler = async (req: any, res, next) => {
  try {
    const userId = req.user?.claims?.sub;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    const staffRole = await getUserRole(userId);
    if (staffRole && staffRole.role === "leader") {
      (req as any).staffRole = staffRole;
      return next();
    }
    
    // Fall back to legacy admin check
    const admin = await storage.isAdmin(userId);
    if (admin) {
      return next();
    }
    
    return res.status(403).json({ message: "Access denied. Leader privileges required." });
  } catch (error) {
    console.error("Error checking leader status:", error);
    res.status(500).json({ message: "Authorization check failed" });
  }
};

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup Supabase authentication
  setupSupabaseAuth(app);

  // Helper to get user ID from request
  const getUserId = (req: any): string => req.user?.claims?.sub;

  // ============= Student Routes =============

  // Get user stats
  app.get("/api/stats", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      await storage.initUserPoints(userId);
      const points = await storage.getUserPoints(userId);
      const { rank, total } = await storage.getUserRank(userId);
      res.json({ points, rank, totalStudents: total });
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // Get sessions with attendance status (filtered by student's track)
  app.get("/api/sessions", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      const profile = await storage.getStudentProfile(userId);
      
      // Get sessions filtered by student's track if onboarded
      let sessions;
      if (profile?.isOnboarded && profile.track) {
        sessions = await storage.getSessionsByTrack(profile.track);
      } else {
        sessions = await storage.getSessions();
      }
      
      const userAttendance = await storage.getAttendance(userId);
      const attended = userAttendance.map((a) => a.sessionId);
      res.json({ sessions, attended });
    } catch (error) {
      console.error("Error fetching sessions:", error);
      res.status(500).json({ message: "Failed to fetch sessions" });
    }
  });

  // NOTE: Self check-in removed - only admins can check in students via QR scan
  // The /api/admin/qr-checkin endpoint handles attendance marking

  // Get assignments with submission status (filtered by student's track)
  app.get("/api/assignments", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      const profile = await storage.getStudentProfile(userId);
      
      // Get assignments filtered by student's track if onboarded
      let assignments;
      if (profile?.isOnboarded && profile.track) {
        assignments = await storage.getAssignmentsByTrack(profile.track);
      } else {
        assignments = await storage.getAssignments();
      }
      
      const userSubmissions = await storage.getSubmissionsByUser(userId);
      const submissions: Record<string, string> = {};
      const submissionFeedback: Record<string, string> = {};
      userSubmissions.forEach((s) => {
        submissions[s.assignmentId] = s.status || "pending";
        if (s.feedback) {
          submissionFeedback[s.assignmentId] = s.feedback;
        }
      });
      res.json({ assignments, submissions, submissionFeedback });
    } catch (error) {
      console.error("Error fetching assignments:", error);
      res.status(500).json({ message: "Failed to fetch assignments" });
    }
  });

  // Submit assignment (supports resubmission for rejected assignments)
  app.post("/api/assignments/:id/submit", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      const assignmentId = req.params.id;
      
      const assignment = await storage.getAssignment(assignmentId);
      if (!assignment) {
        return res.status(404).json({ message: "Assignment not found" });
      }

      // Check for existing submission
      const existingSubmission = await storage.getExistingSubmission(userId, assignmentId);
      
      if (existingSubmission) {
        // Allow resubmission only if rejected
        if (existingSubmission.status === "rejected") {
          const updated = await storage.updateSubmission(existingSubmission.id, {
            submissionUrl: req.body.submissionUrl,
            submissionType: req.body.submissionType,
          });
          return res.json(updated);
        } else if (existingSubmission.status === "pending") {
          return res.status(400).json({ message: "You have a pending submission for this assignment" });
        } else if (existingSubmission.status === "approved") {
          return res.status(400).json({ message: "Your submission has already been approved" });
        }
      }
      
      // Validate submission data for new submission
      const submissionData = insertSubmissionSchema.parse({
        userId,
        assignmentId,
        submissionUrl: req.body.submissionUrl,
        submissionType: req.body.submissionType,
      });

      const submission = await storage.createSubmission(submissionData);

      res.json(submission);
    } catch (error) {
      console.error("Error submitting assignment:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid submission data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to submit assignment" });
    }
  });
  
  // Check if current user is admin (leader role)
  app.get("/api/auth/admin", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      
      // Check if user is a leader in the new role system
      const staffRole = await getUserRole(userId);
      if (staffRole && staffRole.role === "leader") {
        return res.json({ isAdmin: true });
      }
      
      // Fall back to legacy admin check
      const isAdminUser = await storage.isAdmin(userId);
      res.json({ isAdmin: isAdminUser });
    } catch (error) {
      console.error("Error checking admin status:", error);
      res.status(500).json({ message: "Failed to check admin status" });
    }
  });

  // Get leaderboard
  app.get("/api/leaderboard", isAuthenticated, async (req, res) => {
    try {
      const leaderboard = await storage.getLeaderboard();
      res.json(leaderboard);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      res.status(500).json({ message: "Failed to fetch leaderboard" });
    }
  });

  // ============= Admin Routes =============

  // Get all sessions (leader only)
  app.get("/api/admin/sessions", isAuthenticated, isLeader, async (req, res) => {
    try {
      const sessions = await storage.getSessions();
      res.json(sessions);
    } catch (error) {
      console.error("Error fetching sessions:", error);
      res.status(500).json({ message: "Failed to fetch sessions" });
    }
  });

  // Create session (leader only)
  app.post("/api/admin/sessions", isAuthenticated, isLeader, async (req, res) => {
    try {
      const data = insertSessionSchema.parse(req.body);
      
      // If online session, auto-generate code
      let sessionData: any = { ...data };
      if (data.sessionType === "online") {
        const code = Math.random().toString(36).substring(2, 8).toUpperCase();
        const expiryMinutes = (req.body.codeExpiryMinutes as number) || 30;
        const expiry = new Date(Date.now() + expiryMinutes * 60 * 1000);
        sessionData.onlineCode = code;
        sessionData.onlineCodeExpiry = expiry;
      }
      
      const session = await storage.createSession(sessionData);
      res.json(session);
    } catch (error) {
      console.error("Error creating session:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid session data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create session" });
    }
  });

  // Delete session (leader only)
  app.delete("/api/admin/sessions/:id", isAuthenticated, isLeader, async (req, res) => {
    try {
      await storage.deleteSession(req.params.id);
      res.json({ message: "Session deleted" });
    } catch (error) {
      console.error("Error deleting session:", error);
      res.status(500).json({ message: "Failed to delete session" });
    }
  });

  // Get all assignments (leader only)
  app.get("/api/admin/assignments", isAuthenticated, isLeader, async (req, res) => {
    try {
      const assignments = await storage.getAssignments();
      res.json(assignments);
    } catch (error) {
      console.error("Error fetching assignments:", error);
      res.status(500).json({ message: "Failed to fetch assignments" });
    }
  });

  // Create assignment (leader only)
  app.post("/api/admin/assignments", isAuthenticated, isLeader, async (req, res) => {
    try {
      const data = insertAssignmentSchema.parse(req.body);
      const assignment = await storage.createAssignment(data);
      res.json(assignment);
    } catch (error) {
      console.error("Error creating assignment:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid assignment data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create assignment" });
    }
  });

  // Delete assignment (leader only)
  app.delete("/api/admin/assignments/:id", isAuthenticated, isLeader, async (req, res) => {
    try {
      await storage.deleteAssignment(req.params.id);
      res.json({ message: "Assignment deleted" });
    } catch (error) {
      console.error("Error deleting assignment:", error);
      res.status(500).json({ message: "Failed to delete assignment" });
    }
  });

  // Get all submissions (leader only)
  app.get("/api/admin/submissions", isAuthenticated, isLeader, async (req, res) => {
    try {
      const submissions = await storage.getSubmissions();
      res.json(submissions);
    } catch (error) {
      console.error("Error fetching submissions:", error);
      res.status(500).json({ message: "Failed to fetch submissions" });
    }
  });

  // Review submission (leader and staff)
  app.patch("/api/admin/submissions/:id", isAuthenticated, requireRole("leader", "head_of_track", "instructor"), async (req, res) => {
    try {
      const { status, feedback } = req.body;
      
      // Require feedback/reason when rejecting
      if (status === "rejected" && (!feedback || feedback.trim() === "")) {
        return res.status(400).json({ message: "Rejection reason is required" });
      }
      
      const submission = await storage.reviewSubmission(req.params.id, status, feedback);
      
      // Add points if approved
      if (status === "approved") {
        const assignment = await storage.getAssignment(submission.assignmentId);
        if (assignment) {
          await storage.addPoints(submission.userId, assignment.pointsValue || 20, "submission");
        }
      }
      
      res.json(submission);
    } catch (error) {
      console.error("Error reviewing submission:", error);
      res.status(500).json({ message: "Failed to review submission" });
    }
  });

  // Get all students (leader only)
  app.get("/api/admin/students", isAuthenticated, isLeader, async (req, res) => {
    try {
      const students = await storage.getAllStudents();
      res.json(students);
    } catch (error) {
      console.error("Error fetching students:", error);
      res.status(500).json({ message: "Failed to fetch students" });
    }
  });

  // ============= Student Profile Routes =============

  // Get or create student profile
  app.get("/api/profile", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      let profile = await storage.getStudentProfile(userId);
      
      if (!profile) {
        // Generate unique QR code for the student
        const qrCode = `GDG-BNU-${userId}-${Date.now().toString(36)}`;
        profile = await storage.createStudentProfile({
          userId,
          qrCode,
          track: null,
          studentId: null,
        });
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error fetching profile:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  // Complete student onboarding (first-time setup with track - cannot be changed after)
  app.post("/api/profile/onboarding", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      
      // Check if already onboarded
      let profile = await storage.getStudentProfile(userId);
      if (profile?.isOnboarded) {
        return res.status(400).json({ message: "Already onboarded. Contact admin to change your track." });
      }
      
      // Validate onboarding data
      const data = onboardingSchema.parse(req.body);
      
      // Create profile if doesn't exist
      if (!profile) {
        const qrCode = `GDG-BNU-${userId}-${Date.now().toString(36)}`;
        profile = await storage.createStudentProfile({
          userId,
          qrCode,
          track: null,
          studentId: null,
        });
      }
      
      // Complete onboarding
      profile = await storage.completeOnboarding(userId, data);
      
      res.json(profile);
    } catch (error) {
      console.error("Error completing onboarding:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to complete onboarding" });
    }
  });

  // Admin: Update student track (leader only, HR uses different endpoint)
  app.patch("/api/admin/students/:userId/track", isAuthenticated, isLeader, async (req, res) => {
    try {
      const { userId } = req.params;
      
      // Validate track input
      const { track } = updateTrackSchema.parse(req.body);
      
      // Update student's track
      const profile = await storage.updateStudentTrack(userId, track);
      if (!profile) {
        return res.status(404).json({ message: "Student profile not found" });
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error updating track:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid track", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update track" });
    }
  });

  // ============= QR Check-in Routes (Admin/Staff) =============

  // Check in student via QR code (admin/staff scans student's QR)
  app.post("/api/admin/qr-checkin", isAuthenticated, requireRole("leader", "head_of_track", "instructor"), async (req: any, res) => {
    try {
      const staffRole = req.staffRole;
      
      // Validate input
      const { qrCode, sessionId } = qrCheckinSchema.parse(req.body);

      // Find student by QR code
      const profile = await storage.getStudentProfileByQrCode(qrCode);
      if (!profile) {
        return res.status(404).json({ message: "Student not found. Please check the QR code." });
      }

      // Check if session exists and is active
      const session = await storage.getSession(sessionId);
      if (!session) {
        return res.status(404).json({ message: "Session not found. Please select a valid session." });
      }
      
      // For non-leaders, verify the session is in their track
      if (staffRole.role !== "leader" && session.track !== staffRole.track) {
        return res.status(403).json({ message: "You can only check in students for sessions in your track." });
      }
      if (!session.isActive) {
        return res.status(400).json({ message: "Session is not active" });
      }

      // Check if already attended (duplicate check)
      const hasAttended = await storage.hasAttended(profile.userId, sessionId);
      if (hasAttended) {
        return res.status(400).json({ message: "Student already checked in for this session" });
      }

      // Check in the student
      await storage.checkIn({ userId: profile.userId, sessionId });
      await storage.addPoints(profile.userId, session.pointsValue || 10, "attendance");

      res.json({ 
        message: "Student checked in successfully",
        userId: profile.userId,
        studentName: `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || 'Unknown',
        points: session.pointsValue || 10
      });
    } catch (error) {
      console.error("Error with QR check-in:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid check-in data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to check in student" });
    }
  });

  // Manual check-in (for when QR fails)
  app.post("/api/admin/manual-checkin", isAuthenticated, requireRole("leader", "head_of_track", "instructor"), async (req: any, res) => {
    try {
      const staffRole = req.staffRole;
      const { userId, sessionId } = manualCheckinSchema.parse(req.body);

      // Check if session exists and is active
      const session = await storage.getSession(sessionId);
      if (!session) {
        return res.status(404).json({ message: "Session not found. Please select a valid session." });
      }
      
      // For non-leaders, verify the session is in their track
      if (staffRole.role !== "leader" && session.track !== staffRole.track) {
        return res.status(403).json({ message: "You can only check in students for sessions in your track." });
      }
      
      if (!session.isActive) {
        return res.status(400).json({ message: "This session is not active. Please activate it first." });
      }

      // Check if already attended (duplicate check)
      const hasAttended = await storage.hasAttended(userId, sessionId);
      if (hasAttended) {
        return res.status(400).json({ message: "This student has already been checked in for this session." });
      }

      // Check in the student
      await storage.checkIn({ userId, sessionId });
      await storage.addPoints(userId, session.pointsValue || 10, "attendance");

      res.json({ 
        message: "Student checked in manually",
        userId,
        points: session.pointsValue || 10
      });
    } catch (error) {
      console.error("Error with manual check-in:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid check-in data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to check in student" });
    }
  });

  // ============= Staff Role Management (Leader Only) =============

  // Get current user's role
  app.get("/api/auth/role", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      const staffRole = await storage.getStaffRole(userId);
      res.json({ role: staffRole });
    } catch (error) {
      console.error("Error fetching role:", error);
      res.status(500).json({ message: "Failed to fetch role" });
    }
  });

  // Get all staff roles (Leader only)
  app.get("/api/staff/roles", isAuthenticated, requireRole("leader"), async (req, res) => {
    try {
      const roles = await storage.getAllStaffRoles();
      res.json(roles);
    } catch (error) {
      console.error("Error fetching staff roles:", error);
      res.status(500).json({ message: "Failed to fetch staff roles" });
    }
  });

  // Role hierarchy (higher number = higher rank)
  const ROLE_HIERARCHY: Record<string, number> = {
    "leader": 100,
    "head_of_track": 50,
    "instructor": 25,
    "hr": 25,
  };

  // Assign staff role (Leader can assign any role, Head of Track can assign instructors)
  app.post("/api/staff/roles", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const currentRole = await getUserRole(userId);
      
      // Validate input
      const data = assignRoleSchema.parse(req.body);
      
      // Authorization checks
      if (!currentRole) {
        return res.status(403).json({ message: "Access denied. No staff role." });
      }

      // Check if target user already has a role
      const targetExistingRole = await getUserRole(data.userId);
      
      // Prevent modifying users with equal or higher roles (except leaders can modify anyone)
      if (targetExistingRole && currentRole.role !== "leader") {
        const currentRank = ROLE_HIERARCHY[currentRole.role] || 0;
        const targetRank = ROLE_HIERARCHY[targetExistingRole.role] || 0;
        
        if (targetRank >= currentRank) {
          return res.status(403).json({ 
            message: "You cannot modify a user with equal or higher role than yours" 
          });
        }
      }
      
      // Leaders can assign any role
      if (currentRole.role === "leader") {
        // Validate that head_of_track and instructor roles have a track
        if ((data.role === "head_of_track" || data.role === "instructor") && !data.track) {
          return res.status(400).json({ message: "Track is required for this role" });
        }
        
        const role = await storage.assignStaffRole({
          userId: data.userId,
          role: data.role,
          track: data.track || null,
          assignedBy: userId,
        });
        return res.json(role);
      }
      
      // Head of track can only assign instructors to their own track
      if (currentRole.role === "head_of_track") {
        if (data.role !== "instructor") {
          return res.status(403).json({ message: "Head of track can only assign instructor role" });
        }
        if (!currentRole.track) {
          return res.status(400).json({ message: "Your role has no assigned track" });
        }
        
        const role = await storage.assignStaffRole({
          userId: data.userId,
          role: "instructor",
          track: currentRole.track,
          assignedBy: userId,
        });
        return res.json(role);
      }
      
      return res.status(403).json({ message: "You cannot assign roles" });
    } catch (error) {
      console.error("Error assigning role:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid role data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to assign role" });
    }
  });

  // Remove staff role (Leader only)
  app.delete("/api/staff/roles/:userId", isAuthenticated, requireRole("leader"), async (req, res) => {
    try {
      await storage.removeStaffRole(req.params.userId);
      res.json({ message: "Role removed successfully" });
    } catch (error) {
      console.error("Error removing role:", error);
      res.status(500).json({ message: "Failed to remove role" });
    }
  });

  // Search users by email (for assigning roles)
  app.get("/api/staff/search-users", isAuthenticated, requireRole("leader", "head_of_track"), async (req, res) => {
    try {
      const email = req.query.email as string;
      if (!email || email.length < 2) {
        return res.json([]);
      }
      const users = await storage.searchUsersByEmail(email);
      res.json(users);
    } catch (error) {
      console.error("Error searching users:", error);
      res.status(500).json({ message: "Failed to search users" });
    }
  });

  // ============= HR Routes (Change Student Track) =============

  // HR: Get all students (for HR and Leader)
  app.get("/api/hr/students", isAuthenticated, requireRole("leader", "hr"), async (req, res) => {
    try {
      const students = await storage.getAllStudents();
      res.json(students);
    } catch (error) {
      console.error("Error fetching students:", error);
      res.status(500).json({ message: "Failed to fetch students" });
    }
  });

  // HR: Update student track
  app.patch("/api/hr/students/:userId/track", isAuthenticated, requireRole("leader", "hr"), async (req, res) => {
    try {
      const { userId } = req.params;
      const { track } = updateTrackSchema.parse(req.body);
      
      const profile = await storage.updateStudentTrack(userId, track);
      if (!profile) {
        return res.status(404).json({ message: "Student profile not found" });
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error updating track:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid track", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update track" });
    }
  });

  // ============= Bonus Points Routes (Head of Track) =============

  // Get students in head's track (for bonus points)
  app.get("/api/bonus/students", isAuthenticated, requireRole("leader", "head_of_track"), async (req: any, res) => {
    try {
      const staffRole = req.staffRole;
      
      // Leaders must specify a track
      if (staffRole.role === "leader") {
        const track = req.query.track as string;
        if (!track) {
          return res.status(400).json({ message: "Track is required" });
        }
        const students = await storage.getStudentsByTrack(track);
        return res.json(students);
      }
      
      // Head of track can only see their track
      if (!staffRole.track) {
        return res.status(400).json({ message: "No track assigned" });
      }
      
      const students = await storage.getStudentsByTrack(staffRole.track);
      res.json(students);
    } catch (error) {
      console.error("Error fetching students for bonus:", error);
      res.status(500).json({ message: "Failed to fetch students" });
    }
  });

  // Add bonus points (Head of Track only)
  app.post("/api/bonus/add", isAuthenticated, requireRole("leader", "head_of_track"), async (req: any, res) => {
    try {
      const staffRole = req.staffRole;
      const userId = getUserId(req);
      const { studentUserId, points, reason } = req.body;
      
      // Validate input
      if (!studentUserId || !points || !reason || reason.trim() === "") {
        return res.status(400).json({ message: "Student, points, and reason are required" });
      }
      
      if (points < 1) {
        return res.status(400).json({ message: "Points must be at least 1" });
      }
      
      // Get student's track
      const studentProfile = await storage.getStudentProfile(studentUserId);
      if (!studentProfile) {
        return res.status(404).json({ message: "Student profile not found" });
      }
      
      // For head of track, verify student is in their track
      if (staffRole.role === "head_of_track" && staffRole.track !== studentProfile.track) {
        return res.status(403).json({ message: "You can only give bonus points to students in your track" });
      }
      
      // Add bonus points to user
      await storage.addPoints(studentUserId, points, "bonus");
      
      // Log the bonus
      const log = await storage.addBonusPoints({
        studentUserId,
        givenByUserId: userId,
        points,
        reason: reason.trim(),
        track: studentProfile.track || "",
      });
      
      res.json(log);
    } catch (error: any) {
      console.error("Error adding bonus points:", error?.message || error);
      console.error("Full error:", JSON.stringify(error, null, 2));
      res.status(500).json({ message: "Failed to add bonus points", error: error?.message });
    }
  });

  // Get bonus points log (Leader only)
  app.get("/api/bonus/log", isAuthenticated, requireRole("leader"), async (req, res) => {
    try {
      const log = await storage.getBonusPointsLog();
      res.json(log);
    } catch (error) {
      console.error("Error fetching bonus log:", error);
      res.status(500).json({ message: "Failed to fetch bonus log" });
    }
  });

  // ============= Track-Specific Routes (Head of Track / Instructor) =============

  // Get sessions for staff's assigned track
  app.get("/api/track/sessions", isAuthenticated, requireRole("leader", "head_of_track", "instructor"), async (req: any, res) => {
    try {
      const staffRole = req.staffRole;
      
      // Leaders see all
      if (staffRole.role === "leader") {
        const sessions = await storage.getSessions();
        return res.json(sessions);
      }
      
      // Track staff only see their track
      if (!staffRole.track) {
        return res.status(400).json({ message: "No track assigned" });
      }
      
      const sessions = await storage.getSessionsByTrack(staffRole.track);
      res.json(sessions);
    } catch (error) {
      console.error("Error fetching track sessions:", error);
      res.status(500).json({ message: "Failed to fetch sessions" });
    }
  });

  // Create session for track (Head of Track / Instructor)
  app.post("/api/track/sessions", isAuthenticated, requireRole("leader", "head_of_track", "instructor"), async (req: any, res) => {
    try {
      const staffRole = req.staffRole;
      let sessionData = { ...req.body };
      
      // For track staff, force their track
      if (staffRole.role !== "leader" && staffRole.track) {
        sessionData.track = staffRole.track;
      }
      
      const data = insertSessionSchema.parse(sessionData);
      
      // If online session, auto-generate code
      let finalSessionData: any = { ...data };
      if (data.sessionType === "online") {
        const code = Math.random().toString(36).substring(2, 8).toUpperCase();
        const expiryMinutes = (req.body.codeExpiryMinutes as number) || 30;
        const expiry = new Date(Date.now() + expiryMinutes * 60 * 1000);
        finalSessionData.onlineCode = code;
        finalSessionData.onlineCodeExpiry = expiry;
      }
      
      const session = await storage.createSession(finalSessionData);
      res.json(session);
    } catch (error) {
      console.error("Error creating session:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid session data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create session" });
    }
  });

  // Get assignments for staff's assigned track
  app.get("/api/track/assignments", isAuthenticated, requireRole("leader", "head_of_track", "instructor"), async (req: any, res) => {
    try {
      const staffRole = req.staffRole;
      
      // Leaders see all
      if (staffRole.role === "leader") {
        const assignments = await storage.getAssignments();
        return res.json(assignments);
      }
      
      // Track staff only see their track
      if (!staffRole.track) {
        return res.status(400).json({ message: "No track assigned" });
      }
      
      const assignments = await storage.getAssignmentsByTrack(staffRole.track);
      res.json(assignments);
    } catch (error) {
      console.error("Error fetching track assignments:", error);
      res.status(500).json({ message: "Failed to fetch assignments" });
    }
  });

  // Create assignment for track (Head of Track / Instructor)
  app.post("/api/track/assignments", isAuthenticated, requireRole("leader", "head_of_track", "instructor"), async (req: any, res) => {
    try {
      const staffRole = req.staffRole;
      let assignmentData = { ...req.body };
      
      // For track staff, force their track
      if (staffRole.role !== "leader" && staffRole.track) {
        assignmentData.track = staffRole.track;
      }
      
      const data = insertAssignmentSchema.parse(assignmentData);
      const assignment = await storage.createAssignment(data);
      res.json(assignment);
    } catch (error) {
      console.error("Error creating assignment:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid assignment data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create assignment" });
    }
  });

  // Get staff for a track (Head of Track)
  app.get("/api/track/staff", isAuthenticated, requireRole("leader", "head_of_track"), async (req: any, res) => {
    try {
      const staffRole = req.staffRole;
      
      if (staffRole.role === "leader") {
        const staff = await storage.getAllStaffRoles();
        return res.json(staff);
      }
      
      if (!staffRole.track) {
        return res.status(400).json({ message: "No track assigned" });
      }
      
      const staff = await storage.getStaffByTrack(staffRole.track);
      res.json(staff);
    } catch (error) {
      console.error("Error fetching track staff:", error);
      res.status(500).json({ message: "Failed to fetch staff" });
    }
  });

  // ============= Dashboard Stats (Leader Only) =============

  app.get("/api/admin/stats", isAuthenticated, isLeader, async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ message: "Failed to fetch statistics" });
    }
  });

  // ============= Online Attendance Routes =============

  // Generate online attendance code for a session (admin/leader)
  app.post("/api/admin/sessions/:id/online-code", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { id } = req.params;
      const { expiryMinutes } = generateOnlineCodeSchema.parse({ 
        sessionId: id, 
        expiryMinutes: req.body.expiryMinutes || 30 
      });
      
      const session = await storage.generateOnlineCode(id, expiryMinutes);
      res.json({ 
        code: session.onlineCode,
        expiry: session.onlineCodeExpiry,
        session 
      });
    } catch (error) {
      console.error("Error generating online code:", error);
      res.status(500).json({ message: "Failed to generate online attendance code" });
    }
  });

  // Student checks in using online code
  app.post("/api/attendance/online-checkin", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      const { code } = onlineCheckinSchema.parse(req.body);
      
      // Find session by code
      const session = await storage.getSessionByOnlineCode(code);
      if (!session) {
        return res.status(404).json({ message: "Invalid attendance code" });
      }
      
      // Check if code is expired
      if (session.onlineCodeExpiry && new Date() > new Date(session.onlineCodeExpiry)) {
        return res.status(400).json({ message: "Attendance code has expired" });
      }
      
      // Check if student's track matches session track
      const studentProfile = await storage.getStudentProfile(userId);
      if (session.track && studentProfile?.track && session.track !== studentProfile.track) {
        return res.status(400).json({ message: `This session is for ${session.track} track only. Your track is ${studentProfile.track}.` });
      }
      
      // Check if already attended
      const hasAttended = await storage.hasAttended(userId, session.id);
      if (hasAttended) {
        return res.status(400).json({ message: "You have already checked in to this session" });
      }
      
      // Record attendance
      const attendanceRecord = await storage.checkIn({ userId, sessionId: session.id });
      
      // Add points
      await storage.addPoints(userId, session.pointsValue || 10, "attendance");
      
      res.json({ 
        message: "Successfully checked in!",
        session: session.title,
        points: session.pointsValue || 10,
        attendance: attendanceRecord
      });
    } catch (error) {
      console.error("Error with online check-in:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid code format", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to check in" });
    }
  });

  // ============= Partner Ads Routes (Leader Only) =============

  // Get all partner ads (public)
  app.get("/api/partner-ads", async (req, res) => {
    try {
      const ads = await storage.getActivePartnerAds();
      res.json(ads);
    } catch (error) {
      console.error("Error fetching partner ads:", error);
      res.status(500).json({ message: "Failed to fetch partner ads" });
    }
  });

  // Get all partner ads including inactive (leader only)
  app.get("/api/admin/partner-ads", isAuthenticated, isLeader, async (req, res) => {
    try {
      const ads = await storage.getPartnerAds();
      res.json(ads);
    } catch (error) {
      console.error("Error fetching partner ads:", error);
      res.status(500).json({ message: "Failed to fetch partner ads" });
    }
  });

  // Create partner ad (leader only)
  app.post("/api/admin/partner-ads", isAuthenticated, isLeader, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      const data = insertPartnerAdSchema.parse({
        ...req.body,
        createdBy: userId,
      });
      const ad = await storage.createPartnerAd(data);
      res.json(ad);
    } catch (error) {
      console.error("Error creating partner ad:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid ad data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create partner ad" });
    }
  });

  // Update partner ad (leader only)
  app.patch("/api/admin/partner-ads/:id", isAuthenticated, isLeader, async (req, res) => {
    try {
      const { id } = req.params;
      const ad = await storage.updatePartnerAd(id, req.body);
      res.json(ad);
    } catch (error) {
      console.error("Error updating partner ad:", error);
      res.status(500).json({ message: "Failed to update partner ad" });
    }
  });

  // Delete partner ad (leader only)
  app.delete("/api/admin/partner-ads/:id", isAuthenticated, isLeader, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deletePartnerAd(id);
      res.json({ message: "Partner ad deleted" });
    } catch (error) {
      console.error("Error deleting partner ad:", error);
      res.status(500).json({ message: "Failed to delete partner ad" });
    }
  });

  // =====================
  // HIGHLIGHTS (Best Of) - Leader only management
  // =====================

  // Get all highlights (public)
  app.get("/api/highlights", async (req, res) => {
    try {
      const highlightsList = await storage.getActiveHighlights();
      res.json(highlightsList);
    } catch (error) {
      console.error("Error fetching highlights:", error);
      res.status(500).json({ message: "Failed to fetch highlights" });
    }
  });

  // Get all highlights for admin (leader only)
  app.get("/api/admin/highlights", isAuthenticated, isLeader, async (req, res) => {
    try {
      const highlightsList = await storage.getHighlights();
      res.json(highlightsList);
    } catch (error) {
      console.error("Error fetching highlights:", error);
      res.status(500).json({ message: "Failed to fetch highlights" });
    }
  });

  // Create highlight (leader only)
  app.post("/api/admin/highlights", isAuthenticated, isLeader, async (req: any, res) => {
    try {
      console.log("Creating highlight with body:", JSON.stringify(req.body));
      console.log("User ID:", req.user?.id);
      const data = {
        ...req.body,
        createdBy: req.user.id,
      };
      console.log("Highlight data to insert:", JSON.stringify(data));
      const highlight = await storage.createHighlight(data);
      res.json(highlight);
    } catch (error: any) {
      console.error("Error creating highlight:", error?.message || error);
      console.error("Full error stack:", error?.stack);
      res.status(500).json({ message: "Failed to create highlight", error: error?.message });
    }
  });

  // Update highlight (leader only)
  app.patch("/api/admin/highlights/:id", isAuthenticated, isLeader, async (req, res) => {
    try {
      const { id } = req.params;
      const highlight = await storage.updateHighlight(id, req.body);
      res.json(highlight);
    } catch (error) {
      console.error("Error updating highlight:", error);
      res.status(500).json({ message: "Failed to update highlight" });
    }
  });

  // Delete highlight (leader only)
  app.delete("/api/admin/highlights/:id", isAuthenticated, isLeader, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteHighlight(id);
      res.json({ message: "Highlight deleted" });
    } catch (error) {
      console.error("Error deleting highlight:", error);
      res.status(500).json({ message: "Failed to delete highlight" });
    }
  });

  // =====================
  // ANNOUNCEMENTS - Leader only management
  // =====================

  // Get active announcements (public)
  app.get("/api/announcements", async (req, res) => {
    try {
      const announcementsList = await storage.getActiveAnnouncements();
      res.json(announcementsList);
    } catch (error) {
      console.error("Error fetching announcements:", error);
      res.status(500).json({ message: "Failed to fetch announcements" });
    }
  });

  // Get all announcements for admin (leader only)
  app.get("/api/admin/announcements", isAuthenticated, isLeader, async (req, res) => {
    try {
      const announcementsList = await storage.getAnnouncements();
      res.json(announcementsList);
    } catch (error) {
      console.error("Error fetching announcements:", error);
      res.status(500).json({ message: "Failed to fetch announcements" });
    }
  });

  // Create announcement (leader only)
  app.post("/api/admin/announcements", isAuthenticated, isLeader, async (req: any, res) => {
    try {
      console.log("Creating announcement with body:", JSON.stringify(req.body));
      console.log("User ID:", req.user?.id);
      
      // Handle expiresAt - convert empty string to null, otherwise parse as Date
      let expiresAt = null;
      if (req.body.expiresAt && req.body.expiresAt.trim() !== "") {
        expiresAt = new Date(req.body.expiresAt);
      }
      
      const data = {
        title: req.body.title,
        content: req.body.content,
        priority: req.body.priority || "normal",
        expiresAt,
        createdBy: req.user.id,
      };
      console.log("Announcement data to insert:", JSON.stringify(data));
      const announcement = await storage.createAnnouncement(data);
      res.json(announcement);
    } catch (error: any) {
      console.error("Error creating announcement:", error?.message || error);
      console.error("Full error stack:", error?.stack);
      res.status(500).json({ message: "Failed to create announcement", error: error?.message });
    }
  });

  // Update announcement (leader only)
  app.patch("/api/admin/announcements/:id", isAuthenticated, isLeader, async (req, res) => {
    try {
      const { id } = req.params;
      const announcement = await storage.updateAnnouncement(id, req.body);
      res.json(announcement);
    } catch (error) {
      console.error("Error updating announcement:", error);
      res.status(500).json({ message: "Failed to update announcement" });
    }
  });

  // Delete announcement (leader only)
  app.delete("/api/admin/announcements/:id", isAuthenticated, isLeader, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteAnnouncement(id);
      res.json({ message: "Announcement deleted" });
    } catch (error) {
      console.error("Error deleting announcement:", error);
      res.status(500).json({ message: "Failed to delete announcement" });
    }
  });

  return httpServer;
}
