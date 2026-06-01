import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { getDb, saveDb } from '../../../lib/db';

export async function POST(req) {
  try {
    const { jobId, recipientEmail, subject, coverLetter } = await req.json();
    const db = getDb();

    const job = db.jobs.find(j => j.id === jobId);
    if (!job) {
      return NextResponse.json({ success: false, error: 'Job not found' }, { status: 404 });
    }

    // Check environment variables for Gmail SMTP
    const gmailUser = process.env.GMAIL_USER || db.settings?.emailConfig?.fromEmail;
    const gmailPass = process.env.GMAIL_PASS; // App Password

    let emailSentSuccessfully = false;
    let logMessage = "";

    if (gmailUser && gmailPass && gmailPass !== 'YOUR_GMAIL_APP_PASSWORD') {
      // Setup actual SMTP Transporter
      try {
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: gmailUser,
            pass: gmailPass
          }
        });

        const mailOptions = {
          from: `"${db.settings?.emailConfig?.fromName || 'Naomie Cabon'}" <${gmailUser}>`,
          to: recipientEmail,
          subject: subject,
          text: coverLetter,
          // In a real application, you can attach CV file here:
          // attachments: [{ filename: 'Naomie_Cabon_CV.pdf', path: './data/cv.json' }]
        };

        const info = await transporter.sendMail(mailOptions);
        emailSentSuccessfully = true;
        logMessage = `Email successfully dispatched via Gmail SMTP! Message ID: ${info.messageId}`;
      } catch (err) {
        return NextResponse.json({
          success: false,
          error: `SMTP Connection Failed: ${err.message}. Please verify your Gmail address and Google App Password.`
        }, { status: 500 });
      }
    } else {
      // Sandbox Simulator Mode (No credentials set)
      await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate SMTP handshakes delay
      emailSentSuccessfully = true;
      logMessage = `[SIMULATION MODE] Application email generated and dispatched to local SMTP queue.\n` +
                   `- Sender: "${db.settings?.emailConfig?.fromName || 'Naomie Cabon'}" <${gmailUser || 'naomie.cabon@example.com'}>\n` +
                   `- Recipient: <${recipientEmail}>\n` +
                   `- Subject: "${subject}"\n` +
                   `- Status: Queued & Simulation Sent (Configure GMAIL_PASS in .env to send real emails via Gmail).`;
    }

    if (emailSentSuccessfully) {
      // Update job status to 'applied'
      const jobIndex = db.jobs.findIndex(j => j.id === jobId);
      if (jobIndex > -1) {
        db.jobs[jobIndex].status = 'applied';
      }

      // Record in applications logs
      const newApp = {
        id: `app_${Date.now()}`,
        jobId: jobId,
        jobTitle: job.title,
        company: job.company,
        recipient: recipientEmail,
        subject: subject,
        sentDate: new Date().toISOString(),
        status: gmailPass ? 'sent' : 'simulated',
        logs: logMessage
      };

      db.applications = db.applications || [];
      db.applications.unshift(newApp);
      saveDb(db);

      return NextResponse.json({
        success: true,
        message: 'Application processed successfully',
        app: newApp,
        log: logMessage
      });
    }

    return NextResponse.json({ success: false, error: 'Failed to process application' }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
