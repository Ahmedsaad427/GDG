import {
  sessions,
  assignments,
  attendance,
  submissions,
  userPoints,
  admins,
  studentProfiles,
  staffRoles,
  partnerAds,
  bonusPointsLog,
  highlights,
  announcements,
  type Session,
  type InsertSession,
  type Assignment,
  type InsertAssignment,
  type Attendance,
  type InsertAttendance,
  type Submission,
  type InsertSubmission,
  type UserPoints,
  type InsertUserPoints,
  type Admin,
  type InsertAdmin,
  type StudentProfile,
  type InsertStudentProfile,
  type StaffRole,
  type InsertStaffRole,
  type PartnerAd,
  type InsertPartnerAd,
  type BonusPointsLog,
  type InsertBonusPointsLog,
  type Highlight,
  type InsertHighlight,
  type Announcement,
  type InsertAnnouncement,
} from "@shared/schema";
import { users, type User } from "@shared/models/auth";
import { db } from "./db";
import { eq, desc, and, sql } from "drizzle-orm";

export interface IStorage {
  // Sessions
  getSessions(): Promise<Session[]>;
  getSession(id: string): Promise<Session | undefined>;
  createSession(session: InsertSession): Promise<Session>;
  deleteSession(id: string): Promise<void>;

  // Assignments
  getAssignments(): Promise<Assignment[]>;
  getAssignment(id: string): Promise<Assignment | undefined>;
  createAssignment(assignment: InsertAssignment): Promise<Assignment>;
  deleteAssignment(id: string): Promise<void>;

  // Attendance
  getAttendance(userId: string): Promise<Attendance[]>;
  getAttendanceBySession(sessionId: string): Promise<Attendance[]>;
  checkIn(attendance: InsertAttendance): Promise<Attendance>;
  hasAttended(userId: string, sessionId: string): Promise<boolean>;

  // Submissions
  getSubmissions(): Promise<Array<Submission & { userName: string; assignmentTitle: string }>>;
  getSubmissionsByUser(userId: string): Promise<Submission[]>;
  createSubmission(submission: InsertSubmission): Promise<Submission>;
  reviewSubmission(id: string, status: string, feedback?: string): Promise<Submission>;

  // User Points
  getUserPoints(userId: string): Promise<UserPoints | null>;
  initUserPoints(userId: string): Promise<UserPoints>;
  addPoints(userId: string, points: number, type: "attendance" | "submission" | "bonus"): Promise<void>;
  getLeaderboard(): Promise<Array<{ userId: string; name: string; points: number; imageUrl?: string }>>;
  getUserRank(userId: string): Promise<{ rank: number; total: number }>;

  // Students
  getAllStudents(): Promise<Array<User & { points: number; rank: number }>>;

  // Admins
  isAdmin(userId: string): Promise<boolean>;
  addAdmin(admin: InsertAdmin): Promise<Admin>;

  // Student Profiles
  getStudentProfile(userId: string): Promise<StudentProfile | null>;
  getStudentProfileByQrCode(qrCode: string): Promise<StudentProfile | null>;
  createStudentProfile(profile: InsertStudentProfile): Promise<StudentProfile>;
  updateStudentTrack(userId: string, track: string): Promise<StudentProfile>;
  completeOnboarding(userId: string, data: {
    firstName: string;
    lastName: string;
    phone: string;
    institution: string;
    collegeName: string;
    track: string;
  }): Promise<StudentProfile>;
  
  // Track-filtered content
  getSessionsByTrack(track: string): Promise<Session[]>;
  getAssignmentsByTrack(track: string): Promise<Assignment[]>;

  // Staff Roles
  getStaffRole(userId: string): Promise<StaffRole | null>;
  getAllStaffRoles(): Promise<Array<StaffRole & { userName: string; userEmail: string }>>;
  getStaffByTrack(track: string): Promise<Array<StaffRole & { userName: string; userEmail: string }>>;
  assignStaffRole(role: InsertStaffRole): Promise<StaffRole>;
  removeStaffRole(userId: string): Promise<void>;
  updateStaffRole(userId: string, role: string, track?: string): Promise<StaffRole>;
  searchUsersByEmail(email: string): Promise<User[]>;

