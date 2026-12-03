import React from 'react';

export default function TrustedByFlowShowcase({ 
  logos = [], 
  title,
  className = "" 
}) {
  const activeLogos = logos || [];
  if (!activeLogos.length) return null;

  // Quadruple logos for mathematically seamless infinite marquee loop across all screen sizes
  const flowLogos = [...activeLogos, ...activeLogos, ...activeLogos, ...activeLogos];

  return (
    <section 
      className={`w-full bg-white border-y border-slate-100 py-6 sm:py-8 overflow-hidden relative select-none ${className}`} 
      id="trusted-by"
    >
      <div className="max-w-6xl mx-auto px-6 mb-4 text-center">
        {title && (
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {title}
          </p>
        )}
      </div>

      <div className="flex w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
        <div className="flex shrink-0 animate-marquee items-center gap-10 sm:gap-14 pr-10 sm:pr-14">
          {flowLogos.map((logo, idx) => (
            <div 
              key={idx} 
              className="flex items-center justify-center grayscale hover:grayscale-0 opacity-60 hover:opacity-100 transition-all duration-300 transform hover:scale-105"
            >
              <img 
                src={logo.src} 
                alt={logo.name} 
                className="h-7 sm:h-8 w-auto max-w-[120px] sm:max-w-[140px] object-contain"
                loading="lazy" 
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
