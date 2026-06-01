import { NextResponse } from 'next/server';
import { getDb, saveDb, getCv } from '../../../lib/db';

export async function POST(req) {
  try {
    const { jobId } = await req.json();
    const db = getDb();
    const cv = getCv();

    const job = db.jobs.find(j => j.id === jobId);
    if (!job) {
      return NextResponse.json({ success: false, error: 'Job not found' }, { status: 404 });
    }

    // Advanced template-based AI cover letter generator
    const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    
    // Determine key skills from job description or details
    const descLower = job.description.toLowerCase();
    const matchedSkills = [];
    const allCvSkills = [
      ...(cv.skills?.frontend || []),
      ...(cv.skills?.backend || []),
      ...(cv.skills?.devops_tools || []),
      ...(cv.skills?.product_management || [])
    ];

    allCvSkills.forEach(skill => {
      if (descLower.includes(skill.toLowerCase()) && matchedSkills.length < 3) {
        matchedSkills.push(skill);
      }
    });

    // Fallback skills if none are matched
    if (matchedSkills.length === 0) {
      matchedSkills.push("React", "Next.js", "Full-Stack Development");
    }

    // Build relevant experience highlighting
    let experienceSnippet = "";
    if (cv.experience && cv.experience.length > 0) {
      const exp = cv.experience[0]; // Senior role
      experienceSnippet = `Currently, in my role as a ${exp.role} at ${exp.company}, I have been responsible for leading product initiatives and developing advanced software systems. Specifically, I led a cross-functional squad to deploy a premium AI writing assistant and optimized database structures, resulting in significant boosts to user engagement.`;
    } else {
      experienceSnippet = `Over the course of my career, I have developed extensive experience building modular web architectures, managing product lifecycles, and collaborating with cross-functional design and development teams to ship client-facing applications.`;
    }

    // Draft the cover letter
    const letter = `Naomie Cabon
Paris, France
naomie.cabon@example.com
${cv.phone || '+33 6 12 34 56 78'}

${dateStr}

Hiring Team
${job.company}
${job.location || 'Paris, France'}

Subject: Application for ${job.title}

Dear Hiring Team at ${job.company},

I am writing to express my strong interest in the ${job.title} vacancy. With my proven experience as a ${cv.title || 'Senior Full-Stack Developer & Product Manager'} and a track record of driving technical and product outcomes, I am excited about the opportunity to contribute to your team.

The requirements outlined in your job description resonate deeply with my background. I have spent years mastering skills such as ${matchedSkills.join(', ')}. ${experienceSnippet} 

What attracts me most to ${job.company} is your commitment to technical quality and user experience. I thrive in collaborative environments where engineering capabilities are directly aligned with core business and product objectives. I am confident that my technical skills in full-stack architecture combined with my user-centric product mindset will add immediate value to your current projects.

Thank you for reviewing my profile and credentials. I would welcome the opportunity to discuss how my experience and skill sets match your needs in a future conversation.

Sincerely,

Naomie Cabon`;

    // Save generated cover letter to the database
    const jobIndex = db.jobs.findIndex(j => j.id === jobId);
    db.jobs[jobIndex].coverLetter = letter;
    saveDb(db);

    return NextResponse.json({ success: true, coverLetter: letter });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
