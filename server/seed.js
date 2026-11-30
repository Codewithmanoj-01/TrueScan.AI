import crypto from 'node:crypto';
import { db } from './db.js';
import { hashPassword } from './middleware/auth.js';

function randomSeedPassword() {
  return crypto.randomBytes(24).toString('hex');
}

export const SAMPLE_ARTICLES = [
  {
    id: 'sample-real',
    label: 'Likely Real Sample',
    expectedTier: 'Likely Real',
    title: 'European Space Agency Confirms Successful Orbit Insertion of EarthCARE Climate Satellite',
    source: 'https://www.reuters.com/science/esa-earthcare-orbit-2026',
    category: 'Science',
    content:
      'DARMSTADT, Germany — Mission controllers at the European Space Agency (ESA) confirmed early Wednesday that the EarthCARE atmospheric research satellite has entered its target sun-synchronous orbit 393 kilometers above Earth. Developed jointly by ESA and the Japan Aerospace Exploration Agency (JAXA), the spacecraft carries four specialized instruments, including a high-spectral-resolution lidar and a cloud-profiling radar. According to ESA Director of Earth Observation Programs Simonetta Cheli, the mission will measure vertical profiles of clouds and aerosols to reduce uncertainties in global climate models. Initial telemetry received at the European Space Operations Centre indicated nominal solar array deployment and stable thermal regulation, with calibration tests scheduled to continue over the next six months before peer-reviewed datasets are released to meteorological agencies.',
  },
  {
    id: 'sample-fake',
    label: 'Likely Fake Sample',
    expectedTier: 'Likely Fake',
    title: 'SHOCKING LEAKED MEMO: Drinking Boiled Lemon Peel With Baking Soda Cures All Stage-4 Cancers Overnight!!',
    source: 'https://truthfreedomhealthdaily.example.net/miracle-cure-exposed',
    category: 'Health',
    content:
      'URGENT WARNING!! Mainstream media and Big Pharma DO NOT WANT YOU TO KNOW THIS HIDDEN TRUTH! A secret leaked laboratory memo has just EXPOSED that boiling three organic lemon peels with two teaspoons of baking soda destroys 100% of stage-4 tumors in under 24 hours with zero side effects! Thousands of patients are reportedly throwing away hospital prescriptions after discovering this overnight miracle cure that medical regulators have allegedly banned since 1998 to protect trillion-dollar profits! Share this post immediately before censors delete it from the internet forever!!',
  },
  {
    id: 'sample-suspicious',
    label: 'Suspicious Sample',
    expectedTier: 'Suspicious',
    title: 'Unnamed Tech Insiders Claim Major Smartphone Maker Will Eliminate Physical Charging Ports Across All Models Next Quarter',
    source: 'TechRumorWire Blog',
    category: 'Technology',
    content:
      'Posts circulating widely across several social media forums this week allege that a leading smartphone manufacturer plans to discontinue physical USB-C charging ports on every flagship and budget handset beginning next quarter. According to anonymous supply-chain insiders cited in the viral thread, the company has allegedly instructed regional distributors to prepare for an exclusive magnetic induction ecosystem. However, no official press release has been issued by the manufacturer, and industry analysts note that regulatory filings in Europe and North America have not yet reflected any hardware redesign. Several technology commentators cautioned that similar unconfirmed rumors surfaced prior to last year’s product cycle without materializing.',
  },
];

