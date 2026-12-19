import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Home } from 'lucide-react';
import SEO from '../components/SEO';

export default function NotFoundPage() {
  return (
    <section className="min-h-[70vh] bg-[#f6f4ee] flex items-center justify-center py-24 px-6 font-['DM_Sans']">
      <SEO
        title="Page Not Found"
        description="The requested page could not be found. Browse SkyWeb IT Solutions services, capabilities, insights, and leadership."
        noindex
      />
      <div className="max-w-lg w-full text-center bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-widest text-[#004AAD] mb-2">
          Error 404
        </p>
        <h1 className="text-3xl font-extrabold text-slate-900 mb-3 tracking-tight">
          Page Not Found
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-7">
          The page you are looking for doesn&apos;t exist or may have moved. Explore our core hubs below.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#004AAD] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#003B8A] transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <Link
            to="/services"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-slate-300 text-slate-800 text-xs font-bold uppercase tracking-wider hover:border-[#004AAD] hover:text-[#004AAD] transition-colors"
          >
            <span>Services</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-slate-300 text-slate-800 text-xs font-bold uppercase tracking-wider hover:border-[#004AAD] hover:text-[#004AAD] transition-colors"
          >
            <span>Contact</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
