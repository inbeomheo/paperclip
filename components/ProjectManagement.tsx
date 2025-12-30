import React, { useMemo, useState } from 'react';
import { Transaction, Material, TransactionType } from '../types';
import { HardHat, Calendar, TrendingUp, Package, ChevronDown, ChevronUp, MapPin, Search } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface ProjectManagementProps {
  transactions: Transaction[];
  materials: Material[];
}

const ProjectManagement: React.FC<ProjectManagementProps> = ({ transactions, materials }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedProject, setExpandedProject] = useState<string | null>(null);

  // 1. Group transactions by project
  const projectStats = useMemo(() => {
    const stats: Record<string, { 
      name: string; 
      itemCount: number; 
      lastActive: string;
      items: Record<string, number>; // materialId -> qty
    }> = {};

    transactions.forEach(tx => {
      if (tx.type === TransactionType.OUTBOUND && tx.projectName) {
        if (!stats[tx.projectName]) {
          stats[tx.projectName] = { 
            name: tx.projectName, 
            itemCount: 0, 
            lastActive: tx.date,
            items: {} 
          };
        }

        const project = stats[tx.projectName];
        
        // Update last active date
        if (new Date(tx.date) > new Date(project.lastActive)) {
          project.lastActive = tx.date;
        }

        tx.items.forEach(item => {
          project.itemCount += item.quantity;
          // Item aggregation
          project.items[item.materialId] = (project.items[item.materialId] || 0) + item.quantity;
        });
      }
    });

    return Object.values(stats)
      .sort((a, b) => b.itemCount - a.itemCount) // Sort by usage count desc
      .filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [transactions, searchTerm]);

  // Chart Data
  const chartData = projectStats.slice(0, 5).map(p => ({
    name: p.name.length > 8 ? p.name.substring(0, 8) + '..' : p.name,
    fullName: p.name,
    count: p.itemCount
  }));

  const toggleExpand = (name: string) => {
    setExpandedProject(prev => prev === name ? null : name);
  };

  const getMaterialName = (id: string) => {
      const m = materials.find(mat => mat.id === id);
      return m ? `${m.name} (${m.spec})` : 'Unknown';
  };

  return (
    <div className="p-4 md:p-6 space-y-6 pb-24 animate-fade-in max-w-[1600px] mx-auto">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div>
          <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
            <HardHat className="text-orange-500" size={32} />
            현장/프로젝트 현황
          </h2>
          <p className="text-slate-500 mt-1">현장별 자재 사용량 분석</p>
        </div>
        <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
            <input 
                type="text" 
                placeholder="현장명 검색..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none transition-all"
            />
        </div>
      </div>

      {/* Top Usage Chart */}
      {chartData.length > 0 && (
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                  <TrendingUp size={20} className="text-blue-500" />
                  자재 사용 상위 프로젝트 (Top 5)
              </h3>
              <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                          <Tooltip 
                              cursor={{ fill: '#f8fafc' }}
                              contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                              formatter={(value: number) => [value, '사용 수량']}
                          />
                          <Bar dataKey="count" radius={[4, 4, 0, 0]} barSize={40}>
                              {chartData.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={index === 0 ? '#f97316' : '#3b82f6'} />
                              ))}
                          </Bar>
                      </BarChart>
                  </ResponsiveContainer>
              </div>
          </div>
      )}

      {/* Project List */}
      <div className="space-y-4">
          {projectStats.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-slate-200 text-slate-400">
                  <HardHat size={48} className="mx-auto mb-4 opacity-20" />
                  <p>등록된 현장(출고) 내역이 없습니다.</p>
              </div>
          ) : (
              projectStats.map((project) => (
                  <div key={project.name} className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden transition-all hover:shadow-md">
                      <div 
                          className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-slate-50 transition-colors"
                          onClick={() => toggleExpand(project.name)}
                      >
                          <div className="flex items-start gap-4">
                              <div className="p-3 bg-orange-50 rounded-xl text-orange-600">
                                  <MapPin size={24} />
                              </div>
                              <div>
                                  <h3 className="font-bold text-lg text-slate-800">{project.name}</h3>
                                  <div className="flex items-center gap-3 text-sm text-slate-500 mt-1">
                                      <span className="flex items-center gap-1"><Calendar size={14}/> 마지막 활동: {new Date(project.lastActive).toLocaleDateString()}</span>
                                  </div>
                              </div>
                          </div>
                          <div className="flex items-center justify-between md:justify-end gap-6 min-w-[200px]">
                              <div className="text-right">
                                  <p className="text-xs text-slate-400 font-bold uppercase">총 사용량</p>
                                  <p className="text-xl font-black text-slate-800 flex items-center justify-end gap-1">
                                      {project.itemCount} <span className="text-sm font-normal text-slate-400">ea</span>
                                  </p>
                              </div>
                              <div className="text-slate-400">
                                  {expandedProject === project.name ? <ChevronUp size={24} /> : <ChevronDown size={24} />}
                              </div>
                          </div>
                      </div>

                      {/* Expanded Details */}
                      {expandedProject === project.name && (
                          <div className="bg-slate-50 border-t border-slate-100 p-5 animate-slide-up">
                              <h4 className="font-bold text-sm text-slate-700 mb-3 flex items-center gap-2">
                                  <Package size={16} /> 사용 자재 내역
                              </h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                  {Object.entries(project.items).map(([matId, qty]) => (
                                      <div key={matId} className="bg-white p-3 rounded-lg border border-slate-200 flex justify-between items-center text-sm">
                                          <span className="font-medium text-slate-700 truncate mr-2" title={getMaterialName(matId)}>
                                              {getMaterialName(matId)}
                                          </span>
                                          <span className="font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded text-xs">
                                              {qty} ea
                                          </span>
                                      </div>
                                  ))}
                              </div>
                          </div>
                      )}
                  </div>
              ))
          )}
      </div>
    </div>
  );
};

export default ProjectManagement;