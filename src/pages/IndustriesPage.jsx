import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import SEO from '../components/SEO';
import { getIndustrySectors } from '../services/api';
import {
  ArrowRight,
  Radio,
  Landmark,
  Stethoscope,
  Factory,
  ShoppingCart,
  Zap,
  Film,
  GraduationCap,
  Shield,
  Cpu,
  Fuel,
  Briefcase,
  Scale,
  Plane,
} from 'lucide-react';

const iconMap = { Landmark, Shield, Radio, Stethoscope, Factory, ShoppingCart, Zap, Film, GraduationCap, Cpu, Fuel, Briefcase, Scale, Plane };

export default function IndustriesPage({ onOpenModal }) {
  const [industrySectors, setIndustrySectors] = useState([]);

  useEffect(() => {
    getIndustrySectors().then((data) => {
      if (data && data.length) setIndustrySectors(data);
    });
  }, []);
  return (
    <div className="min-h-screen bg-white text-slate-900 font-['DM_Sans']">
      <SEO
        title="Industries We Serve — FinTech, Healthcare, Retail, Cloud & Enterprise"
        canonical="/industries"
        description="Sector-ready software, compliance-first architecture, and AI platforms built for banking, healthcare, retail, manufacturing, telecom, and global enterprises."
        keywords="Enterprise Industries, FinTech Software, Healthcare Tech, Retail & E-Commerce Platforms, Regulated Cloud Systems"
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Industries', url: '/industries' },
        ]}
      />
      <PageHeader
        title="Industries"
        subtitle="Sector-ready software for regulated operations, customer experience, and scale."
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Industries' },
        ]}
        primaryAction={
          onOpenModal
            ? { label: 'Talk to an architect', onClick: onOpenModal }
            : undefined
        }
        secondaryAction={{ label: 'Browse sectors', href: '#industries-grid' }}
      />

      <section id="industries-grid" className="py-14 sm:py-20 px-6 sm:px-8 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {industrySectors.map((ind) => {
              const Icon = typeof ind.icon === "function" ? ind.icon : (iconMap[ind.icon] || Shield);
              return (
                <div
                  key={ind.slug}
                  className="bg-white border border-slate-200 hover:border-[#004AAD]/40 rounded-2xl p-6 sm:p-7 flex flex-col justify-between transition-all duration-200 hover:shadow-md group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="h-11 w-11 rounded-xl bg-[#004AAD]/10 text-[#004AAD] flex items-center justify-center group-hover:bg-[#004AAD] group-hover:text-white transition-colors duration-200">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-full">
                        {ind.badge}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-[#0f172a] group-hover:text-[#004AAD] transition-colors mb-2">
                      {ind.title}
                    </h3>

                    <p className="text-slate-600 text-sm leading-relaxed mb-4">
                      {ind.desc}
                    </p>

                    <div className="text-xs text-slate-500 mb-5">
                      {ind.metrics}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                    <Link
                      to={`/industries/${ind.slug}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#004AAD] hover:text-[#003B8A] transition-colors"
                    >
                      <span>Explore sector</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>

                    <button
                      type="button"
                      onClick={onOpenModal}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
                    >
                      Discuss project
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-16 px-6 sm:px-8 bg-slate-50 border-t border-slate-200">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0f172a] mb-3">
            Need a sector-specific architecture review?
          </h2>
          <p className="text-slate-600 text-sm sm:text-base mb-7 max-w-xl mx-auto">
            Tell us your constraints — regulation, scale, legacy systems — and we will map a clean delivery path.
          </p>
          <button
            type="button"
            onClick={onOpenModal}
            className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#004AAD] hover:bg-[#003B8A] text-white text-sm font-bold transition-all"
          >
            <span>Talk to an architect</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
