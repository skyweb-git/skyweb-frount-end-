import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUp, Search, X, MapPin, Mail } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import SEO, { ORGANIZATION_SCHEMA } from '../components/SEO';
import { getLeaders } from '../services/api';
import leadersSeoData from '../data/leadersSeoData.json';
import {
  buildLeadershipDirectorySchema,
  buildLeadershipTabsFromList,
  getLeaderCanonicalPath,
  isVerifiedSocialUrl,
  matchesLeaderSearch,
  resolveLeaderId,
} from '../utils/leaderSeo';

const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/>
  </svg>
);

const XTwitterIcon = () => (
  <svg viewBox="0 0 24 24" className="w-3 h-3 fill-current" aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);

const tabs = [
  { id: 'board', label: 'Board of Directors' },
  { id: 'executive', label: 'Executive Leadership' },
  { id: 'market', label: 'Market Leadership' },
  { id: 'functional', label: 'Functional Leadership' },
];

export default function LeadershipPage({ onOpenModal }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [activeTab, setActiveTab] = useState('executive');
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const [dataset, setDataset] = useState(() => buildLeadershipTabsFromList(leadersSeoData));
  const [allLeaders, setAllLeaders] = useState(leadersSeoData);

  useEffect(() => {
    setSearchQuery(searchParams.get('q') || '');
  }, [searchParams]);

  // Monitor scroll for back to top button
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    getLeaders().then((res) => {
      if (res?.tabs) setDataset(res.tabs);
      if (res?.allLeadersList?.length) setAllLeaders(res.allLeadersList);
    });
  }, []);

  const enrichedLookup = useMemo(() => {
    const map = new Map();
    leadersSeoData.forEach((l) => map.set(resolveLeaderId(l.id), l));
    allLeaders.forEach((l) => {
      const id = resolveLeaderId(l.id);
      map.set(id, { ...(map.get(id) || {}), ...l, id });
    });
    return map;
  }, [allLeaders]);

  const enrichedAllLeaders = useMemo(
    () => Array.from(enrichedLookup.values()),
    [enrichedLookup]
  );

  const trimmedQuery = searchQuery.trim();

  const currentLeaders = useMemo(() => {
    if (trimmedQuery) {
      return enrichedAllLeaders.filter((leader) => matchesLeaderSearch(leader, trimmedQuery));
    }
    const tabList = dataset[activeTab] || dataset.executive || dataset.board || enrichedAllLeaders;
    return tabList.map((leader) => {
      const id = resolveLeaderId(leader.id);
      return { ...(enrichedLookup.get(id) || {}), ...leader, id };
    });
  }, [trimmedQuery, enrichedAllLeaders, dataset, activeTab, enrichedLookup]);

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    if (value.trim()) {
      setSearchParams({ q: value.trim() }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const directoryKeywords = useMemo(() => {
    const names = enrichedAllLeaders.map((l) => l.name).filter(Boolean);
    return `SkyWeb Executive Leadership, SkyWeb Board of Directors, ${names.join(', ')}, SkyWeb IT Solutions Leadership`;
  }, [enrichedAllLeaders]);

  return (
    <div className="min-h-screen bg-[#f6f4ee] text-slate-900 font-['DM_Sans']">
      <SEO
        title="Executive Leadership & Board of Directors"
        description="Meet the founders, directors, and executive leadership team at SkyWeb IT Solutions Pvt. Ltd. Search executive bios, roles, credentials, and engineering governance."
        keywords={directoryKeywords}
        canonical="/about/leadership"
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'About Us', url: '/about' },
          { name: 'Leadership', url: '/about/leadership' },
        ]}
        schema={[
          ORGANIZATION_SCHEMA,
          buildLeadershipDirectorySchema(enrichedAllLeaders),
        ]}
      />
      <PageHeader
        title="Executive Leadership"
        subtitle="Executive stewardship and the engineering leaders building SkyWeb IT Solutions."
        backTo="/about"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'About Us', href: '/about' },
          { label: 'Leadership' },
        ]}
      />

      {/* ================= MAIN LEADERSHIP CONTENT SECTION ================= */}
      <section className="pt-10 sm:pt-12 pb-16 px-6 sm:px-8 min-h-[700px]">
        <div className="max-w-7xl mx-auto">

          {/* SEARCH & TAB BAR */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 border-b border-slate-300/80 mb-10 sm:mb-12 pb-4 lg:pb-0">
            <div className="overflow-x-auto scrollbar-none">
              <div className="flex items-center gap-6 sm:gap-10 min-w-max pb-0">
                {tabs.map((tab) => {
                  const isActive = !trimmedQuery && activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(tab.id);
                        if (trimmedQuery) handleSearchChange('');
                      }}
                      className={`text-sm sm:text-base tracking-normal transition-all pb-3 relative cursor-pointer font-['DM_Sans'] ${
                        isActive
                          ? 'text-slate-900 font-bold border-b-2 border-[#e31837] -mb-[1px]'
                          : 'text-slate-600 hover:text-slate-900 font-medium'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="relative w-full lg:w-80 lg:mb-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search leader name, role, or skill..."
                aria-label="Search Executive Leadership by name, role, or skill"
                className="w-full pl-10 pr-9 py-2 rounded-full bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#004AAD] focus:ring-2 focus:ring-[#004AAD]/15 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => handleSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {trimmedQuery && (
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-5 py-3.5">
              <p className="text-sm text-slate-700">
                Showing <strong className="text-slate-900">{currentLeaders.length}</strong>{' '}
                {currentLeaders.length === 1 ? 'executive profile' : 'executive profiles'} matching{' '}
                <strong className="text-[#004AAD]">"{trimmedQuery}"</strong>
              </p>
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                className="text-xs font-bold uppercase tracking-wider text-[#004AAD] hover:underline cursor-pointer"
              >
                Show All Leaders
              </button>
            </div>
          )}

          {/* 4-COLUMN LEADERSHIP GRID */}
          {currentLeaders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
              <h2 className="text-lg font-bold text-slate-900 mb-2">
                No matching executive leader found
              </h2>
              <p className="text-sm text-slate-600 mb-5">
                Try searching by first name, last name, role (e.g., Founder, CFO, COO), or location.
              </p>
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                className="px-5 py-2.5 rounded-full bg-[#004AAD] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#003B8A] transition-colors cursor-pointer"
              >
                Reset Directory
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 sm:gap-x-7 lg:gap-x-8 gap-y-12 items-start">
              {currentLeaders.map((leader) => {
                const profilePath = getLeaderCanonicalPath(leader);
                const summaryPreview = leader.bio || leader.summary || leader.headline;
                const focusList = Array.isArray(leader.focus) && leader.focus.length
                  ? leader.focus
                  : (Array.isArray(leader.focusAreas) ? leader.focusAreas : []);

                return (
                  <article
                    key={leader.id}
                    className="group flex flex-col transition-all duration-300"
                  >
                    {/* Image Container with Solid Neutral Tint & Grayscale Portrait */}
                    <div className="relative aspect-[3/3.7] w-full rounded-none overflow-hidden bg-[#d6d8db] flex items-end justify-center shadow-xs">
                      <Link
                        to={profilePath}
                        className="block w-full h-full"
                        aria-label={`${leader.name} — ${leader.role} profile`}
                      >
                        <img
                          src={leader.image}
                          alt={`${leader.name} — ${leader.role} at SkyWeb IT Solutions`}
                          className="w-full h-full object-cover object-top filter grayscale contrast-105 group-hover:grayscale-0 group-hover:scale-102 transition-all duration-500 ease-out"
                          loading="lazy"
                        />
                      </Link>

                      {/* Social Action Overlay at Top-Right (siblings of <Link>, never nested) */}
                      <div className="absolute top-3 right-3 flex flex-col gap-1.5 z-10">
                        {isVerifiedSocialUrl(leader.linkedin) && (
                          <a
                            href={leader.linkedin}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-7 h-7 bg-black/40 hover:bg-[#0A66C2] text-white flex items-center justify-center transition-all backdrop-blur-xs shadow-xs rounded-[2px]"
                            title={`${leader.name} on LinkedIn`}
                            aria-label={`${leader.name} on LinkedIn`}
                          >
                            <LinkedInIcon />
                          </a>
                        )}
                        {isVerifiedSocialUrl(leader.twitter) && (
                          <a
                            href={leader.twitter}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-7 h-7 bg-black/40 hover:bg-black text-white flex items-center justify-center transition-all backdrop-blur-xs shadow-xs rounded-[2px]"
                            title={`${leader.name} on X`}
                            aria-label={`${leader.name} on X`}
                          >
                            <XTwitterIcon />
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Leader Typography */}
                    <div className="mt-3.5 pr-2 flex flex-col">
                      <h2 className="text-sm font-bold uppercase tracking-[0.04em] text-slate-900 font-['DM_Sans'] leading-snug group-hover:text-[#004AAD] transition-colors">
                        <Link to={profilePath} className="hover:underline">
                          {leader.name}
                        </Link>
                      </h2>
                      <p className="text-xs sm:text-[12.5px] text-slate-700 font-medium leading-relaxed mt-1">
                        {leader.role}
                      </p>
                      {leader.location && (
                        <p className="text-[11px] text-slate-500 inline-flex items-center gap-1 mt-1">
                          <MapPin className="w-3 h-3 text-[#004AAD] shrink-0" />
                          <span>{leader.location}</span>
                        </p>
                      )}
                      {trimmedQuery && summaryPreview && (
                        <p className="text-xs text-slate-600 leading-relaxed mt-2 line-clamp-3">
                          {summaryPreview}
                        </p>
                      )}
                      {trimmedQuery && focusList.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {focusList.slice(0, 3).map((item) => (
                            <span
                              key={item}
                              className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-semibold text-slate-700"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <Link
                          to={profilePath}
                          className="text-[11px] font-bold text-[#004AAD] hover:text-[#003B8A] inline-flex items-center gap-1"
                        >
                          <span>View Full Profile &rarr;</span>
                        </Link>
                        {trimmedQuery && leader.email && (
                          <a
                            href={`mailto:${leader.email}`}
                            className="text-[11px] text-slate-500 hover:text-[#004AAD] inline-flex items-center gap-1"
                            aria-label={`Email ${leader.name}`}
                          >
                            <Mail className="w-3 h-3" />
                            <span>Email</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div className="mt-14 sm:mt-16 border-t border-slate-200 pt-10 pb-4">
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="max-w-xl">
                <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 font-['DM_Sans'] mb-1.5 tracking-tight">
                  Hands-on leadership
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Our executives stay close to delivery — architecture, operations, and client outcomes.
                </p>
              </div>

              <button
                type="button"
                onClick={onOpenModal}
                className="px-6 py-2.5 rounded-full bg-[#004AAD] hover:bg-[#003B8A] text-white text-sm font-bold transition-all cursor-pointer shrink-0"
              >
                Talk to the team
              </button>
            </div>
          </div>

        </div>
      </section>

      {/* ================= FLOATING SCROLL TO TOP BUTTON ================= */}
      {showScrollTop && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-6 right-6 z-40 w-11 h-11 rounded-full bg-[#333333] hover:bg-black text-white flex items-center justify-center shadow-lg transition-all transform hover:-translate-y-0.5 cursor-pointer"
          aria-label="Scroll to top"
          title="Scroll to top"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}

    </div>
  );
}
