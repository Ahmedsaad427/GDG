import type { Express, Request, Response, NextFunction } from "express";
import { createClient } from "@supabase/supabase-js";
import { authStorage } from "./replit_integrations/auth/storage";
import { storage } from "./storage";

const LEADER_EMAIL = "dalydevelopment15@gmail.com";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing Supabase environment variables");
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

declare global {
  namespace Express {
    interface Request {
      supabaseUser?: {
        id: string;
        email?: string;
        claims: {
          sub: string;
          email?: string;
        };
      };
    }
  }
}

export const isAuthenticated = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ message: "Unauthorized - No token provided" });
      return;
    }

    const token = authHeader.substring(7);
    
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      res.status(401).json({ message: "Unauthorized - Invalid token" });
      return;
    }

    (req as any).user = {
      id: user.id,
      email: user.email,
      claims: {
        sub: user.id,
        email: user.email,
      },
    };

    next();
  } catch (error) {
    console.error("Auth error:", error);
    res.status(401).json({ message: "Unauthorized" });
  }
};

export function setupSupabaseAuth(app: Express): void {
  app.post("/api/auth/sync", isAuthenticated, async (req: any, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const authHeader = req.headers.authorization;
      const token = authHeader?.substring(7);
      
      if (!token) {
        return res.status(401).json({ message: "No token provided" });
      }

      const { data: { user }, error } = await supabase.auth.getUser(token);
      
      if (error || !user) {
        return res.status(401).json({ message: "Invalid token" });
      }

      await authStorage.upsertUser({
        id: user.id,
        email: user.email ?? null,
        firstName: user.user_metadata?.first_name || user.user_metadata?.full_name?.split(' ')[0] || null,
        lastName: user.user_metadata?.last_name || user.user_metadata?.full_name?.split(' ').slice(1).join(' ') || null,
        profileImageUrl: user.user_metadata?.avatar_url || null,
      });

      if (user.email === LEADER_EMAIL) {
        const existingRole = await storage.getStaffRole(user.id);
        if (!existingRole) {
          try {
            await storage.assignStaffRole({
              userId: user.id,
              role: "leader",
              assignedBy: user.id,
            });
            console.log(`Auto-assigned leader role to ${user.email}`);
          } catch (e) {
            console.log("Leader role may already be assigned");
          }
        }
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error syncing user:", error);
      res.status(500).json({ message: "Failed to sync user" });
    }
  });

  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const user = await authStorage.getUser(req.user.id);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });
}

export { supabase };
