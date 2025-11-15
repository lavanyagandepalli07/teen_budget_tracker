import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import session from "express-session";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { users, insertUserSchema } from "@shared/schema";
import MemoryStore from "memorystore";
import { fromZodError } from "zod-validation-error";
import bcrypt from "bcrypt";

const sessionStore = MemoryStore(session);

export async function registerRoutes(app: Express): Promise<Server> {
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "secret",
      resave: false,
      saveUninitialized: false,
      store: new sessionStore({
        checkPeriod: 86400000, // prune expired entries every 24h
      }),
    }),
  );

  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return done(null, false, { message: "Incorrect username." });
      }
      const match = await bcrypt.compare(password, user.password);
      if (!match) {
        return done(null, false, { message: "Incorrect password." });
      }
      return done(null, user);
    }),
  );

  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id: string, done) => {
    const user = await storage.getUser(id);
    done(null, user);
  });

  app.post("/api/login", passport.authenticate("local"), (req, res) => {
    res.json({ user: req.user });
  });

  app.post("/api/signup", async (req, res, next) => {
    try {
      const { username, password } = insertUserSchema.parse(req.body);

      const existingUser = await storage.getUserByUsername(username);
      if (existingUser) {
        return res.status(400).json({ message: "User already exists" });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      const user = await storage.createUser({
        username,
        password: hashedPassword,
      });
      req.login(user, (err) => {
        if (err) {
          return next(err);
        }
        res.json({ user });
      });
    } catch (err) {
      res.status(400).json({ message: fromZodError(err as any).message });
    }
  });

  app.get("/api/me", (req, res) => {
    res.json({ user: req.user });
  });

  app.use((req, res, next) => {
    if (req.isAuthenticated()) {
      next();
    } else {
      res.status(401).json({ message: "Unauthorized" });
    }
  });

  app.get("/api/goals", async (req, res) => {
    const goals = await storage.getGoals((req.user as any).id);
    res.json({ goals });
  });

  app.post("/api/goals", async (req, res) => {
    const goal = await storage.createGoal({
      ...req.body,
      userId: (req.user as any).id,
    });
    res.json({ goal });
  });

  app.put("/api/goals/:id", async (req, res) => {
    const goal = await storage.updateGoal({
      ...req.body,
      id: req.params.id,
      userId: (req.user as any).id,
    });
    res.json({ goal });
  });

  app.delete("/api/goals/:id", async (req, res) => {
    await storage.deleteGoal(req.params.id);
    res.json({ ok: true });
  });

  app.get("/api/expenses", async (req, res) => {
    const expenses = await storage.getExpenses((req.user as any).id);
    res.json({ expenses });
  });

  app.post("/api/expenses", async (req, res) => {
    const expense = await storage.createExpense({
      ...req.body,
      userId: (req.user as any).id,
    });
    res.json({ expense });
  });

  app.delete("/api/expenses/:id", async (req, res) => {
    await storage.deleteExpense(req.params.id);
    res.json({ ok: true });
  });

  app.get("/api/savings-history", async (req, res) => {
    const savingsHistory = await storage.getSavingsHistory(
      (req.user as any).id,
    );
    res.json({ savingsHistory });
  });

  app.post("/api/savings-history", async (req, res) => {
    const history = await storage.createSavingsHistory({
      ...req.body,
      userId: (req.user as any).id,
    });
    res.json({ history });
  });

  const httpServer = createServer(app);

  return httpServer;
}
