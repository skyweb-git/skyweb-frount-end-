/**
 * Central API Service Layer for SkyWeb Frontend
 * Strictly fetches ALL data exclusively from the Backend API.
 * NO static / hardcoded fallbacks are used.
 */

const isLocalhostOrigin =
  typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1'].includes(window.location.hostname);

function normalizeApiBase(rawUrl) {
  const defaultBase = isLocalhostOrigin ? 'http://localhost:5000/api' : '/api';
  const cleaned = (rawUrl || defaultBase).trim().replace(/\/+$/, '');
  if (!cleaned) return defaultBase;
  if (!isLocalhostOrigin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(cleaned)) {
    return '/api';
  }
  return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
}

const API_BASE = normalizeApiBase(process.env.REACT_APP_API_URL);

async function request(endpoint, options = {}) {
  const urls = [API_BASE];
  if (isLocalhostOrigin && API_BASE.includes(':5000')) {
    urls.push(API_BASE.replace(':5000', ':5001'));
  }

  for (const baseUrl of urls) {
    try {
      const res = await fetch(`${baseUrl}${endpoint}`, {
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {}),
        },
        ...options,
      });
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      // Continue to next port candidate if 5000 had a conflict
    }
  }

  console.warn(`[Backend API Offline] Unable to reach backend at ${API_BASE}${endpoint}`);
  return null;
}

// 1. Solutions
export async function getSolutions() {
  const data = await request('/solutions');
  return Array.isArray(data) ? data : [];
}

// 2. Services / Provisions
export async function getServices() {
  const data = await request('/services');
  return Array.isArray(data) ? data : [];
}

// 3. Process Steps
export async function getProcessSteps() {
  const data = await request('/process');
  return Array.isArray(data) ? data : [];
}

// 4. Industries
export async function getIndustries() {
  const data = await request('/industries');
  return Array.isArray(data) ? data : [];
}

// 5. Industry Sectors
export async function getIndustrySectors() {
  const data = await request('/industry-sectors');
  return Array.isArray(data) ? data : [];
}

// 6. Tech Categories & Stack
export async function getTechCategories() {
  const data = await request('/tech-stack');
  return data?.categories || [];
}

// 7. Why Pillars
export async function getWhyPillars() {
  const data = await request('/why-pillars');
  return Array.isArray(data) ? data : [];
}

// 8. Projects / Portfolio
export async function getProjects() {
  const data = await request('/projects');
  return Array.isArray(data) ? data : [];
}

// 9. Team Members
export async function getTeamMembers() {
  const data = await request('/team');
  return Array.isArray(data) ? data : [];
}

// 10. Insight Articles
export async function getInsights() {
  const data = await request('/insights');
  return Array.isArray(data) ? data : [];
}

export async function getInsightBySlug(slug) {
  return await request(`/insights/${slug}`);
}

// 11. Leaders
export async function getLeaders() {
  const data = await request('/leaders');
  return data || { allLeadersList: [], leadersDetailedData: {}, tabs: null };
}

export async function getLeaderById(id) {
  return await request(`/leaders/${id}`);
}

// 12. Capabilities Catalog
export async function getCapabilities() {
  const data = await request('/capabilities');
  return (
    data || {
      pillars: [],
      capabilityPillars: [],
      spotlight: [],
      spotlightProducts: [],
      howWeBuild: [],
      howSkyWebBuilds: [],
      services: {},
    }
  );
}

export async function getCapabilityBySlug(slug) {
  return await request(`/capabilities/${slug}`);
}

// 13. Subpage Data
export async function getSubpageData(slug) {
  return await request(`/subpage?slug=${encodeURIComponent(slug)}`);
}

// 14. Careers
export async function getCareers() {
  const data = await request('/careers');
  return Array.isArray(data) ? data : [];
}

// 15. Submit Contact Form
export async function submitContactForm(formData) {
  return await request('/contact', {
    method: 'POST',
    body: JSON.stringify(formData),
  });
}

// 16. Locations
export async function getLocations() {
  const data = await request('/locations');
  return Array.isArray(data) ? data : [];
}

// 17. Master Site Data
export async function getSiteData() {
  const data = await request('/site-data');
  return data || null;
}

// 18. Served Markets
export async function getMarkets() {
  const data = await request('/markets');
  return Array.isArray(data) ? data : [];
}

// 19. Client Logos
export async function getLogos() {
  const data = await request('/logos');
  return Array.isArray(data) ? data : [];
}

// 20. Featured Testimonials
export async function getTestimonials() {
  const data = await request('/testimonials');
  return Array.isArray(data) ? data : [];
}

// 21. Confirmed Projects
export async function getConfirmedProjects() {
  const data = await request('/confirmed-projects');
  return Array.isArray(data) ? data : [];
}

// 22. Capabilities Tech Stack
export async function getCapabilitiesTechStack() {
  const data = await request('/technology-stack');
  return Array.isArray(data) ? data : [];
}

// 23. Business Values
export async function getBusinessValues() {
  const data = await request('/business-values');
  return Array.isArray(data) ? data : [];
}

// 24. Tech Showcase
export async function getTechShowcase() {
  const data = await request('/tech-showcase');
  return Array.isArray(data) ? data : [];
}
