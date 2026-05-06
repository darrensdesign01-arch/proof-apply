import React from 'react';
import { Mail, Phone, MapPin } from 'lucide-react';

export const ModernResume = ({ data }: { data: any }) => {
  return (
    <div className="bg-zinc-950 text-zinc-300 p-6 md:p-12 font-sans">
      <div className="border-b border-zinc-800 pb-8 mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div className="flex items-center gap-6">
          {data.picture && (
            <div className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-emerald-500/30 shrink-0">
              <img src={data.picture} alt={data.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </div>
          )}
          <div>
            <h1 className="text-4xl md:text-5xl font-bold text-white tracking-tight mb-2">{data.name || 'Your Name'}</h1>
            <p className="text-emerald-500 font-medium text-lg">{data.experience?.[0]?.title || 'Professional Title'}</p>
          </div>
        </div>
        <div className="flex flex-col gap-2 text-sm text-zinc-400">
          {data.email && <div className="flex items-center gap-2"><Mail className="w-4 h-4" /> {data.email}</div>}
          {data.phone && <div className="flex items-center gap-2"><Phone className="w-4 h-4" /> {data.phone}</div>}
          {data.location && <div className="flex items-center gap-2"><MapPin className="w-4 h-4" /> {data.location}</div>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
        <div className="md:col-span-2 space-y-10">
          {data.professionalSummary && (
            <section>
              <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="w-8 h-1 bg-emerald-500 rounded-full"></span>
                Summary
              </h2>
              <p className="leading-relaxed text-zinc-400">{data.professionalSummary}</p>
            </section>
          )}

          {data.experience?.length > 0 && (
            <section>
              <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <span className="w-8 h-1 bg-emerald-500 rounded-full"></span>
                Experience
              </h2>
              <div className="space-y-8">
                {data.experience.map((exp: any) => (
                  <div key={exp.id} className="relative pl-6 border-l border-zinc-800">
                    <div className="absolute w-3 h-3 bg-zinc-950 border-2 border-emerald-500 rounded-full -left-[6.5px] top-1.5"></div>
                    <h3 className="text-lg font-bold text-white">{exp.title}</h3>
                    <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-400 mb-2">
                      <span className="font-medium text-emerald-400">{exp.company}</span>
                      <span>•</span>
                      <span>{exp.startDate} - {exp.endDate}</span>
                    </div>
                    <p className="text-sm leading-relaxed text-zinc-400 whitespace-pre-wrap">{exp.description}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {data.education?.length > 0 && (
            <section>
              <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <span className="w-8 h-1 bg-emerald-500 rounded-full"></span>
                Education
              </h2>
              <div className="space-y-6">
                {data.education.map((edu: any) => (
                  <div key={edu.id} className="relative pl-6 border-l border-zinc-800">
                    <div className="absolute w-3 h-3 bg-zinc-950 border-2 border-emerald-500 rounded-full -left-[6.5px] top-1.5"></div>
                    <h3 className="text-lg font-bold text-white">{edu.degree}</h3>
                    <div className="flex items-center gap-2 text-sm text-zinc-400">
                      <span className="font-medium">{edu.school}</span>
                      <span>•</span>
                      <span>{edu.year}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="space-y-10">
          {data.skills?.length > 0 && (
            <section>
              <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="w-8 h-1 bg-emerald-500 rounded-full"></span>
                Skills
              </h2>
              <div className="flex flex-wrap gap-2">
                {data.skills.map((skill: any, idx: number) => (
                  <span key={idx} className="bg-zinc-900 border border-zinc-800 text-zinc-300 px-3 py-1.5 rounded-lg text-sm">
                    {skill.name}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export const ClassicResume = ({ data }: { data: any }) => {
  return (
    <div className="bg-white text-black p-8 md:p-16 font-serif max-w-4xl mx-auto shadow-2xl">
      <div className="text-center mb-8 border-b-2 border-black pb-6">
        {data.picture && (
          <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-black mx-auto mb-4">
            <img src={data.picture} alt={data.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          </div>
        )}
        <h1 className="text-4xl md:text-5xl font-bold uppercase tracking-widest mb-3">{data.name || 'Your Name'}</h1>
        <div className="flex flex-wrap justify-center items-center gap-2 md:gap-4 text-sm text-gray-600">
          {data.location && <span>{data.location}</span>}
          {data.location && (data.phone || data.email) && <span>|</span>}
          {data.phone && <span>{data.phone}</span>}
          {data.phone && data.email && <span>|</span>}
          {data.email && <span>{data.email}</span>}
        </div>
      </div>

      <div className="space-y-8">
        {data.professionalSummary && (
          <section>
            <h2 className="text-lg font-bold uppercase tracking-widest border-b border-gray-300 mb-3 pb-1">Professional Summary</h2>
            <p className="text-sm leading-relaxed text-gray-800 whitespace-pre-wrap">{data.professionalSummary}</p>
          </section>
        )}

        {data.experience?.length > 0 && (
          <section>
            <h2 className="text-lg font-bold uppercase tracking-widest border-b border-gray-300 mb-4 pb-1">Experience</h2>
            <div className="space-y-6">
              {data.experience.map((exp: any) => (
                <div key={exp.id}>
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-1">
                    <h3 className="text-base font-bold">{exp.title}</h3>
                    <span className="text-sm font-medium text-gray-600">{exp.startDate} - {exp.endDate}</span>
                  </div>
                  <div className="text-sm italic text-gray-700 mb-2">{exp.company}</div>
                  <p className="text-sm leading-relaxed text-gray-800 whitespace-pre-wrap">{exp.description}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {data.education?.length > 0 && (
          <section>
            <h2 className="text-lg font-bold uppercase tracking-widest border-b border-gray-300 mb-4 pb-1">Education</h2>
            <div className="space-y-4">
              {data.education.map((edu: any) => (
                <div key={edu.id} className="flex flex-col md:flex-row justify-between items-start md:items-center">
                  <div>
                    <h3 className="text-base font-bold">{edu.degree}</h3>
                    <div className="text-sm text-gray-700">{edu.school}</div>
                  </div>
                  <span className="text-sm font-medium text-gray-600">{edu.year}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {data.skills?.length > 0 && (
          <section>
            <h2 className="text-lg font-bold uppercase tracking-widest border-b border-gray-300 mb-3 pb-1">Skills</h2>
            <p className="text-sm leading-relaxed text-gray-800">
              {data.skills.map((s: any) => s.name).join(' • ')}
            </p>
          </section>
        )}
      </div>
    </div>
  );
};

export const MinimalistResume = ({ data }: { data: any }) => {
  return (
    <div className="bg-[#fafafa] text-zinc-900 p-8 md:p-16 font-sans max-w-4xl mx-auto shadow-2xl">
      <header className="mb-12 flex justify-between items-start">
        <div>
          <h1 className="text-5xl md:text-6xl font-light tracking-tight mb-4 text-zinc-900">{data.name || 'Your Name'}</h1>
          <div className="flex flex-wrap gap-4 text-sm text-zinc-500 font-medium">
            {data.email && <span>{data.email}</span>}
            {data.phone && <span>{data.phone}</span>}
            {data.location && <span>{data.location}</span>}
          </div>
        </div>
        {data.picture && (
          <div className="w-20 h-20 rounded-lg overflow-hidden grayscale hover:grayscale-0 transition-all duration-500">
            <img src={data.picture} alt={data.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          </div>
        )}
      </header>

      <div className="space-y-12">
        {data.professionalSummary && (
          <section className="grid grid-cols-1 md:grid-cols-4 gap-4 md:gap-8">
            <h2 className="text-sm font-bold text-zinc-400 uppercase tracking-widest">About</h2>
            <div className="md:col-span-3">
              <p className="text-base leading-relaxed text-zinc-700 whitespace-pre-wrap">{data.professionalSummary}</p>
            </div>
          </section>
        )}

        {data.experience?.length > 0 && (
          <section className="grid grid-cols-1 md:grid-cols-4 gap-4 md:gap-8">
            <h2 className="text-sm font-bold text-zinc-400 uppercase tracking-widest">Experience</h2>
            <div className="md:col-span-3 space-y-8">
              {data.experience.map((exp: any) => (
                <div key={exp.id} className="group">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-baseline mb-2">
                    <h3 className="text-lg font-medium text-zinc-900">{exp.title}</h3>
                    <span className="text-sm text-zinc-400 tabular-nums">{exp.startDate} — {exp.endDate}</span>
                  </div>
                  <div className="text-base text-zinc-500 mb-3">{exp.company}</div>
                  <p className="text-sm leading-relaxed text-zinc-600 whitespace-pre-wrap">{exp.description}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {data.education?.length > 0 && (
          <section className="grid grid-cols-1 md:grid-cols-4 gap-4 md:gap-8">
            <h2 className="text-sm font-bold text-zinc-400 uppercase tracking-widest">Education</h2>
            <div className="md:col-span-3 space-y-6">
              {data.education.map((edu: any) => (
                <div key={edu.id}>
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-baseline mb-1">
                    <h3 className="text-lg font-medium text-zinc-900">{edu.degree}</h3>
                    <span className="text-sm text-zinc-400 tabular-nums">{edu.year}</span>
                  </div>
                  <div className="text-base text-zinc-500">{edu.school}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {data.skills?.length > 0 && (
          <section className="grid grid-cols-1 md:grid-cols-4 gap-4 md:gap-8">
            <h2 className="text-sm font-bold text-zinc-400 uppercase tracking-widest">Skills</h2>
            <div className="md:col-span-3">
              <div className="flex flex-wrap gap-2">
                {data.skills.map((skill: any, idx: number) => (
                  <span key={idx} className="bg-zinc-200/50 text-zinc-700 px-3 py-1 rounded-md text-sm font-medium">
                    {skill.name}
                  </span>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