  // Partner Ads
  getPartnerAds(): Promise<PartnerAd[]>;
  getActivePartnerAds(): Promise<PartnerAd[]>;
  createPartnerAd(ad: InsertPartnerAd): Promise<PartnerAd>;
  updatePartnerAd(id: string, ad: Partial<InsertPartnerAd>): Promise<PartnerAd>;
  deletePartnerAd(id: string): Promise<void>;

  // Online attendance
  generateOnlineCode(sessionId: string, expiryMinutes: number): Promise<Session>;
  getSessionByOnlineCode(code: string): Promise<Session | null>;
  
  // Statistics
  getDashboardStats(): Promise<{
    totalSessions: number;
    totalStudents: number;
    totalPoints: number;
    totalAttendance: number;
    totalAssignments: number;
    totalSubmissions: number;
    activeStaff: number;
  }>;

  // Bonus Points
  addBonusPoints(log: InsertBonusPointsLog): Promise<BonusPointsLog>;
  getBonusPointsLog(): Promise<Array<BonusPointsLog & { studentName: string; givenByName: string }>>;
  getStudentsByTrack(track: string): Promise<Array<User & { points: number }>>;

  // Resubmission support
  getExistingSubmission(userId: string, assignmentId: string): Promise<Submission | null>;
  updateSubmission(id: string, data: { submissionUrl: string; submissionType: string }): Promise<Submission>;

  // Highlights (Best Of)
  getHighlights(): Promise<Highlight[]>;
  getActiveHighlights(): Promise<Highlight[]>;
  createHighlight(highlight: InsertHighlight): Promise<Highlight>;
  updateHighlight(id: string, highlight: Partial<InsertHighlight>): Promise<Highlight>;
  deleteHighlight(id: string): Promise<void>;

  // Announcements
  getAnnouncements(): Promise<Announcement[]>;
  getActiveAnnouncements(): Promise<Announcement[]>;
  createAnnouncement(announcement: InsertAnnouncement): Promise<Announcement>;
  updateAnnouncement(id: string, announcement: Partial<InsertAnnouncement>): Promise<Announcement>;
  deleteAnnouncement(id: string): Promise<void>;
}

class DatabaseStorage implements IStorage {
  // Sessions
  async getSessions(): Promise<Session[]> {
    return db.select().from(sessions).orderBy(desc(sessions.date));
  }

  async getSession(id: string): Promise<Session | undefined> {
    const [session] = await db.select().from(sessions).where(eq(sessions.id, id));
    return session;
  }

  async createSession(session: InsertSession): Promise<Session> {
    const [created] = await db.insert(sessions).values(session).returning();
    return created;
  }

  async deleteSession(id: string): Promise<void> {
    await db.delete(sessions).where(eq(sessions.id, id));
  }

  // Assignments
  async getAssignments(): Promise<Assignment[]> {
    return db.select().from(assignments).orderBy(desc(assignments.createdAt));
  }

  async getAssignment(id: string): Promise<Assignment | undefined> {
    const [assignment] = await db.select().from(assignments).where(eq(assignments.id, id));
    return assignment;
  }

  async createAssignment(assignment: InsertAssignment): Promise<Assignment> {
    const [created] = await db.insert(assignments).values(assignment).returning();
    return created;
  }

  async deleteAssignment(id: string): Promise<void> {
    await db.delete(assignments).where(eq(assignments.id, id));
  }

  // Attendance
  async getAttendance(userId: string): Promise<Attendance[]> {
    return db.select().from(attendance).where(eq(attendance.userId, userId));
  }

  async getAttendanceBySession(sessionId: string): Promise<Attendance[]> {
    return db.select().from(attendance).where(eq(attendance.sessionId, sessionId));
  }

  async checkIn(att: InsertAttendance): Promise<Attendance> {
    const [created] = await db.insert(attendance).values(att).returning();
    return created;
  }

  async hasAttended(userId: string, sessionId: string): Promise<boolean> {
    const [existing] = await db
      .select()
      .from(attendance)
      .where(and(eq(attendance.userId, userId), eq(attendance.sessionId, sessionId)));
    return !!existing;
  }

