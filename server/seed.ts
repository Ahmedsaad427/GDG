import { db } from "./db";
import { sessions, assignments, userPoints } from "@shared/schema";
import { sql } from "drizzle-orm";

export async function seedDatabase() {
  try {
    // Check if we already have data
    const existingSessions = await db.select().from(sessions).limit(1);
    if (existingSessions.length > 0) {
      console.log("Database already seeded, skipping...");
      return;
    }

    console.log("Seeding database with sample data...");

    // Seed sessions
    const sampleSessions = [
      {
        title: "Introduction to Google Cloud Platform",
        description: "Learn the fundamentals of GCP including Compute Engine, Cloud Storage, and BigQuery. Perfect for beginners looking to get started with cloud computing.",
        date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 1 week from now
        location: "Room 101, CS Building",
        speaker: "Dr. Ahmad Hassan",
        pointsValue: 15,
        isActive: true,
      },
      {
        title: "Flutter Workshop: Building Beautiful Apps",
        description: "Hands-on workshop to build cross-platform mobile applications using Flutter and Dart. Bring your laptop!",
        date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 2 weeks from now
        location: "Innovation Lab",
        speaker: "Sarah Chen",
        pointsValue: 20,
        isActive: true,
      },
      {
        title: "Machine Learning with TensorFlow",
        description: "Deep dive into machine learning concepts and practical implementation using TensorFlow. Prerequisites: Basic Python knowledge.",
        date: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000), // 3 weeks from now
        location: "Auditorium A",
        speaker: "Prof. Ali Raza",
        pointsValue: 25,
        isActive: true,
      },
      {
        title: "Web Development with Firebase",
        description: "Build real-time web applications using Firebase. Learn about Authentication, Firestore, and Cloud Functions.",
        date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 1 week ago (past session)
        location: "Room 203, IT Building",
        speaker: "Fatima Ali",
        pointsValue: 15,
        isActive: true,
      },
    ];

    await db.insert(sessions).values(sampleSessions);
    console.log("Sessions seeded successfully");

    // Seed assignments
    const sampleAssignments = [
      {
        title: "Build a REST API with Node.js",
        description: "Create a simple REST API for a todo application using Express.js. Include CRUD operations and basic validation.",
        dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), // 10 days from now
        pointsValue: 30,
        isActive: true,
      },
      {
        title: "Android App with Kotlin",
        description: "Develop a simple Android calculator app using Kotlin. Must include basic arithmetic operations and a clean UI.",
        dueDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000), // 20 days from now
        pointsValue: 40,
        isActive: true,
      },
      {
        title: "Cloud Resume Challenge",
        description: "Host your resume as a static website on Google Cloud Storage with Cloud CDN. Bonus points for using Cloud Functions.",
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        pointsValue: 50,
        isActive: true,
      },
    ];

    await db.insert(assignments).values(sampleAssignments);
    console.log("Assignments seeded successfully");

    console.log("Database seeding completed!");
  } catch (error) {
    console.error("Error seeding database:", error);
  }
}
