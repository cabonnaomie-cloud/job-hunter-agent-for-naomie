import fs from 'fs';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'data', 'db.json');
const CV_PATH = path.join(process.cwd(), 'data', 'cv.json');

// Helper to ensure database directories and files exist
function ensureDb() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  
  if (!fs.existsSync(DB_PATH)) {
    const seed = {
      jobs: [],
      settings: {
        criteria: {
          keywords: "Next.js, React, Product Manager, Product Engineer, Full-Stack",
          locations: "Paris, Remote, France",
          jobTypes: "Full-time, Contract",
          sites: ["Welcome to the Jungle", "APEC", "Indeed", "LinkedIn", "Glassdoor"]
        },
        emailConfig: {
          fromName: "Naomie Cabon",
          fromEmail: "naomie.cabon@example.com",
          smtpHost: "smtp.gmail.com",
          smtpPort: 465,
          secure: true,
          subjectTemplate: "Application for {{jobTitle}} - Naomie Cabon"
        }
      },
      applications: []
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf-8');
  }
}

// Global in-memory cache for Vercel deploy environment
let globalDbCache = null;

export function getDb() {
  ensureDb();
  
  // If we are in-memory (e.g. Vercel serverless environment), use cache if available
  if (process.env.VERCEL && globalDbCache) {
    return globalDbCache;
  }
  
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const data = JSON.parse(raw);
    globalDbCache = data;
    return data;
  } catch (error) {
    console.error("Error reading database:", error);
    return { jobs: [], settings: {}, applications: [] };
  }
}

export function saveDb(data) {
  ensureDb();
  globalDbCache = data;
  
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (error) {
    console.error("Error writing database:", error);
    return false;
  }
}

export function getCv() {
  try {
    if (fs.existsSync(CV_PATH)) {
      const raw = fs.readFileSync(CV_PATH, 'utf-8');
      return JSON.parse(raw);
    }
  } catch (error) {
    console.error("Error reading CV:", error);
  }
  return { name: "Naomie Cabon", title: "", skills: {}, experience: [], education: [] };
}

export function saveCv(data) {
  try {
    const dir = path.dirname(CV_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(CV_PATH, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (error) {
    console.error("Error writing CV:", error);
    return false;
  }
}