  // Submissions
  async getSubmissions(): Promise<Array<Submission & { userName: string; assignmentTitle: string }>> {
    const result = await db
      .select({
        id: submissions.id,
        userId: submissions.userId,
        assignmentId: submissions.assignmentId,
        submissionUrl: submissions.submissionUrl,
        submissionType: submissions.submissionType,
        status: submissions.status,
        feedback: submissions.feedback,
        submittedAt: submissions.submittedAt,
        reviewedAt: submissions.reviewedAt,
        userName: sql<string>`COALESCE(${users.firstName} || ' ' || COALESCE(${users.lastName}, ''), ${users.email}, 'Unknown')`,
        assignmentTitle: assignments.title,
      })
      .from(submissions)
      .leftJoin(users, eq(submissions.userId, users.id))
      .leftJoin(assignments, eq(submissions.assignmentId, assignments.id))
      .orderBy(desc(submissions.submittedAt));
    return result;
  }

  async getSubmissionsByUser(userId: string): Promise<Submission[]> {
    return db.select().from(submissions).where(eq(submissions.userId, userId));
  }

  async createSubmission(submission: InsertSubmission): Promise<Submission> {
    const [created] = await db.insert(submissions).values(submission).returning();
    return created;
  }

  async reviewSubmission(id: string, status: string, feedback?: string): Promise<Submission> {
    const [updated] = await db
      .update(submissions)
      .set({ status, feedback, reviewedAt: new Date() })
      .where(eq(submissions.id, id))
      .returning();
    return updated;
  }

  // User Points
  async getUserPoints(userId: string): Promise<UserPoints | null> {
    const [points] = await db.select().from(userPoints).where(eq(userPoints.userId, userId));
    return points || null;
  }

  async initUserPoints(userId: string): Promise<UserPoints> {
    const existing = await this.getUserPoints(userId);
    if (existing) return existing;
    
    const [created] = await db
      .insert(userPoints)
      .values({ userId, points: 0, attendanceCount: 0, submissionsApproved: 0 })
      .returning();
    return created;
  }

  async addPoints(userId: string, points: number, type: "attendance" | "submission" | "bonus"): Promise<void> {
    const existing = await this.getUserPoints(userId);
    if (!existing) {
      await this.initUserPoints(userId);
    }
    
    const updateData: any = {
      points: sql`${userPoints.points} + ${points}`,
      updatedAt: new Date(),
    };
    
    if (type === "attendance") {
      updateData.attendanceCount = sql`${userPoints.attendanceCount} + 1`;
    } else if (type === "submission") {
      updateData.submissionsApproved = sql`${userPoints.submissionsApproved} + 1`;
    }
    // For "bonus" type, we only add points without incrementing counters
    
    await db.update(userPoints).set(updateData).where(eq(userPoints.userId, userId));
  }

  async getLeaderboard(): Promise<Array<{ userId: string; name: string; points: number; imageUrl?: string }>> {
    const result = await db
      .select({
        userId: userPoints.userId,
        name: sql<string>`COALESCE(${users.firstName} || ' ' || COALESCE(${users.lastName}, ''), ${users.email}, 'Unknown')`,
        points: userPoints.points,
        imageUrl: users.profileImageUrl,
      })
      .from(userPoints)
      .leftJoin(users, eq(userPoints.userId, users.id))
      .orderBy(desc(userPoints.points))
      .limit(50);
    return result;
  }

  async getUserRank(userId: string): Promise<{ rank: number; total: number }> {
    const allPoints = await db
      .select({ userId: userPoints.userId, points: userPoints.points })
      .from(userPoints)
      .orderBy(desc(userPoints.points));
    
    const total = allPoints.length;
    const rank = allPoints.findIndex((p) => p.userId === userId) + 1;
    return { rank: rank || total + 1, total };
  }

