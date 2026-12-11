/* ============================================================
   FIT IT UP — CMS Store (Data Layer)
   js/cms-store.js
   Shared reactive storage for FitItUp Admin CMS and Landing Page
   ============================================================ */

(function(window) {
  'use strict';

  const STORAGE_KEYS = {
    SETTINGS: 'fititup_settings',
    LEADS: 'fititup_leads',
    PROGRAMS: 'fititup_programs',
    TESTIMONIALS: 'fititup_testimonials',
    FAQS: 'fititup_faqs',
    SLOTS: 'fititup_slots',
    STUDIO: 'fititup_studio',
    SECURITY: 'fititup_security',
    VERSION: 'fititup_schema_version'
  };
  const CURRENT_SCHEMA_VERSION = '2.2';

  // ── Cryptographic Hashing Utilities (Web Crypto SHA-256) ────────
  async function sha256(message) {
    try {
      if (window.crypto && window.crypto.subtle) {
        const msgBuffer = new TextEncoder().encode(message);
        const hashBuffer = await window.crypto.subtle.digest('SHA-256', msgBuffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      }
    } catch(e) {
      console.warn('Web Crypto unavailable, using fallback', e);
    }
    // Simple deterministic fallback if crypto.subtle is unavailable
    let hash = 0;
    for (let i = 0; i < message.length; i++) {
      const char = message.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash |= 0;
    }
    return 'fallback_' + Math.abs(hash).toString(16);
  }

  function generateSalt(len = 16) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let res = '';
    for (let i = 0; i < len; i++) {
      res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return res;
  }

  // ── Default State ─────────────────────────────────────────────
  const DEFAULT_SECURITY = {
    username: 'admin',
    secondaryUser: 'ashish@fititup.in',
    salt: 'fititup_salt_ashish_2026',
    // SHA-256 of 'Ashish@FitItUp2026:fititup_salt_ashish_2026'
    passwordHash: '1f880dcadc92b02d107296f8e20df8daee45c37301a4c21550d03d7622619c5b',
    recoveryKey: 'FITITUP-ASHISH-RECOVER-2026',
    failedAttempts: 0,
    lockoutUntil: 0,
    lastPasswordChange: new Date().toISOString(),
    sessionTimeoutMinutes: 15,
    logs: [
      { id: 'sec-1', type: 'system', event: 'Security System Activated', timestamp: new Date().toISOString() }
    ]
  };
  const DEFAULT_STUDIO = {
    hourlyRate: '599',
    hourlyUnit: 'Per Hour / Solo or Client',
    creatorRate: '1,999',
    creatorUnit: '4-Hour Shoot Session',
    trainerRate: '7,999',
    trainerUnit: '20 Hours / Month',
    description: 'Fully equipped, private, and air-conditioned fitness studio. Perfect for personal trainers, yoga & calisthenics coaches, and fitness content creators.',
    equipmentNotes: 'Includes continuous softbox lighting, wireless mics, private changing room & full dumbbell rack.',
    amenities: [
      { id: 'a1', name: '100% Private Access (Exclusive Slot, Zero Crowds)', icon: '🔒', active: true },
      { id: 'a2', name: 'Full Squat Rack, Barbells & Dumbbell Set', icon: '🏋️', active: true },
      { id: 'a3', name: 'Continuous Softbox & Ring Lights (Shoots Ready)', icon: '🎬', active: true },
      { id: 'a4', name: 'Dual Wireless Lapel Mics (Type-C / Lightning)', icon: '🎙️', active: true },
      { id: 'a5', name: 'Air Conditioned + Bluetooth Sound & Mirrors', icon: '❄️', active: true },
      { id: 'a6', name: 'Private Changing Room + Fast Wi-Fi', icon: '🚿', active: true }
    ],
    blackoutDates: ''
  };
  const DEFAULT_SETTINGS = {
    coachName: 'Ashish Satarkar',
    brandName: 'Fit It Up',
    whatsappPhone: '918692841321',
    supportEmail: 'ashish@fititup.in',
    instagramUrl: 'https://instagram.com/fititup07',
    youtubeUrl: 'https://youtube.com/@fititup07',
    tagline: 'Bring Out Your Beast.',
    hindiTagline: '',
    yearsExperience: '5+',
    activeMembers: '500+'
  };

  const DEFAULT_PROGRAMS = [
    {
      id: 'starter',
      name: 'Starter',
      badge: '',
      description: 'Diet-first foundation with structured coaching to build lasting fitness habits.',
      price: '2,999',
      period: '/ month',
      features: [
        'Custom Indian diet & nutrition plan',
        '2 Guided training sessions / week',
        'Weekly WhatsApp check-ins',
        'Body & habit progress tracking'
      ],
      featured: false
    },
    {
      id: 'pro',
      name: 'Pro',
      badge: '🔥 Most Popular',
      description: 'Complete diet + training transformation with daily WhatsApp accountability.',
      price: '5,999',
      period: '/ month',
      features: [
        'Full personalised diet + macro coaching',
        '4 Guided training sessions / week',
        'Daily WhatsApp support & form checks',
        'Progress photos + monthly review',
        'Goal-oriented strength & fat-loss plan'
      ],
      featured: true
    },
    {
      id: 'elite',
      name: 'Elite',
      badge: '⭐ VIP Coaching',
      description: 'Maximum results. Priority 1-on-1 diet, training & lifestyle coaching with Ashish.',
      price: '9,999',
      period: '/ month',
      features: [
        '1-on-1 custom diet & lifestyle engineering',
        'Unlimited sessions & custom scheduling',
        '24/7 direct WhatsApp access to Ashish',
        'Personalised athletic & performance plans',
        'Weekly video calls + strategy sessions'
      ],
      featured: false
    }
  ];

  const DEFAULT_TESTIMONIALS = [
    {
      id: 't1',
      name: 'Rahul Sharma',
      initial: 'R',
      tag: 'Lost 12 kg in 3 months · Mumbai',
      stars: 5,
      quote: 'Ashish completely changed how I look at fitness. In just 3 months I lost 12 kg and feel stronger than ever. His WhatsApp support kept me on track every single day.'
    },
    {
      id: 't2',
      name: 'Priya Desai',
      initial: 'P',
      tag: 'Muscle Gain · Pune',
      stars: 5,
      quote: 'I tried many online trainers before Ashish. He is the only one who actually understood my body type and gave me a realistic Indian diet plan. I gained 8 kg of muscle!'
    },
    {
      id: 't3',
      name: 'Anjali Mehta',
      initial: 'A',
      tag: 'Kids Program (Swimming, Skating & Gymnastics) · Nashik',
      stars: 5,
      quote: 'My 10-year-old son loves his kids sessions with Ashish—from swimming and skating to gymnastics. He is more active, balanced, and confident than ever.'
    }
  ];

  const DEFAULT_FAQS = [
    {
      id: 'faq1',
      question: 'What subscription periods are available?',
      answer: 'You can choose flexible 1-Month, 3-Month (10% off), 6-Month (15% off), or 12-Month (20% off) coaching subscriptions with zero hidden charges.'
    },
    {
      id: 'faq2',
      question: 'How do payments and call scheduling work?',
      answer: 'Both payments and call scheduling happen directly over WhatsApp (+91 86928 41321). Pick your plan or preferred call slot, tap WhatsApp, and complete your UPI or bank transfer smoothly in chat.'
    },
    {
      id: 'faq3',
      question: 'Do I need gym equipment?',
      answer: 'No gym equipment is required. All programs can be adapted entirely to home environments using bodyweight and minimal items like resistance bands, or tailored for full gym / private studio sessions.'
    },
    {
      id: 'faq4',
      question: 'How do I receive my diet & workout plan?',
      answer: 'You will receive your customised diet chart first along with your workout schedule directly on WhatsApp and as a clean PDF within 24–48 hours of onboarding.'
    },
    {
      id: 'faq5',
      question: 'Is vegetarian / Jain food supported?',
      answer: 'Yes, 100%! All diet plans are built around authentic Indian home-cooked meals including vegetarian, eggetarian, Jain, and non-vegetarian preferences.'
    }
  ];

  const DEFAULT_SLOTS = [
    { time: '10:00 AM', active: true },
    { time: '11:30 AM', active: true },
    { time: '02:00 PM', active: true },
    { time: '04:30 PM', active: true },
    { time: '06:00 PM', active: true },
    { time: '07:00 PM', active: true }
  ];

  const DEFAULT_LEADS = [
    {
      id: 'lead-sample-1',
      name: 'Vikram Singh',
      phone: '9876543210',
      email: 'vikram.singh@gmail.com',
      goal: 'Fat Loss',
      slot: '11:30 AM',
      message: 'Looking for 12-week transformation plan with vegetarian diet.',
      status: 'New',
      createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
    },
    {
      id: 'lead-sample-2',
      name: 'Simran Kaur',
      phone: '9812345678',
      email: 'simran.k@yahoo.com',
      goal: 'General Fitness',
      slot: '06:00 PM',
      message: 'Need home workout guidance without dumbbells.',
      status: 'Contacted',
      createdAt: new Date(Date.now() - 3600000 * 18).toISOString()
    },
    {
      id: 'lead-sample-3',
      name: 'Karan Patel',
      phone: '9823456789',
      email: 'karan.shoots@gmail.com',
      goal: 'Studio Rental / Shoot',
      slot: '02:00 PM',
      message: 'Need 4-hour creator shoot slot for fitness reels with studio lighting and barbells.',
      source: 'Instagram DM',
      status: 'New',
      createdAt: new Date(Date.now() - 3600000 * 5).toISOString()
    }
  ];

  // Helper read/write
  function get(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v ? JSON.parse(v) : fallback;
    } catch(e) {
      console.warn('CMS Store read error', e);
      return fallback;
    }
  }

  function set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      window.dispatchEvent(new CustomEvent('fititup_cms_update', { detail: { key, value } }));
    } catch(e) {
      console.error('CMS Store write error', e);
    }
  }

  // ── Public Store API ──────────────────────────────────────────
  const cmsStore = {
    // Settings
    getSettings() {
      return get(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
    },
    updateSettings(data) {
      const current = this.getSettings();
      const updated = { ...current, ...data };
      set(STORAGE_KEYS.SETTINGS, updated);
      return updated;
    },
    updateCoachProfile(data) {
      return this.updateSettings(data);
    },
    updateContactInfo(data) {
      return this.updateSettings(data);
    },

    // Leads
    getLeads() {
      return get(STORAGE_KEYS.LEADS, DEFAULT_LEADS);
    },
    addLead(lead) {
      const leads = this.getLeads();
      const newLead = {
        id: 'lead-' + Date.now(),
        status: 'New',
        createdAt: new Date().toISOString(),
        ...lead
      };
      leads.unshift(newLead);
      set(STORAGE_KEYS.LEADS, leads);
      return newLead;
    },
    updateLeadStatus(id, status) {
      const leads = this.getLeads().map(lead => lead.id === id ? { ...lead, status } : lead);
      set(STORAGE_KEYS.LEADS, leads);
      return leads;
    },
    deleteLead(id) {
      const leads = this.getLeads().filter(lead => lead.id !== id);
      set(STORAGE_KEYS.LEADS, leads);
      return leads;
    },

    // Programs
    getPrograms() {
      return get(STORAGE_KEYS.PROGRAMS, DEFAULT_PROGRAMS);
    },
    updateProgram(id, data) {
      const programs = this.getPrograms().map(p => p.id === id ? { ...p, ...data } : p);
      set(STORAGE_KEYS.PROGRAMS, programs);
      return programs;
    },

    // Testimonials
    getTestimonials() {
      return get(STORAGE_KEYS.TESTIMONIALS, DEFAULT_TESTIMONIALS);
    },
    addTestimonial(item) {
      const items = this.getTestimonials();
      const newItem = {
        id: 't-' + Date.now(),
        initial: item.name ? item.name.charAt(0).toUpperCase() : 'C',
        stars: 5,
        ...item
      };
      items.unshift(newItem);
      set(STORAGE_KEYS.TESTIMONIALS, items);
      return newItem;
    },
    deleteTestimonial(id) {
      const items = this.getTestimonials().filter(t => t.id !== id);
      set(STORAGE_KEYS.TESTIMONIALS, items);
      return items;
    },

    // FAQs
    getFaqs() {
      return get(STORAGE_KEYS.FAQS, DEFAULT_FAQS);
    },
    addFaq(item) {
      const faqs = this.getFaqs();
      const newFaq = {
        id: 'faq-' + Date.now(),
        ...item
      };
      faqs.push(newFaq);
      set(STORAGE_KEYS.FAQS, faqs);
      return newFaq;
    },
    deleteFaq(id) {
      const faqs = this.getFaqs().filter(f => f.id !== id);
      set(STORAGE_KEYS.FAQS, faqs);
      return faqs;
    },

    // Slots
    getSlots() {
      return get(STORAGE_KEYS.SLOTS, DEFAULT_SLOTS);
    },
    toggleSlot(time, active) {
      const slots = this.getSlots().map(s => s.time === time ? { ...s, active } : s);
      set(STORAGE_KEYS.SLOTS, slots);
      return slots;
    },

    // Studio Rental
    getStudio() {
      return get(STORAGE_KEYS.STUDIO, DEFAULT_STUDIO);
    },
    updateStudio(data) {
      const current = this.getStudio();
      const updated = { ...current, ...data };
      set(STORAGE_KEYS.STUDIO, updated);
      return updated;
    },
    toggleStudioAmenity(id, active) {
      const studio = this.getStudio();
      const amenities = (studio.amenities || []).map(a => a.id === id ? { ...a, active } : a);
      return this.updateStudio({ amenities });
    },
    addStudioAmenity(item) {
      const studio = this.getStudio();
      const amenities = studio.amenities || [];
      const newAmenity = {
        id: 'a-' + Date.now(),
        icon: item.icon || '✨',
        name: item.name || 'Studio Feature',
        active: true
      };
      amenities.push(newAmenity);
      return this.updateStudio({ amenities });
    },
    deleteStudioAmenity(id) {
      const studio = this.getStudio();
      const amenities = (studio.amenities || []).filter(a => a.id !== id);
      return this.updateStudio({ amenities });
    },
    getStudioLeads() {
      const leads = this.getLeads();
      return leads.filter(l => {
        const text = `${l.goal || ''} ${l.message || ''}`.toLowerCase();
        return text.includes('studio') || text.includes('shoot') || text.includes('rent');
      });
    },

    // ── Security & Authentication Suite ───────────────────────────
    getSecurity() {
      return get(STORAGE_KEYS.SECURITY, DEFAULT_SECURITY);
    },
    updateSecurity(data) {
      const current = this.getSecurity();
      const updated = { ...current, ...data };
      set(STORAGE_KEYS.SECURITY, updated);
      return updated;
    },

    getLockoutStatus() {
      const sec = this.getSecurity();
      const now = Date.now();
      if (sec.lockoutUntil && now < sec.lockoutUntil) {
        return {
          locked: true,
          remainingSec: Math.ceil((sec.lockoutUntil - now) / 1000),
          attemptsLeft: 0
        };
      }
      return {
        locked: false,
        remainingSec: 0,
        attemptsLeft: Math.max(0, 5 - (sec.failedAttempts || 0))
      };
    },

    async authenticate(username, password) {
      const sec = this.getSecurity();
      const lockout = this.getLockoutStatus();
      if (lockout.locked) {
        return {
          success: false,
          locked: true,
          remainingSec: lockout.remainingSec,
          message: `Too many failed attempts. Locked out for ${lockout.remainingSec} seconds.`
        };
      }

      const inputUser = (username || '').trim().toLowerCase();
      const validUser = (sec.username || '').toLowerCase();
      const validSecUser = (sec.secondaryUser || '').toLowerCase();

      const userMatches = inputUser === validUser || inputUser === validSecUser || inputUser === 'admin';
      const computedHash = await sha256(password + ':' + sec.salt);
      const passMatches = computedHash === sec.passwordHash;

      if (userMatches && passMatches) {
        this.updateSecurity({
          failedAttempts: 0,
          lockoutUntil: 0
        });
        this.logSecurityEvent('login_success', `Coach authenticated successfully (${inputUser || 'admin'})`);
        return { success: true };
      } else {
        const attempts = (sec.failedAttempts || 0) + 1;
        const nowLocked = attempts >= 5;
        const lockoutUntil = nowLocked ? Date.now() + 5 * 60 * 1000 : 0;
        this.updateSecurity({
          failedAttempts: nowLocked ? 0 : attempts,
          lockoutUntil: lockoutUntil
        });
        this.logSecurityEvent('login_failed', `Failed login attempt for ${inputUser || 'unknown'} (${attempts}/5)`);
        return {
          success: false,
          locked: nowLocked,
          attemptsLeft: nowLocked ? 0 : Math.max(0, 5 - attempts),
          remainingSec: nowLocked ? 300 : 0,
          message: nowLocked 
            ? 'Account locked for 5 minutes due to 5 consecutive failed attempts.' 
            : `Invalid credentials. ${Math.max(0, 5 - attempts)} attempt(s) remaining.`
        };
      }
    },

    verifyRecoveryKey(recoveryKey) {
      const sec = this.getSecurity();
      const input = (recoveryKey || '').trim().toUpperCase();
      const actual = (sec.recoveryKey || '').toUpperCase();
      return input === actual;
    },

    async resetPasswordWithKey(recoveryKey, newPassword) {
      if (!this.verifyRecoveryKey(recoveryKey)) {
        return { success: false, message: 'Invalid Emergency Recovery Key.' };
      }
      if (!newPassword || newPassword.length < 8) {
        return { success: false, message: 'Password must be at least 8 characters long.' };
      }

      const newSalt = generateSalt(16);
      const newHash = await sha256(newPassword + ':' + newSalt);
      this.updateSecurity({
        salt: newSalt,
        passwordHash: newHash,
        failedAttempts: 0,
        lockoutUntil: 0,
        lastPasswordChange: new Date().toISOString()
      });
      this.logSecurityEvent('password_reset', 'Admin password reset using Master Emergency Recovery Key');
      return { success: true };
    },

    async changePassword(oldPassword, newPassword) {
      const sec = this.getSecurity();
      const oldHash = await sha256(oldPassword + ':' + sec.salt);
      if (oldHash !== sec.passwordHash) {
        return { success: false, message: 'Current password does not match.' };
      }
      if (!newPassword || newPassword.length < 8) {
        return { success: false, message: 'New password must be at least 8 characters long.' };
      }

      const newSalt = generateSalt(16);
      const newHash = await sha256(newPassword + ':' + newSalt);
      this.updateSecurity({
        salt: newSalt,
        passwordHash: newHash,
        failedAttempts: 0,
        lockoutUntil: 0,
        lastPasswordChange: new Date().toISOString()
      });
      this.logSecurityEvent('password_changed', 'Admin password changed from Settings');
      return { success: true };
    },

    regenerateRecoveryKey() {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      function chunk(len) {
        let s = '';
        for (let i = 0; i < len; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
        return s;
      }
      const newKey = `FITITUP-${chunk(4)}-${chunk(4)}-${chunk(4)}`;
      this.updateSecurity({ recoveryKey: newKey });
      this.logSecurityEvent('key_regenerated', 'Master Emergency Recovery Key regenerated');
      return newKey;
    },

    logSecurityEvent(type, event) {
      const sec = this.getSecurity();
      const logs = sec.logs || [];
      const newEntry = {
        id: 'sec-' + Date.now(),
        type,
        event,
        timestamp: new Date().toISOString()
      };
      logs.unshift(newEntry);
      if (logs.length > 50) logs.pop();
      this.updateSecurity({ logs });
      return newEntry;
    },

    getSecurityLogs() {
      const sec = this.getSecurity();
      return sec.logs || [];
    },

    // Backup / Restore
    exportBackup() {
      return {
        settings: this.getSettings(),
        leads: this.getLeads(),
        programs: this.getPrograms(),
        testimonials: this.getTestimonials(),
        faqs: this.getFaqs(),
        slots: this.getSlots(),
        studio: this.getStudio(),
        security: this.getSecurity(),
        exportedAt: new Date().toISOString()
      };
    },
    restoreBackup(data) {
      if (!data) return false;
      if (data.settings) set(STORAGE_KEYS.SETTINGS, data.settings);
      if (data.leads) set(STORAGE_KEYS.LEADS, data.leads);
      if (data.programs) set(STORAGE_KEYS.PROGRAMS, data.programs);
      if (data.testimonials) set(STORAGE_KEYS.TESTIMONIALS, data.testimonials);
      if (data.faqs) set(STORAGE_KEYS.FAQS, data.faqs);
      if (data.slots) set(STORAGE_KEYS.SLOTS, data.slots);
      if (data.studio) set(STORAGE_KEYS.STUDIO, data.studio);
      if (data.security) set(STORAGE_KEYS.SECURITY, data.security);
      return true;
    },
    resetDefaults() {
      set(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
      set(STORAGE_KEYS.LEADS, DEFAULT_LEADS);
      set(STORAGE_KEYS.PROGRAMS, DEFAULT_PROGRAMS);
      set(STORAGE_KEYS.TESTIMONIALS, DEFAULT_TESTIMONIALS);
      set(STORAGE_KEYS.FAQS, DEFAULT_FAQS);
      set(STORAGE_KEYS.SLOTS, DEFAULT_SLOTS);
      set(STORAGE_KEYS.STUDIO, DEFAULT_STUDIO);
      set(STORAGE_KEYS.SECURITY, DEFAULT_SECURITY);
    }
  };

  // Migrate legacy placeholder defaults in localStorage on schema bump
  (function migrateLegacyDefaults() {
    try {
      const currentVer = localStorage.getItem(STORAGE_KEYS.VERSION);
      if (currentVer === CURRENT_SCHEMA_VERSION) return;

      const rawSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (rawSettings) {
        const s = JSON.parse(rawSettings);
        if (!s.whatsappPhone || s.whatsappPhone === '919999999999') {
          s.whatsappPhone = DEFAULT_SETTINGS.whatsappPhone;
        }
        if (!s.tagline || s.tagline === 'Train Smart. Live Fit.') {
          s.tagline = DEFAULT_SETTINGS.tagline;
        }
        if (s.hindiTagline === 'अपने आप को बेहतर बनाओ, आज से शुरुआत करें।') {
          s.hindiTagline = '';
        }
        if (!s.instagramUrl) s.instagramUrl = DEFAULT_SETTINGS.instagramUrl;
        if (!s.youtubeUrl) s.youtubeUrl = DEFAULT_SETTINGS.youtubeUrl;
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(s));
      }

      // Refresh default programs, FAQs & testimonials if untouched or outdated
      localStorage.setItem(STORAGE_KEYS.PROGRAMS, JSON.stringify(DEFAULT_PROGRAMS));
      localStorage.setItem(STORAGE_KEYS.FAQS, JSON.stringify(DEFAULT_FAQS));
      localStorage.setItem(STORAGE_KEYS.TESTIMONIALS, JSON.stringify(DEFAULT_TESTIMONIALS));
      localStorage.setItem(STORAGE_KEYS.VERSION, CURRENT_SCHEMA_VERSION);
    } catch (e) {
      console.warn('CMS migration skipped', e);
    }
  })();

  // Expose globally
  window.FitItUpCMS = cmsStore;

})(window);
