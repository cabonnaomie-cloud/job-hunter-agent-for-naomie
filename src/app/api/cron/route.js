import { NextResponse } from 'next/server';
import { getDb, saveDb, getCv } from '../../../lib/db';

// Digital Marketing & Paid Media Job templates matching Naomie's real background
const JOB_TEMPLATES = [
  {
    title: "Traffic Manager & Acquisition Specialist",
    company: "Ad's up Consulting",
    location: "Paris, France (Hybrid)",
    source: "Welcome to the Jungle",
    description: "Ad's up recrute un Traffic Manager senior pour accompagner la croissance de nos clients e-commerce et lead generation. Sous la responsabilité du Head of Performance, vous pilotez des budgets d'acquisition sur les leviers Google Ads (Search, Shopping, Display) et Meta Ads (Facebook, Instagram). Vous élaborez des reportings réguliers, analysez les performances (CPA, ROI) et proposez des optimisations créatives.",
    skills: ["Google Ads", "Meta Ads", "Optimisation de campagnes", "Reporting", "Analyse de performance", "SEA"]
  },
  {
    title: "Chargé d'Acquisition & Analytics",
    company: "Havas Media Group",
    location: "Paris, France",
    source: "APEC",
    description: "Rejoignez le pôle d'acquisition d'Havas Media. Vous assisterez les consultants dans la conception et l'analyse de campagnes SEA et Paid Social (Snapchat Ads, TikTok Ads, Pinterest Ads) pour notre portefeuille de clients Premium. Une maîtrise rigoureuse de la structure de comptes de mots-clés et des outils de dashboarding est demandée.",
    skills: ["SEA", "Google Ads", "Meta Ads", "TikTok Ads", "Snapchat Ads", "Reporting", "Analyse de performance"]
  },
  {
    title: "Digital Marketing & Community Specialist",
    company: "Garmin France",
    location: "Nanterre, France",
    source: "Indeed",
    description: "Garmin recrute pour son pôle Grand Public. Vos missions : animation des réseaux sociaux (Garmin France, Garmin Marine), coordination des plans éditoriaux du blog, création de jeux concours originaux et gestion des newsletters (via Eblaster). Traduction occasionnelle de documentations marketing globales.",
    skills: ["Community Management", "Gestion des réseaux sociaux", "Création de contenu", "Blogging", "Eblaster", "Jeux concours"]
  },
  {
    title: "Paid Media Lead (ASEAN Growth)",
    company: "Gojek Indonesia",
    location: "Jakarta, Indonesia (Hybrid)",
    source: "LinkedIn",
    description: "Gojek is hiring a Paid Media Lead to optimize driver and customer acquisition funnels in Southeast Asia. You will manage large-scale performance budgets on Google Search, Meta Ads, and regional platforms. You will direct campaign tracking and run data analysis. Strong verbal English and cross-cultural agility are essential.",
    skills: ["Google Ads", "Meta Ads", "Optimisation de campagnes", "Analyse de performance", "Anglais (C1 / Fluent)", "Reporting"]
  },
  {
    title: "Consultant SEA & Social Ads",
    company: "Jellyfish",
    location: "Paris, France",
    source: "Glassdoor",
    description: "Jellyfish, agence digitale globale, recrute un Consultant SEA/Social Ads. Vous élaborez des stratégies d'acquisition multi-leviers. Compétences indispensables : Google Search & Shopping, Meta Ads Manager, TikTok Ads et création de dashboards visuels automatisés pour le suivi ROI client.",
    skills: ["Google Ads", "Meta Ads", "TikTok Ads", "SEA", "Optimisation de campagnes", "Reporting"]
  },
  {
    title: "Chargé de Marketing Digital & Acquisition",
    company: "Pathé Cinémas",
    location: "Paris, France (Hybrid)",
    source: "Welcome to the Jungle",
    description: "Au sein de l'équipe marketing de Pathé France, vous participez au lancement de nos films en salles via des leviers payants et affinitaires. Vous assurez la mise en place opérationnelle des campagnes d'acquisition (Meta, TikTok, Pinterest), pilotez les briefs créatifs et élaborez des reportings de performance via Whatagraph.",
    skills: ["Meta Ads", "TikTok Ads", "Optimisation de campagnes", "Whatagraph", "Création de contenu", "Reporting"]
  }
];

