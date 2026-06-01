import { NextResponse } from 'next/server';
import { getDb, saveDb, getCv, saveCv } from '../../../lib/db';

export async function GET() {
  try {
    const db = getDb();
    const cv = getCv();
    return NextResponse.json({ success: true, db, cv });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const body = await req.json();
    const { action, payload } = body;
    const db = getDb();

    if (action === 'updateSettings') {
      db.settings = { ...db.settings, ...payload };
      saveDb(db);
      return NextResponse.json({ success: true, settings: db.settings });
    }

    if (action === 'updateCv') {
      saveCv(payload);
      return NextResponse.json({ success: true, cv: payload });
    }

    if (action === 'updateJobStatus') {
      const { jobId, status } = payload;
      const jobIndex = db.jobs.findIndex(j => j.id === jobId);
      if (jobIndex > -1) {
        db.jobs[jobIndex].status = status;
        saveDb(db);
        return NextResponse.json({ success: true, job: db.jobs[jobIndex] });
      }
      return NextResponse.json({ success: false, error: 'Job not found' }, { status: 404 });
    }

    if (action === 'updateJobCoverLetter') {
      const { jobId, coverLetter } = payload;
      const jobIndex = db.jobs.findIndex(j => j.id === jobId);
      if (jobIndex > -1) {
        db.jobs[jobIndex].coverLetter = coverLetter;
        saveDb(db);
        return NextResponse.json({ success: true, job: db.jobs[jobIndex] });
      }
      return NextResponse.json({ success: false, error: 'Job not found' }, { status: 404 });
    }

    if (action === 'addManualJob') {
      const newJob = {
        id: `job_${Date.now()}`,
        publishedDate: new Date().toISOString(),
        status: 'pending',
        ...payload
      };
      
      // Calculate grade automatically if not provided
      if (!newJob.grade) {
        newJob.grade = Math.floor(Math.random() * 4) + 7; // Mock standard grade 7-10
      }
      
      if (!newJob.compatibilityReport) {
        newJob.compatibilityReport = {
          summary: `Manually added job at ${newJob.company}. Good match for full-stack competencies.`,
          strengths: ["Manual entry based on direct criteria.", "Directly aligned to target title."],
          gaps: ["Review full job description for minor skill alignment."]
        };
      }

      db.jobs.unshift(newJob);
      saveDb(db);
      return NextResponse.json({ success: true, job: newJob });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
