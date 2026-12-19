import leadersSeoData from '../data/leadersSeoData.json';
import {
  resolveLeaderId,
  isVerifiedSocialUrl,
  getLeaderMetaTitle,
  getLeaderMetaDescription,
  getLeaderKeywords,
  getLeaderFaqs,
  buildLeaderSchemas,
  buildLeadershipDirectorySchema,
  buildOrganizationSchema,
  buildWebsiteServiceSchemas,
  matchesLeaderSearch,
} from './leaderSeo';

describe('Executive Leadership SEO helpers', () => {
  test('all 8 executive leadership profiles have complete SEO metadata and schemas', () => {
    expect(leadersSeoData.length).toBeGreaterThanOrEqual(8);

    for (const leader of leadersSeoData) {
      const title = getLeaderMetaTitle(leader);
      const desc = getLeaderMetaDescription(leader);
      const keywords = getLeaderKeywords(leader);
      const faqs = getLeaderFaqs(leader);
      const schemas = buildLeaderSchemas(leader);

      expect(title).toContain(leader.name);
      expect(title).toContain('SkyWeb');
      expect(title.length).toBeLessThanOrEqual(60);
      expect(desc.length).toBeGreaterThan(40);
      expect(desc.length).toBeLessThanOrEqual(165);
      expect(desc).not.toContain('Ltd.,');
      expect(desc).not.toMatch(/\|\s*Bhoj…$/);
      expect(keywords).toContain(leader.name);
      expect(faqs.length).toBeGreaterThanOrEqual(3);

      const profilePage = schemas.find((s) => s['@type'] === 'ProfilePage');
      expect(profilePage).toBeDefined();
      expect(profilePage.mainEntity['@type']).toBe('Person');
      expect(profilePage.mainEntity.name).toBe(leader.name);
      expect(profilePage.mainEntity.jobTitle).toBe(leader.role);
      expect(profilePage.mainEntity.url).toBe(
        `https://skywebitsolutions.com/about/leadership/${leader.id}`
      );
    }
  });

  test('resolves legacy alias slugs to canonical leader IDs', () => {
    expect(resolveLeaderId('mohammed-rabbani')).toBe('mohammed-rabbani-pasha');
    expect(resolveLeaderId('vikhyath-nimmalapudi')).toBe('nimmalapudi-vikhyath');
    expect(resolveLeaderId('ian-chenjerai')).toBe('ian-tapiwa-chenjerai');
    expect(resolveLeaderId('uday-sangisetti')).toBe('uday-kumar-sangisetti');
  });

  test('filters out generic placeholder social domains from sameAs', () => {
    expect(isVerifiedSocialUrl('https://linkedin.com')).toBe(false);
    expect(isVerifiedSocialUrl('https://www.linkedin.com/')).toBe(false);
    expect(isVerifiedSocialUrl('https://twitter.com')).toBe(false);
    expect(isVerifiedSocialUrl('https://www.linkedin.com/in/arpan-varma/')).toBe(true);

    const kalyan = leadersSeoData.find((l) => l.id === 'ch-kalyan');
    const [profileSchema] = buildLeaderSchemas(kalyan);
    expect(profileSchema.mainEntity.sameAs).toBeUndefined();
  });

  test('matchesLeaderSearch finds any executive by full name or alternate name order', () => {
    const queries = [
      ['Mohammed Rabbani Pasha', 'mohammed-rabbani-pasha'],
      ['Rabbani Pasha', 'mohammed-rabbani-pasha'],
      ['Tudigonda Vamshi', 'tudigonda-vamshi'],
      ['Vikhyath Nimmalapudi', 'nimmalapudi-vikhyath'],
      ['Arpan Varma', 'arpan-varma'],
      ['CH Kalyan', 'ch-kalyan'],
      ['Muskaan Fathima', 'muskaan-fathima'],
      ['Uday Sangisetti', 'uday-kumar-sangisetti'],
      ['Ian Chenjerai', 'ian-tapiwa-chenjerai'],
    ];

    for (const [query, expectedId] of queries) {
      const results = leadersSeoData.filter((l) => matchesLeaderSearch(l, query));
      expect(results.map((r) => r.id)).toContain(expectedId);
    }
  });

  test('builds directory CollectionPage and Organization schemas with all executives', () => {
    const directory = buildLeadershipDirectorySchema(leadersSeoData);
    expect(directory['@type']).toBe('CollectionPage');
    expect(directory.mainEntity.numberOfItems).toBe(leadersSeoData.length);

    const org = buildOrganizationSchema(leadersSeoData);
    expect(org['@type']).toBe('Organization');
    expect(org.founder.length).toBeGreaterThanOrEqual(2);
    expect(org.employee.length).toBe(leadersSeoData.length);
  });

  test('builds WebSite, ProfessionalService, and FAQPage schemas for website search SEO', () => {
    const schemas = buildWebsiteServiceSchemas();
    const types = schemas.map((s) => s['@type']);
    expect(types).toContain('WebSite');
    expect(types).toContain('ProfessionalService');
    expect(types).toContain('FAQPage');

    const service = schemas.find((s) => s['@type'] === 'ProfessionalService');
    expect(service.hasOfferCatalog.itemListElement.length).toBeGreaterThanOrEqual(4);

    const website = schemas.find((s) => s['@type'] === 'WebSite');
    expect(website.name).toBe('SkyWeb');
    expect(website.alternateName).toContain('SkyWeb IT Solutions');
  });
});
