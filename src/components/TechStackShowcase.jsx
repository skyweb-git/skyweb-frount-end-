import React, { useState, useEffect } from 'react';
import OrbitingCirclesGlobeDemo, { TechSvgIcons } from './ui/orbiting-circles-02';
import { getTechShowcase } from '../services/api';

export const TechIcons = TechSvgIcons;

export default function TechStackShowcase() {
  const [activeFilter, setActiveFilter] = useState("All");
  const [technologiesData, setTechnologiesData] = useState([]);

  useEffect(() => {
    getTechShowcase().then((data) => {
      if (data?.length) setTechnologiesData(data);
    });
  }, []);

  const categories = ["All", "Frontend", "Backend", "Languages", "AI & ML", "Cloud & DevOps", "Databases"];

  return (
    <div className="w-full relative max-w-5xl mx-auto flex flex-col items-center">
      {/* Soft center ambient glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] bg-gradient-to-tr from-[#004AAD]/8 via-indigo-400/6 to-sky-300/8 rounded-full blur-3xl pointer-events-none" />

      {/* Category Filter Pills at top */}
      <div className="relative z-20 flex flex-wrap items-center justify-center gap-1.5 p-1.5 rounded-full bg-white/90 backdrop-blur-md border border-slate-200/90 shadow-sm max-w-2xl mx-auto mb-2">
        {categories.map((cat) => {
          const isActive = activeFilter === cat;
          return (
            <button
              key={cat}
              onClick={() => setActiveFilter(cat)}
              className={`px-3.5 py-1 text-xs font-semibold rounded-full transition-all duration-200 ${
                isActive
                  ? "bg-[#004AAD] text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70"
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Center 3D Interactive Orbiting Globe & Circles */}
      <div className="w-full flex items-center justify-center -mt-6">
        <OrbitingCirclesGlobeDemo activeFilter={activeFilter} technologies={technologiesData} />
      </div>
    </div>
  );
}