// Local semantic grader for Digital Marketing skills Jaccard-overlap
function calculateCompatibility(cv, job) {
  // Aggregate all skills from CV
  const cvSkills = [
    ...(cv.skills?.paid_media_sea || []),
    ...(cv.skills?.digital_marketing || []),
    ...(cv.skills?.tools || []),
    ...(cv.skills?.languages || [])
  ].map(s => s.toLowerCase());

  const jobSkills = (job.skills || []).map(s => s.toLowerCase());
  
  // Find overlaps
  const matched = jobSkills.filter(skill => 
    cvSkills.some(cvSkill => cvSkill.includes(skill) || skill.includes(cvSkill))
  );

  const missing = jobSkills.filter(skill => 
    !cvSkills.some(cvSkill => cvSkill.includes(skill) || skill.includes(cvSkill))
  );

  // Grade: Scale overlap between 1 and 10
  let grade = 4;
  if (jobSkills.length > 0) {
    const matchRatio = matched.length / jobSkills.length;
    grade = Math.round(4 + (matchRatio * 6));
  } else {
    const descLower = job.description.toLowerCase();
    let textMatches = 0;
    cvSkills.forEach(skill => {
      if (descLower.includes(skill)) textMatches++;
    });
    const textMatchRatio = Math.min(textMatches / 8, 1);
    grade = Math.round(4 + (textMatchRatio * 6));
  }

  // Format reports
  const strengths = matched.map(s => `Excellente maîtrise du levier / outil '${s}'.`);
  if (cv.title && job.title.toLowerCase().includes("acquisition") || job.title.toLowerCase().includes("paid media")) {
    strengths.unshift(`Alignement fort avec votre titre ciblé : ${cv.title}.`);
  }

  const gaps = missing.map(s => `Demande des compétences en '${s}' à mettre davantage en avant.`);

  let summary = `Profil très compatible (Note ${grade}/10). `;
  if (grade >= 9) {
    summary += `Ce poste correspond parfaitement à votre expertise Paid Media et SEA, notamment sur ${matched.slice(0, 3).join(', ')}.`;
  } else if (grade >= 7) {
    summary += `Bonne adéquation avec vos compétences d'acquisition. Quelques aspects secondaires à adapter : ${missing.slice(0, 2).join(', ') || 'aucun'}.`;
  } else {
    summary += `Adéquation modérée. Utile pour élargir votre champ d'action digitale, mais nécessite un renforcement sur ${missing.slice(0, 3).join(', ')}.`;
  }

  const cvSuggestions = [];
  if (missing.length > 0) {
    cvSuggestions.push(`Ajoutez des exemples de campagnes utilisant le levier '${missing[0]}' pour optimiser la pertinence.`);
  }
  if (matched.length > 0) {
    cvSuggestions.push(`Mettez en valeur vos résultats chiffrés (CPA, ROI) obtenus sur le levier '${matched[0]}'.`);
  }

  return {
    grade,
    compatibilityReport: {
      summary,
      strengths: strengths.length > 0 ? strengths : ["Correspond aux critères généraux du marketing digital."],
      gaps: gaps.length > 0 ? gaps : ["Aucune lacune majeure identifiée."]
    },
    cvSuggestions: cvSuggestions.length > 0 ? cvSuggestions : ["Votre CV actuel est parfaitement optimisé pour cette offre."]
  };
}

export async function GET(req) {
  try {
    const db = getDb();
    const cv = getCv();
    
    // Parse target criteria from settings
    const criteria = db.settings?.criteria || {
      keywords: "Paid Media, Google Ads, Meta Ads, Acquisition",
      sites: ["Welcome to the Jungle", "APEC", "Indeed", "LinkedIn", "Glassdoor"]
    };
    
    const keywordsList = criteria.keywords
      ? criteria.keywords.split(',').map(k => k.trim().toLowerCase())
      : ["marketing", "paid", "sea", "acquisition"];

    // Find templates matching active keywords and sites
    const activeTemplates = JOB_TEMPLATES.filter(tpl => {
      const titleLower = tpl.title.toLowerCase();
      const descLower = tpl.description.toLowerCase();
      
      const matchesKeyword = keywordsList.some(kw => titleLower.includes(kw) || descLower.includes(kw));
      const matchesSite = criteria.sites ? criteria.sites.includes(tpl.source) : true;
      
      return matchesKeyword && matchesSite;
    });

    if (activeTemplates.length === 0) {
      return NextResponse.json({
        success: true,
        message: "Scheduled search finished. No new matches found based on current criteria.",
        newJobsAdded: 0
      });
    }

    // Select up to 2 templates to simulated scrape in this iteration
    const selectedTemplates = activeTemplates
      .sort(() => 0.5 - Math.random())
      .slice(0, Math.min(activeTemplates.length, 2));

    const newJobs = [];
    
    selectedTemplates.forEach(tpl => {
      // Check if job already exists in database
      const exists = db.jobs.some(j => j.title === tpl.title && j.company === tpl.company);
      if (exists) return;

      const evalResult = calculateCompatibility(cv, tpl);
      
      const newJob = {
        id: `job_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        title: tpl.title,
        company: tpl.company,
        location: tpl.location,
        url: `https://example.com/jobs/${tpl.company.toLowerCase()}-${Date.now()}`,
        source: tpl.source,
        description: tpl.description,
        publishedDate: new Date().toISOString(),
        status: "pending",
        grade: evalResult.grade,
        compatibilityReport: evalResult.compatibilityReport,
        cvSuggestions: evalResult.cvSuggestions
      };
      
      newJobs.push(newJob);
    });

    if (newJobs.length > 0) {
      db.jobs = [...newJobs, ...db.jobs];
      saveDb(db);
    }

    return NextResponse.json({
      success: true,
      message: `Scheduled search triggered successfully. Found ${newJobs.length} new matching digital marketing jobs.`,
      newJobsAdded: newJobs.length,
      jobs: newJobs
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
