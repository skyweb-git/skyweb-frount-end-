import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronRight } from 'lucide-react';

/**
 * Shared page hero — white surface, small back arrow, breadcrumbs, title, optional CTAs.
 * Used across listing and detail pages for a consistent pull.
 */
export default function PageHeader({
  title,
  subtitle,
  breadcrumbs,
  backTo = '/',
  primaryAction,
  secondaryAction,
  bgImage,
  children,
}) {
  const navigate = useNavigate();

  const crumbs =
    breadcrumbs && breadcrumbs.length > 0
      ? breadcrumbs
      : [
          { label: 'Home', href: '/' },
          { label: title },
        ];

  return (
    <section className="bg-white text-slate-900 pt-24 md:pt-36 pb-12 md:pb-16 px-5 sm:px-8 border-b border-slate-200 relative overflow-hidden">
      {bgImage && (
        <div
          className="absolute inset-0 bg-cover bg-center opacity-[0.06]"
          style={{ backgroundImage: `url(${bgImage})` }}
          aria-hidden="true"
        />
      )}

      <div className="max-w-6xl mx-auto relative z-10">
        <button
          type="button"
          onClick={() => navigate(backTo)}
          aria-label="Go back"
          className="mb-5 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-[#004AAD] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </button>

        <nav aria-label="Breadcrumb" className="mb-5">
          <ol className="flex items-center flex-wrap gap-1.5 text-xs text-slate-500 font-medium">
            {crumbs.map((crumb, idx) => {
              const isLast = idx === crumbs.length - 1;
              return (
                <li key={`${crumb.label}-${idx}`} className="flex items-center gap-1.5 min-w-0">
                  {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />}
                  {isLast || !crumb.href ? (
                    <span className="text-[#004AAD] font-bold truncate max-w-[240px] sm:max-w-none">
                      {crumb.label}
                    </span>
                  ) : (
                    <Link to={crumb.href} className="hover:text-[#004AAD] transition-colors">
                      {crumb.label}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-tight text-[#004AAD] max-w-3xl leading-[1.15] mb-4 font-['DM_Sans']">
          {title}
        </h1>

        {subtitle && (
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}

        {(primaryAction || secondaryAction) && (
          <div className="flex flex-wrap items-center gap-3 mt-8">
            {primaryAction && (
              primaryAction.href?.startsWith('#') ? (
                <a
                  href={primaryAction.href}
                  className="px-6 py-2.5 rounded-full bg-[#004AAD] hover:bg-[#003B8A] text-white text-sm font-bold transition-all inline-flex items-center gap-2"
                >
                  <span>{primaryAction.label}</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
              ) : primaryAction.href ? (
                <Link
                  to={primaryAction.href}
                  className="px-6 py-2.5 rounded-full bg-[#004AAD] hover:bg-[#003B8A] text-white text-sm font-bold transition-all inline-flex items-center gap-2"
                >
                  <span>{primaryAction.label}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={primaryAction.onClick}
                  className="px-6 py-2.5 rounded-full bg-[#004AAD] hover:bg-[#003B8A] text-white text-sm font-bold transition-all inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>{primaryAction.label}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )
            )}

            {secondaryAction && (
              secondaryAction.href?.startsWith('#') ? (
                <a
                  href={secondaryAction.href}
                  className="px-5 py-2.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 hover:text-slate-900 text-sm font-bold transition-all"
                >
                  {secondaryAction.label}
                </a>
              ) : secondaryAction.href ? (
                <Link
                  to={secondaryAction.href}
                  className="px-5 py-2.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 hover:text-slate-900 text-sm font-bold transition-all"
                >
                  {secondaryAction.label}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={secondaryAction.onClick}
                  className="px-5 py-2.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 hover:text-slate-900 text-sm font-bold transition-all cursor-pointer"
                >
                  {secondaryAction.label}
                </button>
              )
            )}
          </div>
        )}

        {children}
      </div>
    </section>
  );
}
