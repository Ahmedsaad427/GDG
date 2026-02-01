import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/auth";

// Session types for online/offline
export const SESSION_TYPES = ["offline", "online"] as const;

// Sessions (GDG events/workshops)
export const sessions = pgTable("gdg_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  date: timestamp("date").notNull(),
  location: text("location"),
  speaker: text("speaker"),
  track: text("track"), // Track this session belongs to
  sessionType: text("session_type").default("offline"), // online or offline
  onlineCode: varchar("online_code"), // Unique code for online attendance
  onlineCodeExpiry: timestamp("online_code_expiry"), // When the code expires
  pointsValue: integer("points_value").default(10),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Base insert schema
const baseInsertSessionSchema = createInsertSchema(sessions).omit({
  id: true,
  createdAt: true,
});

// Extended to require track for all sessions and handle date string conversion
export const insertSessionSchema = baseInsertSessionSchema.extend({
  track: z.string().min(1, "Track is required"),
  date: z.union([z.date(), z.string()]).transform((val) => 
    typeof val === 'string' ? new Date(val) : val
  ),
});
export type InsertSession = z.infer<typeof insertSessionSchema>;
export type Session = typeof sessions.$inferSelect;

// Attendance records
export const attendance = pgTable("attendance", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  sessionId: varchar("session_id").notNull(),
  checkedInAt: timestamp("checked_in_at").defaultNow(),
});

export const insertAttendanceSchema = createInsertSchema(attendance).omit({
  id: true,
  checkedInAt: true,
});
export type InsertAttendance = z.infer<typeof insertAttendanceSchema>;
export type Attendance = typeof attendance.$inferSelect;

// Assignments
export const assignments = pgTable("assignments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  dueDate: timestamp("due_date"),
  track: text("track"), // Track this assignment belongs to
  pointsValue: integer("points_value").default(20),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Base insert schema
const baseInsertAssignmentSchema = createInsertSchema(assignments).omit({
  id: true,
  createdAt: true,
});

// Extended to require track for all assignments and handle date string conversion
export const insertAssignmentSchema = baseInsertAssignmentSchema.extend({
  track: z.string().min(1, "Track is required"),
  dueDate: z.union([z.date(), z.string(), z.null()]).optional().transform((val) => 
    typeof val === 'string' ? new Date(val) : val
  ),
});
export type InsertAssignment = z.infer<typeof insertAssignmentSchema>;
export type Assignment = typeof assignments.$inferSelect;

// Assignment submissions
export const submissions = pgTable("submissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  assignmentId: varchar("assignment_id").notNull(),
  submissionUrl: text("submission_url").notNull(),
  submissionType: text("submission_type").notNull(), // 'github', 'pdf', 'zip'
  status: text("status").default("pending"), // 'pending', 'approved', 'rejected'
  feedback: text("feedback"),
  submittedAt: timestamp("submitted_at").defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
});

export const insertSubmissionSchema = createInsertSchema(submissions).omit({
  id: true,
  submittedAt: true,
  reviewedAt: true,
  status: true,
  feedback: true,
});
export type InsertSubmission = z.infer<typeof insertSubmissionSchema>;
export type Submission = typeof submissions.$inferSelect;

