"use client";

import React, { useState, useEffect } from 'react';
import { 
  Briefcase, 
  Search, 
  Mail, 
  FileText, 
  Settings, 
  Cpu, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  RefreshCw, 
  ChevronRight, 
  ArrowRight,
  Send,
  PlusCircle,
  FileCode,
  MapPin,
  ExternalLink,
  Award,
  Layers,
  Sparkles,
  Info
} from 'lucide-react';

export default function Dashboard() {
  // Core states
  const [db, setDb] = useState({ jobs: [], settings: {}, applications: [] });
  const [cv, setCv] = useState({ name: "Naomie Cabon", skills: {}, experience: [], education: [] });
  const [activeTab, setActiveTab] = useState('jobs');
  const [selectedJob, setSelectedJob] = useState(null);
  
  // UI filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [minGrade, setMinGrade] = useState(1);
  const [selectedSource, setSelectedSource] = useState('All');
  
  // Loading states
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [isDrafting, setIsDrafting] = useState(false);
  const [isSending, setIsSending] = useState(false);
  
  // Application Console forms
  const [dispatchRecipient, setDispatchRecipient] = useState('');
  const [dispatchSubject, setDispatchSubject] = useState('');
  const [dispatchLetter, setDispatchLetter] = useState('');
  const [dispatchLogs, setDispatchLogs] = useState('');
  
  // Notification banner
  const [notification, setNotification] = useState(null);

  // Manual job adding form state
  const [showAddJobModal, setShowAddJobModal] = useState(false);
  const [newManualJob, setNewManualJob] = useState({
    title: '',
    company: '',
    location: '',
    source: 'Welcome to the Jungle',
    url: '',
    description: ''
  });

  // Fetch initial database state
  const fetchData = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/jobs');
      const data = await res.json();
      if (data.success) {
        setDb(data.db);
        setCv(data.cv);
        
        // Auto-select first job if available
        if (data.db.jobs && data.db.jobs.length > 0) {
          setSelectedJob(data.db.jobs[0]);
          
          // Seed dispatcher form
          setDispatchRecipient(data.db.jobs[0].company.toLowerCase().replace(/\s+/g, '') + '@example.com');
          setDispatchSubject(`Application for ${data.db.jobs[0].title} - Naomie Cabon`);
          setDispatchLetter(data.db.jobs[0].coverLetter || '');
        }
      }
    } catch (err) {
      showNotice("Error fetching data", "error");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const showNotice = (message, type = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  // Trigger Scheduled Task Crawler immediately
  const handleRunCrawler = async () => {
    try {
      setIsSearching(true);
      const res = await fetch('/api/cron');
      const data = await res.json();
      if (data.success) {
        showNotice(`Agent found and graded ${data.newJobsAdded} new matching jobs!`, "success");
        fetchData();
      } else {
        showNotice(`Crawl failed: ${data.error}`, "error");
      }
    } catch (err) {
      showNotice("Failed to run scraping agent", "error");
    } finally {
      setIsSearching(false);
    }
  };

  // Select job and sync dispatcher form state
  const handleSelectJob = (job) => {
    setSelectedJob(job);
    setDispatchRecipient(job.company.toLowerCase().replace(/\s+/g, '') + '@example.com');
    setDispatchSubject(`Application for ${job.title} - Naomie Cabon`);
    setDispatchLetter(job.coverLetter || '');
  };

  // Update a job status (Dismiss or reset to Pending)
  const handleUpdateJobStatus = async (jobId, status) => {
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateJobStatus', payload: { jobId, status } })
      });
      const data = await res.json();
      if (data.success) {
        showNotice(`Job marked as ${status}.`, "success");
        // Update local state without full reload
        setDb(prev => {
          const updatedJobs = prev.jobs.map(j => j.id === jobId ? { ...j, status } : j);
          return { ...prev, jobs: updatedJobs };
        });
        if (selectedJob && selectedJob.id === jobId) {
          setSelectedJob(prev => ({ ...prev, status }));
        }
      }
    } catch (err) {
      showNotice("Failed to update status", "error");
    }
  };

  // Generate Custom Cover Letter via API
  const handleGenerateCoverLetter = async (jobId) => {
    try {
      setIsDrafting(true);
      const res = await fetch('/api/generate-cover-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId })
      });
      const data = await res.json();
      if (data.success) {
        showNotice("Cover letter drafted based on your CV highlights!", "success");
        // Update state
        setDb(prev => {
          const updatedJobs = prev.jobs.map(j => j.id === jobId ? { ...j, coverLetter: data.coverLetter } : j);
          return { ...prev, jobs: updatedJobs };
        });
        setSelectedJob(prev => ({ ...prev, coverLetter: data.coverLetter }));
        setDispatchLetter(data.coverLetter);
      }
    } catch (err) {
      showNotice("Failed to generate cover letter", "error");
    } finally {
      setIsDrafting(false);
    }
  };

  // Save modified cover letter
  const handleSaveCoverLetter = async () => {
    if (!selectedJob) return;
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'updateJobCoverLetter',
          payload: { jobId: selectedJob.id, coverLetter: dispatchLetter }
        })
      });
      const data = await res.json();
      if (data.success) {
        showNotice("Cover letter changes saved successfully.", "success");
        setDb(prev => {
          const updatedJobs = prev.jobs.map(j => j.id === selectedJob.id ? { ...j, coverLetter: dispatchLetter } : j);
          return { ...prev, jobs: updatedJobs };
        });
        setSelectedJob(prev => ({ ...prev, coverLetter: dispatchLetter }));
      }
    } catch (err) {
      showNotice("Failed to save changes", "error");
    }
  };

  // Dispatch Application via Gmail SMTP API
  const handleSendApplication = async () => {
    if (!selectedJob) return;
    try {
      setIsSending(true);
      setDispatchLogs("Initializing SMTP client connection...\n");
      
      const res = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId: selectedJob.id,
          recipientEmail: dispatchRecipient,
          subject: dispatchSubject,
          coverLetter: dispatchLetter
        })
      });
      const data = await res.json();
      if (data.success) {
        setDispatchLogs(prev => prev + `Connection established. Sending handshakes...\n` + data.log + `\n\nDISPATCH COMPLETE: Status Approved.`);
        showNotice("Application sent successfully!", "success");
        fetchData(); // Reload to fetch application logs
      } else {
        setDispatchLogs(prev => prev + `ERROR:\n` + data.error);
        showNotice(`Failed to send: ${data.error}`, "error");
      }
    } catch (err) {
      showNotice("Email dispatch failed", "error");
      setDispatchLogs(prev => prev + `CRITICAL ERROR: Failed to connect to server.`);
    } finally {
      setIsSending(false);
    }
  };

  // Handle saving CV Settings
  const handleSaveCv = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateCv', payload: cv })
      });
      const data = await res.json();
      if (data.success) {
        showNotice("Naomie's CV settings saved and updated.", "success");
      }
    } catch (err) {
      showNotice("Failed to update CV", "error");
    }
  };

  // Handle saving search criteria settings
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateSettings', payload: db.settings })
      });
      const data = await res.json();
      if (data.success) {
        showNotice("Search parameters and configurations saved.", "success");
      }
    } catch (err) {
      showNotice("Failed to save settings", "error");
    }
  };

  // Add manually found job
  const handleAddManualJob = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'addManualJob', payload: newManualJob })
      });
      const data = await res.json();
      if (data.success) {
        showNotice("New job successfully added and compatibility scored!", "success");
        setShowAddJobModal(false);
        setNewManualJob({
          title: '',
          company: '',
          location: '',
          source: 'Welcome to the Jungle',
          url: '',
          description: ''
        });
        fetchData();
      }
    } catch (err) {
      showNotice("Failed to add manual job", "error");
    }
  };

  // Score visual styles matching Grade
  const getGradeColor = (grade) => {
    if (grade >= 9) return { text: '#10b981', border: 'rgba(16, 185, 129, 0.4)', bg: 'rgba(16, 185, 129, 0.08)' };
    if (grade >= 7) return { text: '#f59e0b', border: 'rgba(245, 158, 11, 0.4)', bg: 'rgba(245, 158, 11, 0.08)' };
    return { text: '#f43f5e', border: 'rgba(244, 63, 94, 0.4)', bg: 'rgba(244, 63, 94, 0.08)' };
  };

  // Filter jobs based on active search options
  const filteredJobs = db.jobs ? db.jobs.filter(job => {
    const matchesSearch = job.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          job.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          job.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesGrade = job.grade >= minGrade;
    const matchesSource = selectedSource === 'All' || job.source === selectedSource;
    return matchesSearch && matchesGrade && matchesSource;
  }) : [];

  // Active metrics
  const totalJobs = db.jobs ? db.jobs.length : 0;
  const highMatches = db.jobs ? db.jobs.filter(j => j.grade >= 8).length : 0;
  const lettersDrafted = db.jobs ? db.jobs.filter(j => j.coverLetter).length : 0;
  const applicationsSent = db.applications ? db.applications.length : 0;

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '24px 16px' }}>
      
      {/* Toast Notifications */}
      {notification && (
        <div style={{
          position: 'fixed',
          top: '24px',
          right: '24px',
          zIndex: 999,
          padding: '16px 24px',
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          boxShadow: '0 10px 25px rgba(0,0,0,0.4)',
          background: notification.type === 'error' ? 'rgba(244, 63, 94, 0.9)' : 'rgba(139, 92, 246, 0.9)',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          color: '#fff',
          transition: 'all 0.3s ease'
        }}>
          {notification.type === 'error' ? <XCircle size={20} /> : <CheckCircle size={20} />}
          <span style={{ fontWeight: 500 }}>{notification.message}</span>
        </div>
      )}

      {/* Main Header glass panel */}
      <header className="glass-panel glow-card-violet animate-glow" style={{ padding: '24px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Cpu style={{ color: 'var(--color-cyan)' }} size={24} />
              <span style={{ 
                background: 'linear-gradient(90deg, #a78bfa, var(--color-cyan))',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                fontWeight: 800,
                fontSize: '0.85rem',
                textTransform: 'uppercase',
                letterSpacing: '1.5px'
              }}>Autonomous Recruitment Suite</span>
            </div>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#fff', marginTop: '4px' }}>
              Job Hunter Agent <span style={{ color: 'var(--color-violet)' }}>for Naomie</span>
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginTop: '4px' }}>
              Scheduled crawler scans and evaluates targets 4x daily against your professional CV criteria.
            </p>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: 'var(--text-secondary)', background: 'rgba(255, 255, 255, 0.05)', padding: '6px 12px', borderRadius: '20px', border: '1px solid var(--border-glass)' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--color-emerald)', display: 'inline-block' }}></span>
              Scheduled: 4x/day
            </span>
            
            <button 
              onClick={handleRunCrawler}
              disabled={isSearching}
              className="glass-btn glass-btn-primary"
            >
              {isSearching ? <RefreshCw className="spin" size={16} /> : <Cpu size={16} />}
              {isSearching ? 'Agent Searching...' : 'Run Search Agent'}
            </button>
          </div>
        </div>
      </header>

      {/* KPI Metrics Dashboard Grid */}
      <section className="metrics-grid" style={{ marginBottom: '24px' }}>
        <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ padding: '12px', borderRadius: '12px', background: 'rgba(6, 182, 212, 0.1)', color: 'var(--color-cyan)' }}>
            <Briefcase size={24} />
          </div>
          <div>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 500 }}>Jobs Graded</span>
            <h3 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fff', marginTop: '2px' }}>{totalJobs}</h3>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ padding: '12px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--color-emerald)' }}>
            <Award size={24} />
          </div>
          <div>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 500 }}>High Matches (8+)</span>
            <h3 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fff', marginTop: '2px' }}>{highMatches}</h3>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ padding: '12px', borderRadius: '12px', background: 'rgba(139, 92, 246, 0.1)', color: 'var(--color-violet)' }}>
            <FileText size={24} />
          </div>
          <div>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 500 }}>Letters Drafted</span>
            <h3 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fff', marginTop: '2px' }}>{lettersDrafted}</h3>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ padding: '12px', borderRadius: '12px', background: 'rgba(6, 182, 212, 0.1)', color: 'var(--color-cyan)' }}>
            <Mail size={24} />
          </div>
          <div>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 500 }}>Applications Sent</span>
            <h3 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fff', marginTop: '2px' }}>{applicationsSent}</h3>
          </div>
        </div>
      </section>

      {/* Main Grid container */}
      <div className="dashboard-container">
        
        {/* Navigation Sidebar glass panel */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="glass-panel" style={{ padding: '16px' }}>
            <h4 style={{ color: '#fff', fontSize: '0.85rem', fontWeight: 600, paddingBottom: '12px', borderBottom: '1px solid var(--border-glass)', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '1px' }}>Navigation</h4>
            
            <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button 
                onClick={() => setActiveTab('jobs')}
                className={`glass-tab ${activeTab === 'jobs' ? 'active' : ''}`}
                style={{ textAlign: 'left', justifyContent: 'flex-start', padding: '12px' }}
              >
                <Layers size={18} />
                <span>Job Matches feed</span>
              </button>

              <button 
                onClick={() => setActiveTab('dispatcher')}
                className={`glass-tab ${activeTab === 'dispatcher' ? 'active' : ''}`}
                style={{ textAlign: 'left', justifyContent: 'flex-start', padding: '12px' }}
              >
                <Mail size={18} />
                <span>Email Dispatcher</span>
              </button>

              <button 
                onClick={() => setActiveTab('settings')}
                className={`glass-tab ${activeTab === 'settings' ? 'active' : ''}`}
                style={{ textAlign: 'left', justifyContent: 'flex-start', padding: '12px' }}
              >
                <Settings size={18} />
                <span>CV & Criteria Settings</span>
              </button>

              <button 
                onClick={() => setActiveTab('applications')}
                className={`glass-tab ${activeTab === 'applications' ? 'active' : ''}`}
                style={{ textAlign: 'left', justifyContent: 'flex-start', padding: '12px' }}
              >
                <CheckCircle size={18} />
                <span>Applications Logs</span>
              </button>
            </nav>
          </div>

          {/* CV Seed Mini Preview */}
          <div className="glass-panel" style={{ padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <Sparkles size={16} style={{ color: 'var(--color-amber)' }} />
              <h4 style={{ color: '#fff', fontSize: '0.85rem', fontWeight: 600 }}>Active Profile</h4>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-glass)' }}>
              <h5 style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>{cv.name}</h5>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>{cv.title || 'Senior Full-Stack Developer'}</p>
              
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '8px' }}>
                {cv.skills?.frontend?.slice(0, 3).map((skill, i) => (
                  <span key={i} style={{ fontSize: '0.65rem', background: 'rgba(139, 92, 246, 0.1)', border: '1px solid rgba(139, 92, 246, 0.2)', padding: '2px 6px', borderRadius: '4px', color: '#c084fc' }}>{skill}</span>
                ))}
                {cv.skills?.backend?.slice(0, 2).map((skill, i) => (
                  <span key={i} style={{ fontSize: '0.65rem', background: 'rgba(6, 182, 212, 0.1)', border: '1px solid rgba(6, 182, 212, 0.2)', padding: '2px 6px', borderRadius: '4px', color: '#22d3ee' }}>{skill}</span>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Content Pane */}
        <main>
          {isLoading ? (
            <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 24px', gap: '16px' }}>
              <RefreshCw className="spin" size={36} style={{ color: 'var(--color-cyan)' }} />
              <p style={{ color: 'var(--text-secondary)' }}>Synchronizing recruitment database...</p>
            </div>
          ) : (
            <>
              {/* TAB 1: JOB MATCHES FEED */}
              {activeTab === 'jobs' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '24px' }}>
                  
                  {/* Filters Header glass panel */}
                  <div className="glass-panel" style={{ padding: '16px', display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', gap: '12px', flex: 1, minWidth: '280px' }}>
                      <div style={{ position: 'relative', flex: 1 }}>
                        <Search style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} size={16} />
                        <input 
                          type="text"
                          placeholder="Search titles, companies or descriptions..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="glass-input"
                          style={{ width: '100%', paddingLeft: '38px' }}
                        />
                      </div>
                    </div>
                    
                    <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Min Fit:</span>
                        <select 
                          value={minGrade}
                          onChange={(e) => setMinGrade(Number(e.target.value))}
                          className="glass-input"
                          style={{ padding: '8px 12px', cursor: 'pointer' }}
                        >
                          <option value="1">All Grades</option>
                          <option value="7">7+ (Good Match)</option>
                          <option value="8">8+ (Strong Match)</option>
                          <option value="9">9+ (Exceptional Fit)</option>
                        </select>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Site:</span>
                        <select 
                          value={selectedSource}
                          onChange={(e) => setSelectedSource(e.target.value)}
                          className="glass-input"
                          style={{ padding: '8px 12px', cursor: 'pointer' }}
                        >
                          <option value="All">All Channels</option>
                          <option value="Welcome to the Jungle">Welcome to the Jungle</option>
                          <option value="APEC">APEC</option>
                          <option value="Indeed">Indeed</option>
                          <option value="LinkedIn">LinkedIn</option>
                          <option value="Glassdoor">Glassdoor</option>
                        </select>
                      </div>

                      <button 
                        onClick={() => setShowAddJobModal(true)}
                        className="glass-btn glass-btn-secondary"
                        style={{ padding: '8px 16px' }}
                      >
                        <PlusCircle size={16} />
                        <span>Add Manual Job</span>
                      </button>
                    </div>
                  </div>

                  {/* Left Feed + Right Detail Split Layout */}
                  <div style={{ display: 'grid', gridTemplateColumns: '400px 1fr', gap: '24px' }} className="split-grid">
                    
                    {/* Job Cards column */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '700px', overflowY: 'auto', paddingRight: '4px' }}>
                      {filteredJobs.length === 0 ? (
                        <div className="glass-panel" style={{ padding: '40px 16px', textAlign: 'center' }}>
                          <AlertCircle size={24} style={{ color: 'var(--text-muted)', marginBottom: '8px' }} />
                          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>No graded matches found.</p>
                          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '4px' }}>Refine your search queries or trigger search agent.</p>
                        </div>
                      ) : (
                        filteredJobs.map((job) => {
                          const theme = getGradeColor(job.grade);
                          const isSelected = selectedJob && selectedJob.id === job.id;
                          return (
                            <div 
                              key={job.id}
                              onClick={() => handleSelectJob(job)}
                              className={`glass-panel job-card ${isSelected ? 'job-card-active' : ''}`}
                              style={{ 
                                padding: '16px', 
                                cursor: 'pointer',
                                borderLeft: `4px solid ${isSelected ? 'var(--color-violet)' : theme.border}`
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                                <div>
                                  <h4 style={{ color: '#fff', fontSize: '0.95rem', fontWeight: 600 }}>{job.title}</h4>
                                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 500 }}>{job.company}</span>
                                </div>
                                <span className="score-badge" style={{ 
                                  color: theme.text,
                                  border: `1px solid ${theme.border}`,
                                  background: theme.bg,
                                  width: '32px',
                                  height: '32px',
                                  fontSize: '0.9rem'
                                }}>
                                  {job.grade}
                                </span>
                              </div>

                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <MapPin size={12} />
                                  {job.location.split('(')[0].trim()}
                                </span>
                                <span>{job.source}</span>
                              </div>

                              <div style={{ display: 'flex', gap: '6px', marginTop: '12px', flexWrap: 'wrap' }}>
                                <span style={{ 
                                  fontSize: '0.7rem', 
                                  padding: '2px 8px', 
                                  borderRadius: '12px',
                                  background: job.status === 'applied' ? 'rgba(16,185,129,0.1)' : job.status === 'dismissed' ? 'rgba(244,63,94,0.1)' : 'rgba(255,255,255,0.05)',
                                  color: job.status === 'applied' ? 'var(--color-emerald)' : job.status === 'dismissed' ? 'var(--color-rose)' : 'var(--text-secondary)',
                                  border: `1px solid ${job.status === 'applied' ? 'rgba(16,185,129,0.2)' : job.status === 'dismissed' ? 'rgba(244,63,94,0.2)' : 'var(--border-glass)'}`
                                }}>
                                  {job.status}
                                </span>
                                {job.coverLetter && (
                                  <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: '12px', background: 'rgba(139,92,246,0.1)', color: '#c084fc', border: '1px solid rgba(139,92,246,0.2)' }}>
                                    Letter Drafted
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Job details column */}
                    <div>
                      {selectedJob ? (
                        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                          
                          {/* Details Header */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border-glass)', paddingBottom: '20px', gap: '16px' }}>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-cyan)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{selectedJob.source}</span>
                                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>•</span>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Scanned {new Date(selectedJob.publishedDate).toLocaleDateString()}</span>
                              </div>
                              <h2 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#fff', marginTop: '6px' }}>{selectedJob.title}</h2>
                              <h4 style={{ color: 'var(--text-secondary)', fontSize: '1rem', fontWeight: 500, marginTop: '2px' }}>{selectedJob.company}</h4>
                              
                              <p style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '8px' }}>
                                <MapPin size={14} />
                                {selectedJob.location}
                              </p>
                            </div>

                            <div style={{ textAlign: 'center' }}>
                              <div style={{ 
                                width: '64px',
                                height: '64px',
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                border: `2px solid ${getGradeColor(selectedJob.grade).border}`,
                                background: getGradeColor(selectedJob.grade).bg,
                                color: getGradeColor(selectedJob.grade).text,
                                fontSize: '1.5rem',
                                fontWeight: 800
                              }}>
                                {selectedJob.grade}
                              </div>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginTop: '6px', fontWeight: 500 }}>Fit Score</span>
                            </div>
                          </div>

                          {/* Quick Operations bar */}
                          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                            <button 
                              onClick={() => handleGenerateCoverLetter(selectedJob.id)}
                              disabled={isDrafting}
                              className="glass-btn glass-btn-primary"
                              style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                            >
                              {isDrafting ? <RefreshCw className="spin" size={14} /> : <Sparkles size={14} />}
                              {selectedJob.coverLetter ? 'Re-Draft Letter' : 'Draft Cover Letter'}
                            </button>

                            {selectedJob.coverLetter && (
                              <button 
                                onClick={() => setActiveTab('dispatcher')}
                                className="glass-btn glass-btn-secondary"
                                style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                              >
                                <Send size={14} />
                                <span>Go to Mail Console</span>
                              </button>
                            )}

                            {selectedJob.status === 'pending' ? (
                              <button 
                                onClick={() => handleUpdateJobStatus(selectedJob.id, 'dismissed')}
                                className="glass-btn"
                                style={{ padding: '8px 16px', fontSize: '0.85rem', color: 'var(--color-rose)' }}
                              >
                                <XCircle size={14} />
                                <span>Dismiss Job</span>
                              </button>
                            ) : (
                              <button 
                                onClick={() => handleUpdateJobStatus(selectedJob.id, 'pending')}
                                className="glass-btn"
                                style={{ padding: '8px 16px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}
                              >
                                <RefreshCw size={14} />
                                <span>Restore to Pending</span>
                              </button>
                            )}

                            <a 
                              href={selectedJob.url} 
                              target="_blank" 
                              rel="noreferrer" 
                              className="glass-btn"
                              style={{ padding: '8px 16px', fontSize: '0.85rem', marginLeft: 'auto' }}
                            >
                              <ExternalLink size={14} />
                              <span>View Listing</span>
                            </a>
                          </div>

                          {/* Compatibility Report */}
                          <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-glass)', borderRadius: '12px', padding: '16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                              <Award size={18} style={{ color: 'var(--color-cyan)' }} />
                              <h4 style={{ color: '#fff', fontSize: '0.95rem', fontWeight: 600 }}>AI Agent Compatibility Analysis</h4>
                            </div>
                            
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.5', marginBottom: '12px' }}>
                              {selectedJob.compatibilityReport?.summary}
                            </p>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '12px' }}>
                              <div>
                                <h5 style={{ color: 'var(--color-emerald)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', marginBottom: '8px' }}>Fit Strengths</h5>
                                <ul style={{ paddingLeft: '16px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                  {selectedJob.compatibilityReport?.strengths?.map((str, i) => (
                                    <li key={i} style={{ color: 'var(--text-primary)', fontSize: '0.8rem', lineHeight: '1.4' }}>{str}</li>
                                  ))}
                                </ul>
                              </div>

                              <div>
                                <h5 style={{ color: 'var(--color-rose)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', marginBottom: '8px' }}>Skill Gaps</h5>
                                <ul style={{ paddingLeft: '16px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                  {selectedJob.compatibilityReport?.gaps?.map((gap, i) => (
                                    <li key={i} style={{ color: 'var(--text-primary)', fontSize: '0.8rem', lineHeight: '1.4' }}>{gap}</li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          </div>

                          {/* CV Suggestions */}
                          <div style={{ background: 'rgba(245,158,11,0.03)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: '12px', padding: '16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                              <Info size={16} style={{ color: 'var(--color-amber)' }} />
                              <h4 style={{ color: 'var(--color-amber)', fontSize: '0.9rem', fontWeight: 600 }}>Tailored CV Customization Suggestions</h4>
                            </div>
                            <ul style={{ paddingLeft: '16px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                              {selectedJob.cvSuggestions?.map((sug, i) => (
                                <li key={i} style={{ color: 'var(--text-primary)', fontSize: '0.8rem', lineHeight: '1.4' }}>{sug}</li>
                              ))}
                            </ul>
                          </div>

                          {/* Cover Letter Panel */}
                          {selectedJob.coverLetter && (
                            <div style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '20px' }}>
                              <h4 style={{ color: '#fff', fontSize: '0.95rem', fontWeight: 600, marginBottom: '12px' }}>Generated Cover Letter</h4>
                              <textarea 
                                value={dispatchLetter}
                                onChange={(e) => setDispatchLetter(e.target.value)}
                                className="glass-input"
                                style={{ width: '100%', minHeight: '200px', fontSize: '0.85rem', fontFamily: 'monospace', lineHeight: '1.6' }}
                              />
                              <button 
                                onClick={handleSaveCoverLetter}
                                className="glass-btn"
                                style={{ marginTop: '10px', fontSize: '0.8rem' }}
                              >
                                Save Changes
                              </button>
                            </div>
                          )}

                          {/* Full Job Description */}
                          <div style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '20px' }}>
                            <h4 style={{ color: '#fff', fontSize: '0.95rem', fontWeight: 600, marginBottom: '12px' }}>Job Description</h4>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: '1.6', whiteSpace: 'pre-line' }}>
                              {selectedJob.description}
                            </p>
                          </div>

                        </div>
                      ) : (
                        <div className="glass-panel" style={{ padding: '80px 24px', textAlign: 'center' }}>
                          <AlertCircle size={32} style={{ color: 'var(--text-muted)', marginBottom: '12px' }} />
                          <h3 style={{ color: '#fff', fontWeight: 600 }}>No Job Selected</h3>
                          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '4px' }}>Choose a job card from the matching feed to view details.</p>
                        </div>
                      )}
                    </div>

                  </div>
                </div>
              )}

              {/* TAB 2: EMAIL DISPATCHER */}
              {activeTab === 'dispatcher' && (
                <div className="glass-panel" style={{ padding: '24px' }}>
                  <div style={{ borderBottom: '1px solid var(--border-glass)', paddingBottom: '16px', marginBottom: '24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Mail style={{ color: 'var(--color-violet)' }} size={20} />
                      <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: '#fff' }}>Gmail Application Dispatcher</h2>
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px' }}>
                      Configure headers, finalize covers, and trigger automated delivery logs.
                    </p>
                  </div>

                  {selectedJob ? (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 450px', gap: '24px' }} className="split-grid">
                      
                      {/* Dispatcher Forms */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        
                        {/* Target Info */}
                        <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-cyan)', textTransform: 'uppercase' }}>Target Job</span>
                          <h4 style={{ color: '#fff', fontSize: '1rem', marginTop: '2px' }}>{selectedJob.title}</h4>
                          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>at {selectedJob.company}</p>
                        </div>

                        {/* Recipients */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Recipient Email Address</label>
                          <input 
                            type="email"
                            value={dispatchRecipient}
                            onChange={(e) => setDispatchRecipient(e.target.value)}
                            className="glass-input"
                          />
                        </div>

                        {/* Subject line */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Subject Line Template</label>
                          <input 
                            type="text"
                            value={dispatchSubject}
                            onChange={(e) => setDispatchSubject(e.target.value)}
                            className="glass-input"
                          />
                        </div>

                        {/* Cover letter draft */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Application Cover Letter Draft</label>
                          <textarea 
                            value={dispatchLetter}
                            onChange={(e) => setDispatchLetter(e.target.value)}
                            className="glass-input"
                            style={{ minHeight: '300px', fontSize: '0.85rem', fontFamily: 'monospace', lineHeight: '1.6' }}
                          />
                        </div>

                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                          <button 
                            onClick={handleSendApplication}
                            disabled={isSending || !dispatchLetter}
                            className="glass-btn glass-btn-primary"
                          >
                            {isSending ? <RefreshCw className="spin" size={16} /> : <Send size={16} />}
                            {isSending ? 'Sending Dispatch...' : 'Send Application via Gmail'}
                          </button>
                          
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            * Real email delivery requires GMAIL_PASS environment variable configured.
                          </span>
                        </div>
                      </div>

                      {/* Dispatch Logs Trace Console */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <h4 style={{ color: '#fff', fontSize: '0.9rem', fontWeight: 600 }}>Automated SMTP Dispatch Logs</h4>
                        
                        <div style={{ 
                          background: '#040608', 
                          border: '1px solid var(--border-glass)', 
                          borderRadius: '12px', 
                          padding: '16px', 
                          fontFamily: 'monospace', 
                          fontSize: '0.8rem', 
                          lineHeight: '1.5',
                          color: '#22c55e',
                          minHeight: '400px',
                          whiteSpace: 'pre-wrap',
                          maxHeight: '520px',
                          overflowY: 'auto'
                        }}>
                          {dispatchLogs || 'Console Idle. Trigger email sending to view active telemetry logs.'}
                        </div>
                      </div>

                    </div>
                  ) : (
                    <div style={{ padding: '80px 24px', textAlign: 'center' }}>
                      <AlertCircle size={32} style={{ color: 'var(--text-muted)', marginBottom: '12px' }} />
                      <h3 style={{ color: '#fff' }}>No Active Letter Found</h3>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '4px' }}>Please go to the Job feed and generate a cover letter draft first.</p>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: CV & CRITERIA SETTINGS */}
              {activeTab === 'settings' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '24px' }}>
                  
                  {/* Search Criteria settings glass panel */}
                  <div className="glass-panel" style={{ padding: '24px' }}>
                    <div style={{ borderBottom: '1px solid var(--border-glass)', paddingBottom: '16px', marginBottom: '20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Settings style={{ color: 'var(--color-cyan)' }} size={20} />
                        <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: '#fff' }}>Automated Search Criteria</h2>
                      </div>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px' }}>
                        Configure search target fields and index sources matched by the scraper.
                      </p>
                    </div>

                    <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }} className="split-grid">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Search Keywords (comma separated)</label>
                          <input 
                            type="text"
                            value={db.settings?.criteria?.keywords || ''}
                            onChange={(e) => setDb(prev => ({
                              ...prev,
                              settings: {
                                ...prev.settings,
                                criteria: { ...prev.settings.criteria, keywords: e.target.value }
                              }
                            }))}
                            className="glass-input"
                          />
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Target Locations (comma separated)</label>
                          <input 
                            type="text"
                            value={db.settings?.criteria?.locations || ''}
                            onChange={(e) => setDb(prev => ({
                              ...prev,
                              settings: {
                                ...prev.settings,
                                criteria: { ...prev.settings.criteria, locations: e.target.value }
                              }
                            }))}
                            className="glass-input"
                          />
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Monitored Sites / Channels</label>
                        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginTop: '4px' }}>
                          {['Welcome to the Jungle', 'APEC', 'Indeed', 'LinkedIn', 'Glassdoor'].map((site) => {
                            const isChecked = db.settings?.criteria?.sites?.includes(site);
                            return (
                              <label key={site} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', cursor: 'pointer' }}>
                                <input 
                                  type="checkbox"
                                  checked={isChecked || false}
                                  onChange={(e) => {
                                    const currentSites = db.settings?.criteria?.sites || [];
                                    const updated = e.target.checked 
                                      ? [...currentSites, site]
                                      : currentSites.filter(s => s !== site);
                                    setDb(prev => ({
                                      ...prev,
                                      settings: {
                                        ...prev.settings,
                                        criteria: { ...prev.settings.criteria, sites: updated }
                                      }
                                    }));
                                  }}
                                  style={{ accentColor: 'var(--color-violet)' }}
                                />
                                <span style={{ color: 'var(--text-primary)' }}>{site}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      <button type="submit" className="glass-btn glass-btn-primary" style={{ alignSelf: 'flex-start' }}>
                        Save Criteria Configs
                      </button>
                    </form>
                  </div>

                  {/* CV Profile management glass panel */}
                  <div className="glass-panel" style={{ padding: '24px' }}>
                    <div style={{ borderBottom: '1px solid var(--border-glass)', paddingBottom: '16px', marginBottom: '20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <FileCode style={{ color: 'var(--color-violet)' }} size={20} />
                        <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: '#fff' }}>Naomie's CV Profile Credentials</h2>
                      </div>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px' }}>
                        Maintain core experience and competency sets analyzed by grading matrix.
                      </p>
                    </div>

                    <form onSubmit={handleSaveCv} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }} className="split-grid">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Full Name</label>
                          <input 
                            type="text"
                            value={cv.name || ''}
                            onChange={(e) => setCv(prev => ({ ...prev, name: e.target.value }))}
                            className="glass-input"
                          />
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Professional Title</label>
                          <input 
                            type="text"
                            value={cv.title || ''}
                            onChange={(e) => setCv(prev => ({ ...prev, title: e.target.value }))}
                            className="glass-input"
                          />
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Professional Summary</label>
                        <textarea 
                          value={cv.summary || ''}
                          onChange={(e) => setCv(prev => ({ ...prev, summary: e.target.value }))}
                          className="glass-input"
                          style={{ minHeight: '100px', fontSize: '0.85rem', lineHeight: '1.5' }}
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }} className="split-grid">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Frontend Skills (comma separated)</label>
                          <input 
                            type="text"
                            value={cv.skills?.frontend?.join(', ') || ''}
                            onChange={(e) => setCv(prev => ({
                              ...prev,
                              skills: { ...prev.skills, frontend: e.target.value.split(',').map(s => s.trim()) }
                            }))}
                            className="glass-input"
                          />
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Backend Skills (comma separated)</label>
                          <input 
                            type="text"
                            value={cv.skills?.backend?.join(', ') || ''}
                            onChange={(e) => setCv(prev => ({
                              ...prev,
                              skills: { ...prev.skills, backend: e.target.value.split(',').map(s => s.trim()) }
                            }))}
                            className="glass-input"
                          />
                        </div>
                      </div>

                      <button type="submit" className="glass-btn glass-btn-secondary" style={{ alignSelf: 'flex-start' }}>
                        Save and Update CV
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {/* TAB 4: APPLICATIONS LOG */}
              {activeTab === 'applications' && (
                <div className="glass-panel" style={{ padding: '24px' }}>
                  <div style={{ borderBottom: '1px solid var(--border-glass)', paddingBottom: '16px', marginBottom: '24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <CheckCircle style={{ color: 'var(--color-emerald)' }} size={20} />
                      <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: '#fff' }}>Applications Sent History Logs</h2>
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px' }}>
                      Tracks absolute records of submitted profiles, SMTP status indexes, and responses.
                    </p>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {db.applications && db.applications.length > 0 ? (
                      db.applications.map((app) => (
                        <div 
                          key={app.id}
                          style={{ 
                            background: 'rgba(255, 255, 255, 0.02)',
                            border: '1px solid var(--border-glass)',
                            borderRadius: '12px',
                            padding: '16px'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                            <div>
                              <h4 style={{ color: '#fff', fontSize: '1rem', fontWeight: 600 }}>{app.jobTitle}</h4>
                              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{app.company} • Recipient: <span style={{ fontFamily: 'monospace' }}>{app.recipient}</span></p>
                              
                              <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '8px' }}>
                                Sent on: {new Date(app.sentDate).toLocaleString()}
                              </p>
                            </div>

                            <span style={{ 
                              fontSize: '0.75rem', 
                              padding: '4px 12px', 
                              borderRadius: '12px',
                              background: app.status === 'sent' ? 'rgba(16,185,129,0.1)' : 'rgba(6,182,212,0.1)',
                              color: app.status === 'sent' ? 'var(--color-emerald)' : 'var(--color-cyan)',
                              border: `1px solid ${app.status === 'sent' ? 'rgba(16,185,129,0.2)' : 'rgba(6,182,212,0.2)'}`,
                              fontWeight: 500
                            }}>
                              {app.status === 'sent' ? 'Gmail SMTP' : 'Queued (Simulated)'}
                            </span>
                          </div>

                          {app.logs && (
                            <div style={{ marginTop: '12px', background: '#000', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
                              <span style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'monospace', marginBottom: '4px' }}>SMTP Handshake Telemetry:</span>
                              <pre style={{ color: '#86efac', fontFamily: 'monospace', fontSize: '0.75rem', whiteSpace: 'pre-wrap' }}>{app.logs}</pre>
                            </div>
                          )}
                        </div>
                      ))
                    ) : (
                      <div style={{ padding: '60px 24px', textAlign: 'center' }}>
                        <AlertCircle size={28} style={{ color: 'var(--text-muted)', marginBottom: '8px' }} />
                        <p style={{ color: 'var(--text-secondary)' }}>No applications logged.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

            </>
          )}
        </main>

      </div>

      {/* Manual Add Job Modal */}
      {showAddJobModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '16px'
        }}>
          <div className="glass-panel" style={{
            background: 'rgba(15, 18, 24, 0.95)',
            border: '1px solid rgba(255,255,255,0.15)',
            maxWidth: '600px',
            width: '100%',
            padding: '24px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.5)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px', marginBottom: '20px' }}>
              <h3 style={{ color: '#fff', fontSize: '1.2rem', fontWeight: 700 }}>Add Manually Discovered Job</h3>
              <button 
                onClick={() => setShowAddJobModal(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '1.25rem' }}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleAddManualJob} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }} className="split-grid">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Job Title *</label>
                  <input 
                    type="text" 
                    required 
                    value={newManualJob.title}
                    onChange={(e) => setNewManualJob(prev => ({ ...prev, title: e.target.value }))}
                    className="glass-input" 
                  />
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Company *</label>
                  <input 
                    type="text" 
                    required 
                    value={newManualJob.company}
                    onChange={(e) => setNewManualJob(prev => ({ ...prev, company: e.target.value }))}
                    className="glass-input" 
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }} className="split-grid">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Location *</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Paris, Remote" 
                    required 
                    value={newManualJob.location}
                    onChange={(e) => setNewManualJob(prev => ({ ...prev, location: e.target.value }))}
                    className="glass-input" 
                  />
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Source Site *</label>
                  <select 
                    value={newManualJob.source}
                    onChange={(e) => setNewManualJob(prev => ({ ...prev, source: e.target.value }))}
                    className="glass-input"
                  >
                    <option value="Welcome to the Jungle">Welcome to the Jungle</option>
                    <option value="APEC">APEC</option>
                    <option value="Indeed">Indeed</option>
                    <option value="LinkedIn">LinkedIn</option>
                    <option value="Glassdoor">Glassdoor</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Listing URL *</label>
                <input 
                  type="url" 
                  required 
                  value={newManualJob.url}
                  onChange={(e) => setNewManualJob(prev => ({ ...prev, url: e.target.value }))}
                  className="glass-input" 
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Job Description / Core Highlights *</label>
                <textarea 
                  required 
                  rows={4}
                  value={newManualJob.description}
                  onChange={(e) => setNewManualJob(prev => ({ ...prev, description: e.target.value }))}
                  className="glass-input"
                  style={{ fontSize: '0.85rem', lineHeight: '1.5' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '10px' }}>
                <button 
                  type="button" 
                  onClick={() => setShowAddJobModal(false)}
                  className="glass-btn"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="glass-btn glass-btn-primary"
                >
                  Grade & Save Match
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSS overrides for styling */}
      <style jsx global>{`
        .spin {
          animation: spin 1.2s linear infinite;
        }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @media (max-width: 768px) {
          .split-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>

    </div>
  );
}