  // Students
  async getAllStudents(): Promise<Array<User & { points: number; rank: number; track?: string }>> {
    const studentsWithPoints = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        profileImageUrl: users.profileImageUrl,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
        points: sql<number>`COALESCE(${userPoints.points}, 0)`,
        track: studentProfiles.track,
      })
      .from(users)
      .leftJoin(userPoints, eq(users.id, userPoints.userId))
      .leftJoin(studentProfiles, eq(users.id, studentProfiles.userId))
      .orderBy(desc(sql`COALESCE(${userPoints.points}, 0)`));

    return studentsWithPoints.map((student, index) => ({
      ...student,
      rank: index + 1,
    }));
  }

  // Admins
  async isAdmin(userId: string): Promise<boolean> {
    const [admin] = await db.select().from(admins).where(eq(admins.userId, userId));
    return !!admin;
  }

  async addAdmin(admin: InsertAdmin): Promise<Admin> {
    const [created] = await db.insert(admins).values(admin).returning();
    return created;
  }

  // Student Profiles
  async getStudentProfile(userId: string): Promise<StudentProfile | null> {
    const [profile] = await db.select().from(studentProfiles).where(eq(studentProfiles.userId, userId));
    return profile || null;
  }

  async getStudentProfileByQrCode(qrCode: string): Promise<StudentProfile | null> {
    const [profile] = await db.select().from(studentProfiles).where(eq(studentProfiles.qrCode, qrCode));
    return profile || null;
  }

  async createStudentProfile(profile: InsertStudentProfile): Promise<StudentProfile> {
    const [created] = await db.insert(studentProfiles).values(profile).returning();
    return created;
  }

  async updateStudentTrack(userId: string, track: string): Promise<StudentProfile> {
    const [updated] = await db
      .update(studentProfiles)
      .set({ track })
      .where(eq(studentProfiles.userId, userId))
      .returning();
    return updated;
  }

  async completeOnboarding(userId: string, data: {
    firstName: string;
    lastName: string;
    phone: string;
    institution: string;
    collegeName: string;
    track: string;
  }): Promise<StudentProfile> {
    const [updated] = await db
      .update(studentProfiles)
      .set({
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        institution: data.institution,
        collegeName: data.collegeName,
        track: data.track,
        isOnboarded: true,
      })
      .where(eq(studentProfiles.userId, userId))
      .returning();
    return updated;
  }

  // Track-filtered content
  async getSessionsByTrack(track: string): Promise<Session[]> {
    return db
      .select()
      .from(sessions)
      .where(eq(sessions.track, track))
      .orderBy(desc(sessions.date));
  }

  async getAssignmentsByTrack(track: string): Promise<Assignment[]> {
    return db
      .select()
      .from(assignments)
      .where(eq(assignments.track, track))
      .orderBy(desc(assignments.createdAt));
  }

  // Staff Roles
  async getStaffRole(userId: string): Promise<StaffRole | null> {
    const [role] = await db.select().from(staffRoles).where(eq(staffRoles.userId, userId));
    return role || null;
  }

  async getAllStaffRoles(): Promise<Array<StaffRole & { userName: string; userEmail: string }>> {
    const result = await db
      .select({
        id: staffRoles.id,
        userId: staffRoles.userId,
        role: staffRoles.role,
        track: staffRoles.track,
        assignedBy: staffRoles.assignedBy,
        createdAt: staffRoles.createdAt,
        userName: sql<string>`COALESCE(${users.firstName} || ' ' || COALESCE(${users.lastName}, ''), 'Unknown')`,
        userEmail: sql<string>`COALESCE(${users.email}, '')`,
      })
      .from(staffRoles)
      .leftJoin(users, eq(staffRoles.userId, users.id))
      .orderBy(desc(staffRoles.createdAt));
    return result;
  }

  async getStaffByTrack(track: string): Promise<Array<StaffRole & { userName: string; userEmail: string }>> {
    const result = await db
      .select({
        id: staffRoles.id,
        userId: staffRoles.userId,
        role: staffRoles.role,
        track: staffRoles.track,
        assignedBy: staffRoles.assignedBy,
        createdAt: staffRoles.createdAt,
        userName: sql<string>`COALESCE(${users.firstName} || ' ' || COALESCE(${users.lastName}, ''), 'Unknown')`,
        userEmail: sql<string>`COALESCE(${users.email}, '')`,
      })
      .from(staffRoles)
      .leftJoin(users, eq(staffRoles.userId, users.id))
      .where(eq(staffRoles.track, track));
    return result;
  }

  async assignStaffRole(role: InsertStaffRole): Promise<StaffRole> {
    const existing = await this.getStaffRole(role.userId);
    if (existing) {
      const [updated] = await db
        .update(staffRoles)
        .set({ role: role.role, track: role.track, assignedBy: role.assignedBy })
        .where(eq(staffRoles.userId, role.userId))
        .returning();
      return updated;
    }
    const [created] = await db.insert(staffRoles).values(role).returning();
    return created;
  }

  async removeStaffRole(userId: string): Promise<void> {
    await db.delete(staffRoles).where(eq(staffRoles.userId, userId));
  }

  async updateStaffRole(userId: string, role: string, track?: string): Promise<StaffRole> {
    const [updated] = await db
      .update(staffRoles)
      .set({ role, track: track || null })
      .where(eq(staffRoles.userId, userId))
      .returning();
    return updated;
  }

  async searchUsersByEmail(email: string): Promise<User[]> {
    const result = await db
      .select()
      .from(users)
      .where(sql`LOWER(${users.email}) LIKE LOWER(${'%' + email + '%'})`)
      .limit(10);
    return result;
  }

  // Partner Ads
  async getPartnerAds(): Promise<PartnerAd[]> {
    return db.select().from(partnerAds).orderBy(partnerAds.displayOrder);
  }

  async getActivePartnerAds(): Promise<PartnerAd[]> {
    return db
      .select()
      .from(partnerAds)
      .where(eq(partnerAds.isActive, true))
      .orderBy(partnerAds.displayOrder);
  }

  async createPartnerAd(ad: InsertPartnerAd): Promise<PartnerAd> {
    const [created] = await db.insert(partnerAds).values(ad).returning();
    return created;
  }

  async updatePartnerAd(id: string, ad: Partial<InsertPartnerAd>): Promise<PartnerAd> {
    const [updated] = await db
      .update(partnerAds)
      .set(ad)
      .where(eq(partnerAds.id, id))
      .returning();
    return updated;
  }

  async deletePartnerAd(id: string): Promise<void> {
    await db.delete(partnerAds).where(eq(partnerAds.id, id));
  }

  // Online attendance
  async generateOnlineCode(sessionId: string, expiryMinutes: number): Promise<Session> {
    const code = `GDG-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const expiry = new Date(Date.now() + expiryMinutes * 60 * 1000);
    
    const [updated] = await db
      .update(sessions)
      .set({ 
        onlineCode: code,
        onlineCodeExpiry: expiry,
        sessionType: "online"
      })
      .where(eq(sessions.id, sessionId))
      .returning();
    return updated;
  }

  async getSessionByOnlineCode(code: string): Promise<Session | null> {
    const [session] = await db
      .select()
      .from(sessions)
      .where(eq(sessions.onlineCode, code));
    return session || null;
  }

  // Statistics
  async getDashboardStats(): Promise<{
    totalSessions: number;
    totalStudents: number;
    totalPoints: number;
    totalAttendance: number;
    totalAssignments: number;
    totalSubmissions: number;
    activeStaff: number;
  }> {
    const [sessionsCount] = await db.select({ count: sql<number>`count(*)` }).from(sessions);
    const [studentsCount] = await db.select({ count: sql<number>`count(*)` }).from(studentProfiles);
    const [pointsSum] = await db.select({ sum: sql<number>`COALESCE(sum(points), 0)` }).from(userPoints);
    const [attendanceCount] = await db.select({ count: sql<number>`count(*)` }).from(attendance);
    const [assignmentsCount] = await db.select({ count: sql<number>`count(*)` }).from(assignments);
    const [submissionsCount] = await db.select({ count: sql<number>`count(*)` }).from(submissions);
    const [staffCount] = await db.select({ count: sql<number>`count(*)` }).from(staffRoles);

    return {
      totalSessions: Number(sessionsCount.count) || 0,
      totalStudents: Number(studentsCount.count) || 0,
      totalPoints: Number(pointsSum.sum) || 0,
      totalAttendance: Number(attendanceCount.count) || 0,
      totalAssignments: Number(assignmentsCount.count) || 0,
      totalSubmissions: Number(submissionsCount.count) || 0,
      activeStaff: Number(staffCount.count) || 0,
    };
  }

  // Bonus Points
  async addBonusPoints(log: InsertBonusPointsLog): Promise<BonusPointsLog> {
    const [created] = await db.insert(bonusPointsLog).values(log).returning();
    return created;
  }

  async getBonusPointsLog(): Promise<Array<BonusPointsLog & { studentName: string; givenByName: string }>> {
    const result = await db
      .select({
        id: bonusPointsLog.id,
        studentUserId: bonusPointsLog.studentUserId,
        givenByUserId: bonusPointsLog.givenByUserId,
        points: bonusPointsLog.points,
        reason: bonusPointsLog.reason,
        track: bonusPointsLog.track,
        createdAt: bonusPointsLog.createdAt,
        studentName: sql<string>`COALESCE((SELECT first_name || ' ' || COALESCE(last_name, '') FROM users WHERE id = ${bonusPointsLog.studentUserId}), 'Unknown')`,
        givenByName: sql<string>`COALESCE((SELECT first_name || ' ' || COALESCE(last_name, '') FROM users WHERE id = ${bonusPointsLog.givenByUserId}), 'Unknown')`,
      })
      .from(bonusPointsLog)
      .orderBy(desc(bonusPointsLog.createdAt));
    return result;
  }

  async getStudentsByTrack(track: string): Promise<Array<User & { points: number }>> {
    const result = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        profileImageUrl: users.profileImageUrl,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
        points: sql<number>`COALESCE(${userPoints.points}, 0)`,
      })
      .from(studentProfiles)
      .innerJoin(users, eq(studentProfiles.userId, users.id))
      .leftJoin(userPoints, eq(users.id, userPoints.userId))
      .where(eq(studentProfiles.track, track));
    return result;
  }

  // Resubmission support
  async getExistingSubmission(userId: string, assignmentId: string): Promise<Submission | null> {
    const [submission] = await db
      .select()
      .from(submissions)
      .where(and(eq(submissions.userId, userId), eq(submissions.assignmentId, assignmentId)));
    return submission || null;
  }

  async updateSubmission(id: string, data: { submissionUrl: string; submissionType: string }): Promise<Submission> {
    const [updated] = await db
      .update(submissions)
      .set({ 
        submissionUrl: data.submissionUrl, 
        submissionType: data.submissionType, 
        status: "pending",
        feedback: null,
        submittedAt: new Date(),
        reviewedAt: null 
      })
      .where(eq(submissions.id, id))
      .returning();
    return updated;
  }

  // Highlights (Best Of)
  async getHighlights(): Promise<Highlight[]> {
    return db.select().from(highlights).orderBy(desc(highlights.createdAt));
  }

  async getActiveHighlights(): Promise<Highlight[]> {
    return db.select().from(highlights).where(eq(highlights.isActive, true)).orderBy(desc(highlights.createdAt));
  }

  async createHighlight(highlight: InsertHighlight): Promise<Highlight> {
    const [created] = await db.insert(highlights).values(highlight).returning();
    return created;
  }

  async updateHighlight(id: string, highlight: Partial<InsertHighlight>): Promise<Highlight> {
    const [updated] = await db.update(highlights).set(highlight).where(eq(highlights.id, id)).returning();
    return updated;
  }

  async deleteHighlight(id: string): Promise<void> {
    await db.delete(highlights).where(eq(highlights.id, id));
  }

  // Announcements
  async getAnnouncements(): Promise<Announcement[]> {
    return db.select().from(announcements).orderBy(desc(announcements.createdAt));
  }

  async getActiveAnnouncements(): Promise<Announcement[]> {
    return db.select().from(announcements).where(eq(announcements.isActive, true)).orderBy(desc(announcements.createdAt));
  }

  async createAnnouncement(announcement: InsertAnnouncement): Promise<Announcement> {
    const [created] = await db.insert(announcements).values(announcement).returning();
    return created;
  }

  async updateAnnouncement(id: string, announcement: Partial<InsertAnnouncement>): Promise<Announcement> {
    const [updated] = await db.update(announcements).set(announcement).where(eq(announcements.id, id)).returning();
    return updated;
  }

  async deleteAnnouncement(id: string): Promise<void> {
    await db.delete(announcements).where(eq(announcements.id, id));
  }
}

export const storage = new DatabaseStorage();
