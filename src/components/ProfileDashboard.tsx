import React, { useState, useRef } from 'react';
import { User } from '../types';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Save, User as UserIcon, Briefcase, GraduationCap, Code, Plus, X, Upload, Loader2, Edit2, LayoutTemplate, Share2, FileDown, Mail } from 'lucide-react';
import * as pdfjs from 'pdfjs-dist';
import { ModernResume, ClassicResume, MinimalistResume } from './ResumeViews';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { resizeImage } from '../utils/image';

pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface ProfileDashboardProps {
  user: User;
  addNotification: (title: string, message: string, type: 'success' | 'error' | 'info' | 'loading') => void;
}

export const ProfileDashboard: React.FC<ProfileDashboardProps> = ({ user, addNotification }) => {
  const [isEditing, setIsEditing] = useState(!user.name);
  const [isSaving, setIsSaving] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    name: user.name || '',
    legalName: user.legalName || '',
    email: user.email || '',
    phone: user.phone || '',
    location: user.location || '',
    picture: user.picture || '',
    professionalSummary: user.professionalSummary || '',
    experience: user.experience || [],
    education: user.education || [],
    skills: user.skills || [],
    resumeStyle: user.resumeStyle || 'modern'
  });

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.id), {
        name: formData.name,
        legalName: formData.legalName,
        phone: formData.phone,
        location: formData.location,
        picture: formData.picture,
        professionalSummary: formData.professionalSummary,
        experience: formData.experience,
        education: formData.education,
        skills: formData.skills,
        resumeStyle: formData.resumeStyle
      });
      addNotification("Profile Saved", "Your profile has been updated successfully.", "success");
      setIsEditing(false);
    } catch (error) {
      console.error("Error saving profile:", error);
      addNotification("Error", "Failed to save profile.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsParsing(true);
    addNotification("Parsing Resume", "Extracting information from your resume...", "loading");

    try {
      let text = '';
      if (file.type === 'application/pdf') {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          text += content.items.map((item: any) => item.str).join(' ') + '\n';
        }
      } else {
        text = await file.text();
      }

      const prompt = `Extract the following profile information from this resume text. Return ONLY a JSON object matching the schema.
      
      Resume Text:
      ${text}`;

      const aiResponse = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          model: "gemini-2.0-flash",
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: "object",
              properties: {
                name: { type: "string", description: "Full name" },
                phone: { type: "string", description: "Phone number" },
                location: { type: "string", description: "City, State or general location" },
                professionalSummary: { type: "string", description: "A brief professional summary or objective" },
                experience: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      title: { type: "string", description: "Job title" },
                      company: { type: "string", description: "Company name" },
                      startDate: { type: "string", description: "Start date (e.g. Jan 2020)" },
                      endDate: { type: "string", description: "End date (e.g. Present or Dec 2022)" },
                      current: { type: "boolean", description: "True if this is the current job" },
                      description: { type: "string", description: "Job description, responsibilities, and achievements" }
                    }
                  }
                },
                education: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      degree: { type: "string", description: "Degree or certificate" },
                      school: { type: "string", description: "School or institution name" },
                      year: { type: "string", description: "Graduation year or date range" }
                    }
                  }
                },
                skills: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      name: { type: "string", description: "Skill name" },
                      weight: { type: "integer", description: "Estimated proficiency weight from 1 to 10" }
                    }
                  }
                }
              }
            }
          }
        })
      });

      if (!aiResponse.ok) {
        throw new Error('AI parsing failed');
      }

      const result = await aiResponse.json();
      const parsedData = JSON.parse(result.text || '{}');
      
      setFormData(prev => ({
        ...prev,
        name: parsedData.name || prev.name,
        phone: parsedData.phone || prev.phone,
        location: parsedData.location || prev.location,
        professionalSummary: parsedData.professionalSummary || prev.professionalSummary,
        experience: parsedData.experience?.map((e: any) => ({ ...e, id: Date.now().toString() + Math.random() })) || prev.experience,
        education: parsedData.education?.map((e: any) => ({ ...e, id: Date.now().toString() + Math.random() })) || prev.education,
        skills: parsedData.skills || prev.skills
      }));

      addNotification("Resume Parsed", "Your profile has been auto-filled.", "success");
    } catch (error) {
      console.error("Error parsing resume:", error);
      addNotification("Error", "Failed to parse resume.", "error");
    } finally {
      setIsParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const downloadPDF = async () => {
    const doc = new jsPDF();
    const { name, email, phone, location, picture, professionalSummary, experience, education, skills, resumeStyle } = formData;
    
    // Helper to add image
    const addProfileImage = async (x: number, y: number, size: number) => {
      if (!picture) return false;
      try {
        const imgData = await new Promise<string>((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = 'Anonymous';
          img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            ctx?.drawImage(img, 0, 0);
            resolve(canvas.toDataURL('image/jpeg'));
          };
          img.onerror = reject;
          img.src = picture;
        });
        doc.addImage(imgData, 'JPEG', x, y, size, size);
        return true;
      } catch (e) {
        console.warn("Failed to add profile image to PDF", e);
        return false;
      }
    };

    // Set fonts and colors based on style
    const isClassic = resumeStyle === 'classic';
    const isMinimalist = resumeStyle === 'minimalist';
    
    // Header
    if (isClassic) {
      if (picture) {
        await addProfileImage(90, 10, 30);
        doc.setFont('times', 'bold');
        doc.setFontSize(24);
        doc.text(name.toUpperCase(), 105, 48, { align: 'center' });
        
        doc.setFont('times', 'normal');
        doc.setFontSize(10);
        const contactInfo = [location, phone, email].filter(Boolean).join(' | ');
        doc.text(contactInfo, 105, 56, { align: 'center' });
        
        doc.setLineWidth(0.5);
        doc.line(20, 60, 190, 60);
        var y = 68;
      } else {
        doc.setFont('times', 'bold');
        doc.setFontSize(24);
        doc.text(name.toUpperCase(), 105, 20, { align: 'center' });
        
        doc.setFont('times', 'normal');
        doc.setFontSize(10);
        const contactInfo = [location, phone, email].filter(Boolean).join(' | ');
        doc.text(contactInfo, 105, 28, { align: 'center' });
        
        doc.setLineWidth(0.5);
        doc.line(20, 32, 190, 32);
        var y = 40;
      }
      
      // Summary
      if (professionalSummary) {
        doc.setFont('times', 'bold');
        doc.setFontSize(12);
        doc.text('PROFESSIONAL SUMMARY', 20, y);
        doc.setLineWidth(0.1);
        doc.line(20, y + 2, 190, y + 2);
        y += 8;
        doc.setFont('times', 'normal');
        doc.setFontSize(10);
        const lines = doc.splitTextToSize(professionalSummary, 170);
        doc.text(lines, 20, y);
        y += (lines.length * 5) + 10;
      }
      
      // Experience
      if (experience.length > 0) {
        doc.setFont('times', 'bold');
        doc.setFontSize(12);
        doc.text('EXPERIENCE', 20, y);
        doc.line(20, y + 2, 190, y + 2);
        y += 8;
        
        experience.forEach((exp: any) => {
          if (y > 270) { doc.addPage(); y = 20; }
          doc.setFont('times', 'bold');
          doc.setFontSize(11);
          doc.text(exp.title, 20, y);
          doc.setFont('times', 'italic');
          doc.text(`${exp.startDate} - ${exp.endDate}`, 190, y, { align: 'right' });
          y += 5;
          doc.setFont('times', 'bold');
          doc.text(exp.company, 20, y);
          y += 6;
          doc.setFont('times', 'normal');
          doc.setFontSize(10);
          const descLines = doc.splitTextToSize(exp.description, 170);
          doc.text(descLines, 20, y);
          y += (descLines.length * 5) + 8;
        });
      }
      
      // Education
      if (education.length > 0) {
        if (y > 250) { doc.addPage(); y = 20; }
        doc.setFont('times', 'bold');
        doc.setFontSize(12);
        doc.text('EDUCATION', 20, y);
        doc.line(20, y + 2, 190, y + 2);
        y += 8;
        
        education.forEach((edu: any) => {
          doc.setFont('times', 'bold');
          doc.setFontSize(11);
          doc.text(edu.degree, 20, y);
          doc.setFont('times', 'normal');
          doc.text(edu.year, 190, y, { align: 'right' });
          y += 5;
          doc.text(edu.school, 20, y);
          y += 10;
        });
      }
      
      // Skills
      if (skills.length > 0) {
        if (y > 260) { doc.addPage(); y = 20; }
        doc.setFont('times', 'bold');
        doc.setFontSize(12);
        doc.text('SKILLS', 20, y);
        doc.line(20, y + 2, 190, y + 2);
        y += 8;
        doc.setFont('times', 'normal');
        doc.setFontSize(10);
        const skillList = skills.map((s: any) => s.name).join(' • ');
        const skillLines = doc.splitTextToSize(skillList, 170);
        doc.text(skillLines, 20, y);
      }
      
    } else if (isMinimalist) {
      if (picture) {
        await addProfileImage(160, 15, 30);
      }
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(32);
      doc.setTextColor(30, 30, 30);
      doc.text(name, 20, 30);
      
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      const contact = [email, phone, location].filter(Boolean).join('  |  ');
      doc.text(contact, 20, 38);
      
      let y = 55;
      
      if (professionalSummary) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(150, 150, 150);
        doc.text('ABOUT', 20, y);
        
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11);
        doc.setTextColor(60, 60, 60);
        const lines = doc.splitTextToSize(professionalSummary, 130);
        doc.text(lines, 60, y);
        y += (lines.length * 6) + 15;
      }
      
      if (experience.length > 0) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(150, 150, 150);
        doc.text('EXPERIENCE', 20, y);
        
        experience.forEach((exp: any) => {
          if (y > 270) { doc.addPage(); y = 20; }
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(11);
          doc.setTextColor(30, 30, 30);
          doc.text(exp.title, 60, y);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(10);
          doc.setTextColor(150, 150, 150);
          doc.text(`${exp.startDate} - ${exp.endDate}`, 190, y, { align: 'right' });
          y += 5;
          doc.setTextColor(100, 100, 100);
          doc.text(exp.company, 60, y);
          y += 6;
          doc.setFontSize(10);
          doc.setTextColor(80, 80, 80);
          const descLines = doc.splitTextToSize(exp.description, 130);
          doc.text(descLines, 60, y);
          y += (descLines.length * 5) + 10;
        });
      }
      
      if (education.length > 0) {
        if (y > 250) { doc.addPage(); y = 20; }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(150, 150, 150);
        doc.text('EDUCATION', 20, y);
        
        education.forEach((edu: any) => {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(11);
          doc.setTextColor(30, 30, 30);
          doc.text(edu.degree, 60, y);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(10);
          doc.setTextColor(150, 150, 150);
          doc.text(edu.year, 190, y, { align: 'right' });
          y += 5;
          doc.setTextColor(100, 100, 100);
          doc.text(edu.school, 60, y);
          y += 12;
        });
      }
      
    } else {
      // Modern Style (Default)
      doc.setFillColor(10, 10, 10);
      doc.rect(0, 0, 210, 50, 'F');
      
      if (picture) {
        await addProfileImage(165, 10, 30);
      }

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(28);
      doc.text(name, 20, 25);
      
      doc.setFontSize(12);
      doc.setTextColor(16, 185, 129); // Emerald 500
      doc.text(experience[0]?.title || 'Professional', 20, 33);
      
      doc.setTextColor(180, 180, 180);
      doc.setFontSize(9);
      const contact = [email, phone, location].filter(Boolean).join('  |  ');
      doc.text(contact, 20, 42);
      
      let y = 65;
      
      if (professionalSummary) {
        doc.setDrawColor(16, 185, 129);
        doc.setLineWidth(1);
        doc.line(20, y, 28, y);
        doc.setTextColor(30, 30, 30);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('Summary', 32, y + 1);
        y += 10;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(80, 80, 80);
        const lines = doc.splitTextToSize(professionalSummary, 170);
        doc.text(lines, 20, y);
        y += (lines.length * 5) + 15;
      }
      
      if (experience.length > 0) {
        doc.setDrawColor(16, 185, 129);
        doc.line(20, y, 28, y);
        doc.setTextColor(30, 30, 30);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('Experience', 32, y + 1);
        y += 12;
        
        experience.forEach((exp: any) => {
          if (y > 260) { doc.addPage(); y = 20; }
          doc.setFontSize(11);
          doc.setTextColor(30, 30, 30);
          doc.text(exp.title, 20, y);
          y += 5;
          doc.setFontSize(10);
          doc.setTextColor(16, 185, 129);
          doc.text(exp.company, 20, y);
          doc.setTextColor(150, 150, 150);
          doc.text(`${exp.startDate} - ${exp.endDate}`, 190, y, { align: 'right' });
          y += 6;
          doc.setTextColor(80, 80, 80);
          const descLines = doc.splitTextToSize(exp.description, 170);
          doc.text(descLines, 20, y);
          y += (descLines.length * 5) + 10;
        });
      }
    }
    
    doc.save(`${name.replace(/\s+/g, '_')}_Resume.pdf`);
    addNotification("Success", "Resume downloaded successfully!", "success");
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {!isEditing ? (
        <>
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-zinc-900/50 p-4 rounded-2xl border border-zinc-800 backdrop-blur-sm">
            <div className="flex items-center gap-2">
              <LayoutTemplate className="w-5 h-5 text-zinc-400" />
              <div className="flex bg-zinc-950 rounded-lg p-1 border border-zinc-800">
                {['modern', 'classic', 'minimalist'].map(style => (
                  <button
                    key={style}
                    onClick={() => {
                      setFormData(prev => ({ ...prev, resumeStyle: style as any }));
                      updateDoc(doc(db, 'users', user.id), { resumeStyle: style });
                    }}
                    className={`px-4 py-1.5 rounded-md text-sm font-medium capitalize transition-all ${formData.resumeStyle === style ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-300'}`}
                  >
                    {style}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(window.location.href);
                  addNotification("Link Copied", "Resume link copied to clipboard!", "success");
                }}
                className="flex-1 sm:flex-none bg-zinc-800 hover:bg-zinc-700 text-white px-4 py-2 rounded-xl font-medium flex items-center justify-center gap-2 transition-all border border-zinc-700"
              >
                <Share2 className="w-4 h-4" />
                Share
              </button>
              <button
                onClick={downloadPDF}
                className="flex-1 sm:flex-none bg-zinc-800 hover:bg-zinc-700 text-white px-4 py-2 rounded-xl font-medium flex items-center justify-center gap-2 transition-all border border-zinc-700"
              >
                <FileDown className="w-4 h-4" />
                Download PDF
              </button>
              <button
                onClick={() => setIsEditing(true)}
                className="flex-1 sm:flex-none bg-emerald-500 hover:bg-emerald-400 text-black px-6 py-2 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/20"
              >
                <Edit2 className="w-4 h-4" />
                Edit Profile
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl shadow-2xl border border-zinc-800/50 bg-zinc-950">
            {formData.resumeStyle === 'modern' && <ModernResume data={formData} />}
            {formData.resumeStyle === 'classic' && <ClassicResume data={formData} />}
            {formData.resumeStyle === 'minimalist' && <MinimalistResume data={formData} />}
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-4xl font-bold tracking-tight text-white">Edit Profile</h2>
              <p className="text-zinc-400 mt-2">Update your resume information.</p>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => setIsEditing(false)}
                className="bg-zinc-800 hover:bg-zinc-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all border border-zinc-700"
              >
                Cancel
              </button>
              <input 
                type="file" 
                ref={fileInputRef}
                onChange={handleResumeUpload}
                accept=".pdf,.txt,.doc,.docx"
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isParsing}
                className="bg-zinc-800 hover:bg-zinc-700 text-white px-6 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 transition-all active:scale-95 border border-zinc-700"
              >
                {isParsing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {isParsing ? 'Parsing...' : 'Auto-Fill'}
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="bg-emerald-500 hover:bg-emerald-400 text-black px-6 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/20 active:scale-95"
              >
                <Save className="w-4 h-4" />
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>

      <div className="bg-zinc-900/30 p-8 rounded-[32px] border border-zinc-800/50 shadow-2xl backdrop-blur-sm space-y-8">
        <div className="flex items-center gap-4 border-b border-zinc-800/50 pb-6">
          <div className="w-16 h-16 bg-emerald-500/20 rounded-2xl flex items-center justify-center">
            <UserIcon className="w-8 h-8 text-emerald-500" />
          </div>
          <div>
            <h3 className="text-2xl font-bold text-white">Personal Information</h3>
            <p className="text-zinc-500 text-sm mt-1">Update your basic profile details.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider ml-1">Display Name</label>
            <input
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Jane Doe"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider ml-1">Legal Name</label>
            <input
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none"
              value={formData.legalName}
              onChange={e => setFormData({ ...formData, legalName: e.target.value })}
              placeholder="e.g. Jane Q. Doe"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider ml-1">Email Address</label>
            <input
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-zinc-400 cursor-not-allowed outline-none"
              value={formData.email}
              disabled
              placeholder="e.g. jane@example.com"
            />
            <p className="text-[10px] text-zinc-500 ml-1">Email cannot be changed directly.</p>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider ml-1">Phone Number</label>
            <input
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none"
              value={formData.phone}
              onChange={e => setFormData({ ...formData, phone: e.target.value })}
              placeholder="(555) 123-4567"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider ml-1">Location</label>
            <input
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none"
              value={formData.location}
              onChange={e => setFormData({ ...formData, location: e.target.value })}
              placeholder="San Francisco, CA"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider ml-1">Profile Picture</label>
            <div className="flex gap-4 items-center">
              <div className="relative group">
                <div className="w-20 h-20 rounded-2xl bg-zinc-950 border border-zinc-800 overflow-hidden shadow-xl">
                  {formData.picture ? (
                    <img src={formData.picture} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-700 bg-zinc-900">
                      <UserIcon className="w-8 h-8" />
                    </div>
                  )}
                </div>
                <button 
                  onClick={() => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = 'image/*';
                    input.onchange = (e: any) => {
                      const file = e.target.files[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = async (event) => {
                          const resized = await resizeImage(event.target?.result as string);
                          setFormData(prev => ({ ...prev, picture: resized }));
                        };
                        reader.readAsDataURL(file);
                      }
                    };
                    input.click();
                  }}
                  className="absolute -bottom-2 -right-2 bg-emerald-500 text-black p-2 rounded-lg shadow-lg hover:bg-emerald-400 transition-all active:scale-95"
                >
                  <Upload className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 space-y-2">
                <input
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none text-sm"
                  value={formData.picture}
                  onChange={e => setFormData({ ...formData, picture: e.target.value })}
                  placeholder="Or paste image URL here..."
                />
                <p className="text-[10px] text-zinc-500 ml-1">Upload a file or provide a direct URL to your profile picture.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-zinc-900/30 p-8 rounded-[32px] border border-zinc-800/50 shadow-2xl backdrop-blur-sm space-y-8">
        <div className="flex items-center gap-4 border-b border-zinc-800/50 pb-6">
          <div className="w-16 h-16 bg-emerald-500/20 rounded-2xl flex items-center justify-center">
            <UserIcon className="w-8 h-8 text-emerald-500" />
          </div>
          <div>
            <h3 className="text-2xl font-bold text-white">Professional Summary</h3>
            <p className="text-zinc-500 text-sm mt-1">A brief overview of your background.</p>
          </div>
        </div>

        <div className="space-y-2">
          <textarea
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none min-h-[150px] resize-none"
            value={formData.professionalSummary}
            onChange={e => setFormData({ ...formData, professionalSummary: e.target.value })}
            placeholder="Experienced professional with a track record of..."
          />
        </div>
      </div>

      <div className="bg-zinc-900/30 p-8 rounded-[32px] border border-zinc-800/50 shadow-2xl backdrop-blur-sm space-y-8">
        <div className="flex items-center gap-4 border-b border-zinc-800/50 pb-6">
          <div className="w-16 h-16 bg-emerald-500/20 rounded-2xl flex items-center justify-center">
            <Briefcase className="w-8 h-8 text-emerald-500" />
          </div>
          <div>
            <h3 className="text-2xl font-bold text-white">Work Experience</h3>
            <p className="text-zinc-500 text-sm mt-1">Your recent and relevant roles.</p>
          </div>
        </div>

        <div className="relative border-l-2 border-zinc-800/50 ml-4 pl-8 space-y-8">
          {formData.experience.map((exp, idx) => (
            <div key={exp.id} className="relative">
              <div className="absolute -left-[41px] top-6 w-5 h-5 rounded-full bg-zinc-950 border-2 border-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]" />
              <div className="p-6 bg-zinc-950 border border-zinc-800 rounded-2xl relative space-y-4 shadow-xl">
                <button 
                  onClick={() => setFormData(prev => ({ ...prev, experience: prev.experience.filter(e => e.id !== exp.id) }))}
                  className="absolute top-4 right-4 text-zinc-500 hover:text-red-400 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider ml-1">Job Title</label>
                    <input 
                      type="text"
                      value={exp.title}
                      onChange={(e) => {
                        const newExp = [...formData.experience];
                        newExp[idx].title = e.target.value;
                        setFormData(prev => ({ ...prev, experience: newExp }));
                      }}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-2 px-3 text-sm focus:ring-1 focus:ring-emerald-500 outline-none text-white"
                      placeholder="Software Engineer"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider ml-1">Company</label>
                    <input 
                      type="text"
                      value={exp.company}
                      onChange={(e) => {
                        const newExp = [...formData.experience];
                        newExp[idx].company = e.target.value;
                        setFormData(prev => ({ ...prev, experience: newExp }));
                      }}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-2 px-3 text-sm focus:ring-1 focus:ring-emerald-500 outline-none text-white"
                      placeholder="Acme Corp"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider ml-1">Start Date</label>
                    <input 
                      type="text"
                      value={exp.startDate}
                      onChange={(e) => {
                        const newExp = [...formData.experience];
                        newExp[idx].startDate = e.target.value;
                        setFormData(prev => ({ ...prev, experience: newExp }));
                      }}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-2 px-3 text-sm focus:ring-1 focus:ring-emerald-500 outline-none text-white"
                      placeholder="e.g. Jan 2020"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider ml-1">End Date</label>
                    <input 
                      type="text"
                      value={exp.endDate}
                      onChange={(e) => {
                        const newExp = [...formData.experience];
                        newExp[idx].endDate = e.target.value;
                        setFormData(prev => ({ ...prev, experience: newExp }));
                      }}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-2 px-3 text-sm focus:ring-1 focus:ring-emerald-500 outline-none text-white"
                      placeholder="e.g. Present or Dec 2022"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider ml-1">Description</label>
                  <textarea 
                    value={exp.description}
                    onChange={(e) => {
                      const newExp = [...formData.experience];
                      newExp[idx].description = e.target.value;
                      setFormData(prev => ({ ...prev, experience: newExp }));
                    }}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-2 px-3 text-sm focus:ring-1 focus:ring-emerald-500 outline-none text-white min-h-[80px] resize-none"
                    placeholder="Describe your responsibilities and achievements..."
                  />
                </div>
              </div>
            </div>
          ))}
          <button 
            onClick={() => setFormData(prev => ({ 
              ...prev, 
              experience: [...prev.experience, { id: Date.now().toString(), title: '', company: '', startDate: '', endDate: '', current: false, description: '' }] 
            }))}
            className="w-full py-4 border-2 border-dashed border-zinc-800 rounded-2xl text-zinc-500 hover:text-emerald-500 hover:border-emerald-500/50 transition-all flex items-center justify-center gap-2 mt-4"
          >
            <Plus className="w-4 h-4" />
            Add Experience
          </button>
        </div>
      </div>

      <div className="bg-zinc-900/30 p-8 rounded-[32px] border border-zinc-800/50 shadow-2xl backdrop-blur-sm space-y-8">
        <div className="flex items-center gap-4 border-b border-zinc-800/50 pb-6">
          <div className="w-16 h-16 bg-emerald-500/20 rounded-2xl flex items-center justify-center">
            <GraduationCap className="w-8 h-8 text-emerald-500" />
          </div>
          <div>
            <h3 className="text-2xl font-bold text-white">Education</h3>
            <p className="text-zinc-500 text-sm mt-1">Your educational background.</p>
          </div>
        </div>

        <div className="relative border-l-2 border-zinc-800/50 ml-4 pl-8 space-y-8">
          {formData.education.map((edu, idx) => (
            <div key={edu.id} className="relative">
              <div className="absolute -left-[41px] top-6 w-5 h-5 rounded-full bg-zinc-950 border-2 border-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]" />
              <div className="p-6 bg-zinc-950 border border-zinc-800 rounded-2xl relative space-y-4 shadow-xl">
                <button 
                  onClick={() => setFormData(prev => ({ ...prev, education: prev.education.filter(e => e.id !== edu.id) }))}
                  className="absolute top-4 right-4 text-zinc-500 hover:text-red-400 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider ml-1">Degree / Certificate</label>
                    <input 
                      type="text"
                      value={edu.degree}
                      onChange={(e) => {
                        const newEdu = [...formData.education];
                        newEdu[idx].degree = e.target.value;
                        setFormData(prev => ({ ...prev, education: newEdu }));
                      }}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-2 px-3 text-sm focus:ring-1 focus:ring-emerald-500 outline-none text-white"
                      placeholder="B.S. Computer Science"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider ml-1">School / Institution</label>
                    <input 
                      type="text"
                      value={edu.school}
                      onChange={(e) => {
                        const newEdu = [...formData.education];
                        newEdu[idx].school = e.target.value;
                        setFormData(prev => ({ ...prev, education: newEdu }));
                      }}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-2 px-3 text-sm focus:ring-1 focus:ring-emerald-500 outline-none text-white"
                      placeholder="University of Technology"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider ml-1">Year / Dates</label>
                    <input 
                      type="text"
                      value={edu.year}
                      onChange={(e) => {
                        const newEdu = [...formData.education];
                        newEdu[idx].year = e.target.value;
                        setFormData(prev => ({ ...prev, education: newEdu }));
                      }}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-2 px-3 text-sm focus:ring-1 focus:ring-emerald-500 outline-none text-white"
                      placeholder="e.g. 2018 - 2022"
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
          <button 
            onClick={() => setFormData(prev => ({ 
              ...prev, 
              education: [...prev.education, { id: Date.now().toString(), degree: '', school: '', year: '' }] 
            }))}
            className="w-full py-4 border-2 border-dashed border-zinc-800 rounded-2xl text-zinc-500 hover:text-emerald-500 hover:border-emerald-500/50 transition-all flex items-center justify-center gap-2 mt-4"
          >
            <Plus className="w-4 h-4" />
            Add Education
          </button>
        </div>
      </div>

      <div className="bg-zinc-900/30 p-8 rounded-[32px] border border-zinc-800/50 shadow-2xl backdrop-blur-sm space-y-8">
        <div className="flex items-center gap-4 border-b border-zinc-800/50 pb-6">
          <div className="w-16 h-16 bg-emerald-500/20 rounded-2xl flex items-center justify-center">
            <Code className="w-8 h-8 text-emerald-500" />
          </div>
          <div>
            <h3 className="text-2xl font-bold text-white">Skills</h3>
            <p className="text-zinc-500 text-sm mt-1">Your core competencies.</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {formData.skills.map((skill, idx) => (
              <div key={idx} className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 flex items-center gap-2">
                <span className="text-sm text-white">{skill.name}</span>
                <button 
                  onClick={() => setFormData(prev => ({ ...prev, skills: prev.skills.filter((_, i) => i !== idx) }))}
                  className="text-zinc-500 hover:text-red-400"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input 
              type="text"
              id="new-skill-input"
              className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all outline-none"
              placeholder="Add a skill (e.g. React, Project Management)"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  const val = e.currentTarget.value.trim();
                  if (val && !formData.skills.find(s => s.name.toLowerCase() === val.toLowerCase())) {
                    setFormData(prev => ({ ...prev, skills: [...prev.skills, { name: val, weight: 5 }] }));
                    e.currentTarget.value = '';
                  }
                }
              }}
            />
            <button 
              onClick={() => {
                const input = document.getElementById('new-skill-input') as HTMLInputElement;
                const val = input.value.trim();
                if (val && !formData.skills.find(s => s.name.toLowerCase() === val.toLowerCase())) {
                  setFormData(prev => ({ ...prev, skills: [...prev.skills, { name: val, weight: 5 }] }));
                  input.value = '';
                }
              }}
              className="bg-zinc-800 hover:bg-zinc-700 text-white px-4 rounded-xl transition-colors"
            >
              Add
            </button>
          </div>
        </div>
      </div>
      </>
      )}
    </div>
  );
};