export function seedDatabase() {
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (userCount === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (full_name, email, password_hash, role, is_active, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    insertUser.run(
      'Demo General User',
      'user@truescan.ai',
      hashPassword(process.env.DEMO_USER_PASSWORD || randomSeedPassword()),
      'user',
      1,
      '2026-10-12T09:15:00.000Z'
    );
    insertUser.run(
      'Demo Administrator',
      'admin@truescan.ai',
      hashPassword(process.env.DEMO_ADMIN_PASSWORD || randomSeedPassword()),
      'admin',
      1,
      '2026-10-01T08:00:00.000Z'
    );
    insertUser.run(
      'Dr. Elena Rostova',
      'elena.rostova@truescan.ai',
      hashPassword(randomSeedPassword()),
      'user',
      1,
      '2026-10-20T14:30:00.000Z'
    );
    insertUser.run(
      'Marcus Vance',
      'm.vance@journalwatch.org',
      hashPassword(randomSeedPassword()),
      'user',
      0,
      '2026-11-02T11:05:00.000Z'
    );
  }

  const articleCount = db.prepare('SELECT COUNT(*) AS count FROM articles').get().count;
  if (articleCount === 0) {
    const demoUser = db.prepare('SELECT id, full_name FROM users WHERE email = ?').get('user@truescan.ai');
    const elenaUser = db.prepare('SELECT id, full_name FROM users WHERE email = ?').get('elena.rostova@truescan.ai');

    const insertArticle = db.prepare(`
      INSERT INTO articles (
        record_code, user_id, submitted_by_name, title, content, source, category,
        classification, confidence_score, real_pct, fake_pct, suspicious_pct,
        indicators_json, preprocessing_json, summary_verdict, model_used, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const seedRecords = [
      {
        code: 'TS-2026-0001',
        user: demoUser,
        title: 'Central Bank Announces Quarter-Point Policy Rate Hold Amid Moderating Core Inflation',
        content:
          'WASHINGTON — Monetary policymakers voted 9-2 on Thursday to maintain the benchmark overnight lending rate within its current target range of 4.25% to 4.50%, citing steady progress in core services inflation and balanced labor market indicators. In a formal policy statement released at 2:00 PM EST, the committee noted that twelve-month consumer price growth eased to 2.4% in the latest statistical release from the Bureau of Labor Statistics. Chair officials emphasized during the post-meeting briefing that future rate adjustments will remain strictly data-dependent across upcoming quarterly reviews.',
        source: 'https://apnews.com/hub/business',
        category: 'Business',
        classification: 'Likely Real',
        confidence: 91,
        real: 91,
        fake: 3,
        suspicious: 6,
        indicators: [
          'Cites specific, verifiable institutional figures (9-2 vote, 4.25%-4.50% target range, 2.4% CPI).',
          'Explicit attribution to named public agencies and scheduled policy briefings.',
          'Measured, non-sensational journalistic register without emotional modifiers.',
          'Source domain aligns with an established wire service.',
        ],
        prep: { wordCount: 95, cleanedTokenCount: 64, uniqueTokenCount: 58, detectedTone: 'Objective / Journalistic' },
        summary:
          'Textual markers strongly reflect standard financial wire reporting, featuring concrete statistical citations, institutional attribution, and neutral phrasing.',
        model: 'Gemini 2.5 Flash',
        createdAt: '2026-11-18T14:20:00.000Z',
      },
      {
        code: 'TS-2026-0002',
        user: elenaUser,
        title: 'EXPOSED: Secret Wi-Fi Frequency Update Will Drain Bank Accounts Through Smart Meters Tonight!!',
        content:
          'ALERT EVERYONE YOU KNOW!! Uncensored whistleblowers have just revealed that telecom corporations are pushing a covert midnight router update designed to siphon digital banking credentials directly through household electric smart meters! Mainstream networks are completely silent because they were paid off! Share this urgent warning right now and wrap your router in aluminum foil before midnight to stay safe!!',
        source: 'https://patriotviralalerts.example.com/smart-meter-hoax',
        category: 'Technology',
        classification: 'Likely Fake',
        confidence: 94,
        real: 2,
        fake: 94,
        suspicious: 4,
        indicators: [
          'Extreme alarmist typography (all-caps phrases, repeated exclamation marks).',
          'Conspiracy framing ("uncensored whistleblowers", "mainstream networks are silent", "paid off").',
          'Scientifically implausible technical mechanism linking Wi-Fi router updates to smart-meter credential theft.',
          'Call-to-action urgency ("Share this urgent warning right now") characteristic of viral misinformation.',
        ],
        prep: { wordCount: 63, cleanedTokenCount: 44, uniqueTokenCount: 41, detectedTone: 'Sensational / Alarmist' },
        summary:
          'The submission exhibits multiple hallmarks of fabricated viral misinformation, including unsubstantiated conspiracy claims, urgent sharing imperatives, and implausible technical assertions.',
        model: 'Gemini 2.5 Flash',
        createdAt: '2026-11-20T09:42:00.000Z',
      },
      {
        code: 'TS-2026-0003',
        user: demoUser,
        title: 'Municipal Transit Authority Reviews Proposal to Extend Free Student Rail Passes Through Summer',
        content:
          'Officials at the Metro Regional Transit Board confirmed Tuesday that a subcommittee is evaluating budget projections for extending subsidized student commuter passes across June, July, and August. According to the draft fiscal memo presented at City Hall, the pilot program served 42,000 high school and community college riders during the academic year. Board spokesperson Hannah Lin stated that a public comment period will open next Monday before a final budget vote in April.',
        source: 'Metro Civic Chronicle',
        category: 'Education',
        classification: 'Likely Real',
        confidence: 87,
        real: 87,
        fake: 4,
        suspicious: 9,
        indicators: [
          'Clear attribution to a named spokesperson and public municipal board.',
          'Consistent procedural details (subcommittee review, draft fiscal memo, public comment window).',
          'Neutral civic reporting tone with verifiable numerical scope (42,000 riders).',
        ],
        prep: { wordCount: 73, cleanedTokenCount: 49, uniqueTokenCount: 46, detectedTone: 'Objective / Journalistic' },
        summary:
          'The article adheres to conventional local-government reporting standards with named officials, transparent timelines, and sober factual language.',
        model: 'Gemini 2.5 Flash',
        createdAt: '2026-11-22T16:10:00.000Z',
      },
      {
        code: 'TS-2026-0004',
        user: elenaUser,
        title: 'Rumors Circulate About Emergency Nationwide Curriculum Overhaul Ahead of Election Cycle',
        content:
          'Several viral social media threads claim that the Department of Education is preparing an unannounced overnight directive replacing all high school civics textbooks before next semester. While commentators point to an internal workshop slide shared without context, ministry press aides have not confirmed any binding policy change and teacher unions say no draft circulars have been distributed to local districts.',
        source: 'Social Media Thread Aggregation',
        category: 'Politics',
        classification: 'Suspicious',
        confidence: 68,
        real: 18,
        fake: 14,
        suspicious: 68,
        indicators: [
          'Core claim originates from unverified social media threads and an out-of-context slide.',
          'Presence of explicit hedging markers ("rumors circulate", "not confirmed", "no draft circulars").',
          'Mixed signals: the report notes official non-confirmation, making the underlying rumor dubious.',
        ],
        prep: { wordCount: 62, cleanedTokenCount: 45, uniqueTokenCount: 43, detectedTone: 'Speculative / Unverified' },
        summary:
          'The item describes an uncorroborated social media rumor lacking official confirmation or documentary evidence, warranting caution and primary-source verification.',
        model: 'Gemini 2.5 Flash',
        createdAt: '2026-11-25T11:05:00.000Z',
      },
      {
        code: 'TS-2026-0005',
        user: demoUser,
        title: 'World Health Organization Releases Updated Seasonal Influenza Surveillance Guidelines',
        content:
          'GENEVA — The World Health Organization published updated laboratory surveillance protocols on Monday to help national public health institutes standardize genomic sequencing of seasonal influenza strains. Developed by the Global Influenza Surveillance and Response System, the 48-page technical manual outlines specimen transport standards and data-sharing timelines ahead of the Southern Hemisphere winter season.',
        source: 'https://www.who.int/news',
        category: 'Health',
        classification: 'Likely Real',
        confidence: 93,
        real: 93,
        fake: 2,
        suspicious: 5,
        indicators: [
          'Authoritative primary source URL (who.int) matching the subject matter.',
          'Specific institutional program reference (Global Influenza Surveillance and Response System).',
          'Measured, technical, and non-sensational phrasing.',
        ],
        prep: { wordCount: 54, cleanedTokenCount: 38, uniqueTokenCount: 33, detectedTone: 'Objective / Journalistic' },
        summary:
          'Linguistic characteristics and institutional provenance align closely with verified public-health communications.',
        model: 'Gemini 2.5 Flash',
        createdAt: '2026-11-27T08:50:00.000Z',
      },
      {
        code: 'TS-2026-0006',
        user: elenaUser,
        title: 'Unverified Report Suggests Major Streaming Studio Quietly Shelved Flagship Sci-Fi Trilogy',
        content:
          'An anonymous entertainment blog post published late Friday alleges that a major streaming studio has halted pre-production on its flagship sci-fi trilogy following undisclosed test-screening reactions. Neither the studio nor the credited showrunners have commented publicly, and trade publications have not corroborated the report.',
        source: 'CineWhisper Forum',
        category: 'Entertainment',
        classification: 'Suspicious',
        confidence: 71,
        real: 15,
        fake: 14,
        suspicious: 71,
        indicators: [
          'Relies solely on an anonymous entertainment blog with no named sources.',
          'Lack of corroboration from established trade publications or studio representatives.',
          'Short speculative summary without verifiable production documentation.',
        ],
        prep: { wordCount: 46, cleanedTokenCount: 33, uniqueTokenCount: 31, detectedTone: 'Speculative / Unverified' },
        summary:
          'Because the assertion rests exclusively on an anonymous blog without industry corroboration, it is classified as suspicious until verified by official statements.',
        model: 'Gemini 2.5 Flash',
        createdAt: '2026-11-29T19:30:00.000Z',
      },
    ];

    for (const r of seedRecords) {
      insertArticle.run(
        r.code,
        r.user ? r.user.id : null,
        r.user ? r.user.full_name : 'System Editorial',
        r.title,
        r.content,
        r.source,
        r.category,
        r.classification,
        r.confidence,
        r.real,
        r.fake,
        r.suspicious,
        JSON.stringify(r.indicators),
        JSON.stringify(r.prep),
        r.summary,
        r.model,
        r.createdAt
      );
    }
  }
}
