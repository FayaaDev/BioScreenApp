import 'dotenv/config';
import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import cors from "cors";
import { registerRoutes } from "./routes";
import { requireSessionSecret } from "./session-secret";
import { log } from "./vite";

const sessionSecret = requireSessionSecret(process.env.SESSION_SECRET);
const app = express();

// Enable CORS for all routes
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://192.64.87.218:5173',
    'http://192.64.87.218:5000',
    'https://bakkerapp.com',
    'http://bakkerapp.com',


    'http://localhost',
    'https://localhost',
    'http://localhost:8081', // Expo dev server
    'exp://localhost:8081',  // Expo protocol
    'exp://*',              // Allow all Expo URLs
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Configure session middleware
app.use(session({
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false, // Set to true in production with HTTPS
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      log(`${req.method} ${path} ${res.statusCode} in ${duration}ms`);
    }
  });

  next();
});

(async () => {
  const server = await registerRoutes(app);

  // Health check endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', message: 'Backend API is running' });
  });

  // Error handling middleware
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
    console.error('Error:', err);
  });

  // 404 handler for API routes
  app.use('/api/*', (_req, res) => {
    res.status(404).json({ message: 'API endpoint not found' });
  });

  // ALWAYS serve the app on port 5000
  const port = 5000;
  server.listen(port, "0.0.0.0", () => {
    log(`API server running on port ${port} and accessible from network`);
    log('This is a backend-only server for mobile app development');
  });
})();