// User points tracking
export const userPoints = pgTable("user_points", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  points: integer("points").default(0),
  attendanceCount: integer("attendance_count").default(0),
  submissionsApproved: integer("submissions_approved").default(0),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUserPointsSchema = createInsertSchema(userPoints).omit({
  id: true,
  updatedAt: true,
});
export type InsertUserPoints = z.infer<typeof insertUserPointsSchema>;
export type UserPoints = typeof userPoints.$inferSelect;

// Staff roles - leader, head_of_track, instructor, hr
export const STAFF_ROLES = ["leader", "head_of_track", "instructor", "hr"] as const;

export const STAFF_ROLE_LABELS: Record<typeof STAFF_ROLES[number], string> = {
  leader: "Main Admin (Leader)",
  head_of_track: "Head of Track",
  instructor: "Instructor",
  hr: "HR"
};

// Staff members with roles
export const staffRoles = pgTable("staff_roles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique(),
  role: text("role").notNull(), // leader, head_of_track, instructor, hr
  track: text("track"), // Only for head_of_track and instructor
  assignedBy: varchar("assigned_by"), // userId of who assigned this role
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertStaffRoleSchema = createInsertSchema(staffRoles).omit({
  id: true,
  createdAt: true,
});
export type InsertStaffRole = z.infer<typeof insertStaffRoleSchema>;
export type StaffRole = typeof staffRoles.$inferSelect;

// Legacy admin table kept for backward compatibility
export const admins = pgTable("admins", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertAdminSchema = createInsertSchema(admins).omit({
  id: true,
  createdAt: true,
});
export type InsertAdmin = z.infer<typeof insertAdminSchema>;
export type Admin = typeof admins.$inferSelect;

// GDG Tracks
export const TRACKS = [
  "data_analysis",
  "cyber",
  "machine_learning", 
  "ui_ux",
  "flutter",
  "frontend",
  "backend"
] as const;

export const TRACK_LABELS: Record<typeof TRACKS[number], string> = {
  data_analysis: "Data Analysis",
  cyber: "Cybersecurity",
  machine_learning: "Machine Learning",
  ui_ux: "UI/UX Design",
  flutter: "Flutter",
  frontend: "Frontend Development",
  backend: "Backend Development"
};

// Institution types
export const INSTITUTIONS = ["bnu", "credit", "other"] as const;

export const INSTITUTION_LABELS: Record<typeof INSTITUTIONS[number], string> = {
  bnu: "BNU",
  credit: "Credit",
  other: "Other"
};

// Student profiles with track and QR code
export const studentProfiles = pgTable("student_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  phone: text("phone"),
  institution: text("institution"), // bnu, credit, other
  collegeName: text("college_name"),
  track: text("track"),
  qrCode: varchar("qr_code").notNull().unique(),
  studentId: text("student_id"),
  isOnboarded: boolean("is_onboarded").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertStudentProfileSchema = createInsertSchema(studentProfiles).omit({
  id: true,
  createdAt: true,
});
export type InsertStudentProfile = z.infer<typeof insertStudentProfileSchema>;
export type StudentProfile = typeof studentProfiles.$inferSelect;

// Onboarding validation schema
export const onboardingSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  phone: z.string().min(10, "Valid phone number required"),
  institution: z.enum(INSTITUTIONS),
  collegeName: z.string().min(1, "College name is required"),
  track: z.enum(TRACKS),
});

// Partner ads for display
export const partnerAds = pgTable("partner_ads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  linkUrl: text("link_url"),
  partnerName: text("partner_name").notNull(),
  isActive: boolean("is_active").default(true),
  displayOrder: integer("display_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  createdBy: varchar("created_by"), // userId of leader who created
});

export const insertPartnerAdSchema = createInsertSchema(partnerAds).omit({
  id: true,
  createdAt: true,
});
export type InsertPartnerAd = z.infer<typeof insertPartnerAdSchema>;
export type PartnerAd = typeof partnerAds.$inferSelect;

// Bonus points log for tracking bonus points given by head of track
export const bonusPointsLog = pgTable("bonus_points_log", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentUserId: varchar("student_user_id").notNull(),
  givenByUserId: varchar("given_by_user_id").notNull(),
  points: integer("points").notNull(),
  reason: text("reason").notNull(),
  track: text("track").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertBonusPointsLogSchema = createInsertSchema(bonusPointsLog).omit({
  id: true,
  createdAt: true,
});
export type InsertBonusPointsLog = z.infer<typeof insertBonusPointsLogSchema>;
export type BonusPointsLog = typeof bonusPointsLog.$inferSelect;

// Highlight types for Best Of section
export const HIGHLIGHT_TYPES = ["track_of_month", "best_technical", "best_non_technical"] as const;

// Highlights for "Best Of" section
export const highlights = pgTable("highlights", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: text("type").notNull(), // track_of_month, best_technical, best_non_technical
  title: text("title").notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  studentUserId: varchar("student_user_id"), // For best_technical/best_non_technical
  trackName: text("track_name"), // For track_of_month
  isActive: boolean("is_active").default(true),
  month: text("month"), // e.g., "January 2026"
  createdAt: timestamp("created_at").defaultNow(),
  createdBy: varchar("created_by"),
});

export const insertHighlightSchema = createInsertSchema(highlights).omit({
  id: true,
  createdAt: true,
});
export type InsertHighlight = z.infer<typeof insertHighlightSchema>;
export type Highlight = typeof highlights.$inferSelect;

// Announcements
export const announcements = pgTable("announcements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  content: text("content").notNull(),
  priority: text("priority").default("normal"), // normal, important, urgent
  isActive: boolean("is_active").default(true),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
  createdBy: varchar("created_by"),
});

export const insertAnnouncementSchema = createInsertSchema(announcements).omit({
  id: true,
  createdAt: true,
});
export type InsertAnnouncement = z.infer<typeof insertAnnouncementSchema>;
export type Announcement = typeof announcements.$inferSelect;
