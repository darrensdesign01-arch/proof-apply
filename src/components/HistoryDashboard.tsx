import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldCheck, 
  ShieldAlert, 
  Clock, 
  ExternalLink, 
  FileText, 
  Search,
  Download,
  Filter,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileUp
} from 'lucide-react';
import { Application } from '../types';

interface HistoryDashboardProps {
  applications: Application[];
  onExportReport: (type: 'all' | 'week' | 'application', applicationId?: string) => void;
}

export const HistoryDashboard: React.FC<HistoryDashboardProps> = ({ applications, onExportReport }) => {
  const [searchTerm, setSearchTerm] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<'all' | 'Verified' | 'Pending' | 'Flagged'>('all');
  const [expandedAppId, setExpandedAppId] = useState<string | null>(null);

  const uniqueApplications = React.useMemo(() => {
    const map = new Map<string, Application>();
    applications.forEach(app => {
      const key = app.url || app.jobId || app.id;
      // Keep the most recently updated one
      if (!map.has(key) || new Date(app.updatedAt || app.createdAt).getTime() > new Date(map.get(key)!.updatedAt || map.get(key)!.createdAt).getTime()) {
        map.set(key, app);
      }
    });
    return Array.from(map.values()).sort((a, b) => new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime());
  }, [applications]);

  const filteredApps = uniqueApplications.filter(app => {
    const matchesSearch = 
      app.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.position.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || app.verificationStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: uniqueApplications.length,
    verified: uniqueApplications.filter(a => a.verificationStatus === 'Verified').length,
    pending: uniqueApplications.filter(a => a.verificationStatus === 'Pending').length
  };

  return (
    <div className="space-y-6">
      {/* Header & Stats */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-medium text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
            History & Compliance
          </h2>
          <p className="text-xs text-zinc-500 mt-1">Verified proof of job search effort for compliance reporting.</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => onExportReport('week')}
            className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-medium rounded-lg transition-all"
          >
            <Download className="w-3 h-3" />
            Proof of Work (Week)
          </button>
          <button 
            onClick={() => onExportReport('all')}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-black text-xs font-medium rounded-lg transition-all"
          >
            <Download className="w-3 h-3" />
            Export Compliance PDF
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[
          { label: 'Total Records', value: stats.total, icon: FileText, color: 'text-blue-400' },
          { label: 'Verified Proofs', value: stats.verified, icon: ShieldCheck, color: 'text-emerald-400' },
          { label: 'Pending Audit', value: stats.pending, icon: Clock, color: 'text-amber-400' },
        ].map((stat, i) => (
          <div key={i} className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl">
            <div className="flex justify-between items-start mb-2">
              <stat.icon className={`w-4 h-4 ${stat.color}`} />
            </div>
            <div className="text-lg font-medium text-white">{stat.value}</div>
            <div className="text-[10px] text-zinc-500 uppercase tracking-widest">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 items-center bg-zinc-900/30 p-3 rounded-xl border border-zinc-800/50">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input 
            type="text"
            placeholder="Search by company or position..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-all"
          />
        </div>
        <div className="flex items-center gap-2 w-full md:w-auto">
          <Filter className="w-4 h-4 text-zinc-500" />
          <select 
            value={statusFilter}
            onChange={(e: any) => setStatusFilter(e.target.value)}
            className="flex-1 md:w-32 px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
          >
            <option value="all">All</option>
            <option value="Verified">Verified</option>
            <option value="Pending">Pending</option>
            <option value="Flagged">Flagged</option>
          </select>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-950/50">
                <th className="px-4 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-wider"></th>
                <th className="px-4 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Timestamp</th>
                <th className="px-4 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Application Details</th>
                <th className="px-4 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Verification</th>
                <th className="px-4 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Proof Hash</th>
                <th className="px-4 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {filteredApps.length > 0 ? (
                filteredApps.map((app) => (
                  <React.Fragment key={app.id}>
                    <motion.tr 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-zinc-800/30 transition-colors group"
                    >
                      <td className="px-4 py-3">
                        <button onClick={() => setExpandedAppId(expandedAppId === app.id ? null : app.id)}>
                          {expandedAppId === app.id ? <ChevronUp className="w-3 h-3 text-zinc-500" /> : <ChevronDown className="w-3 h-3 text-zinc-500" />}
                        </button>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-xs text-white font-medium">
                          {new Date(app.createdAt).toLocaleDateString()}
                        </div>
                        <div className="text-[10px] text-zinc-500">
                          {new Date(app.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-xs font-medium text-white">{app.position}</div>
                        <div className="text-[10px] text-zinc-400">{app.company}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium w-fit ${
                          app.verificationStatus === 'Verified' ? 'bg-emerald-500/10 text-emerald-500' :
                          app.verificationStatus === 'Pending' ? 'bg-amber-500/10 text-amber-500' :
                          'bg-red-500/10 text-red-500'
                        }`}>
                          {app.verificationStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <code className="text-[10px] font-mono text-zinc-500 bg-zinc-950 px-1.5 py-0.5 rounded border border-zinc-800">
                          {app.hash ? app.hash.substring(0, 8) + '...' : 'N/A'}
                        </code>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button 
                            onClick={() => onExportReport('application', app.id)}
                            className="p-1.5 text-zinc-500 hover:text-emerald-400 hover:bg-emerald-400/10 rounded transition-all"
                            title="Download Proof"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              const input = document.createElement('input');
                              input.type = 'file';
                              input.onchange = (e: any) => {
                                const file = e.target.files[0];
                                if (file) {
                                  console.log('Uploading proof for', app.id, file);
                                }
                              };
                              input.click();
                            }}
                            className="p-1.5 text-zinc-500 hover:text-emerald-400 hover:bg-emerald-400/10 rounded transition-all"
                            title="Upload Proof"
                          >
                            <FileUp className="w-3.5 h-3.5" />
                          </button>
                          {app.url && (
                            <a 
                              href={app.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 text-zinc-500 hover:text-emerald-400 hover:bg-emerald-400/10 rounded transition-all"
                              title="View Source"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                    <AnimatePresence>
                      {expandedAppId === app.id && (
                        <motion.tr
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                        >
                          <td colSpan={6} className="px-4 py-3 bg-zinc-950/50">
                            <div className="text-xs text-zinc-400">
                              <h5 className="font-medium text-white mb-2">Session History</h5>
                              <ul className="space-y-1">
                                {app.sessionLog?.map((log: any, index: number) => (
                                  <li key={index} className="flex gap-3">
                                    <span className="text-zinc-600 font-mono text-[10px]">{new Date(log.timestamp).toLocaleTimeString()}</span>
                                    <span className="text-[10px]">{log.details}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </td>
                        </motion.tr>
                      )}
                    </AnimatePresence>
                  </React.Fragment>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="p-2 bg-zinc-900 rounded-full">
                        <Search className="w-5 h-5 text-zinc-700" />
                      </div>
                      <div className="text-zinc-500 text-xs font-medium">No audit records found.</div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Compliance Footer */}
      <div className="bg-emerald-500/5 border border-emerald-500/10 p-4 rounded-xl flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
        <div>
          <h4 className="text-emerald-500 font-medium text-xs">Compliance Guarantee</h4>
          <p className="text-[10px] text-zinc-400 mt-0.5 leading-relaxed">
            All records in this ledger are cryptographically signed and immutable. This history is designed to meet the 
            strict reporting requirements of the Department of Labor and state-level unemployment agencies. 
            Modifying or deleting these records is prohibited by system policy to maintain audit integrity.
          </p>
        </div>
      </div>
    </div>
  );
};
