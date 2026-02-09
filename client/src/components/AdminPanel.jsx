import { useState, useEffect } from 'react';
import { FileText, Download, RefreshCw, Activity, Loader2 } from 'lucide-react';

function AdminPanel() {
    const [reports, setReports] = useState([]);
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [activeTab, setActiveTab] = useState('reports');

    const fetchData = async () => {
        try {
            const [reportsRes, logsRes] = await Promise.all([
                fetch('/api/reports'),
                fetch('/api/reports/logs')
            ]);

            setReports(await reportsRes.json());
            setLogs(await logsRes.json());
        } catch (err) {
            console.error('Error fetching data:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 10000);
        return () => clearInterval(interval);
    }, []);

    const generateReport = async () => {
        setGenerating(true);
        try {
            const res = await fetch('/api/reports/generate', { method: 'POST' });
            const report = await res.json();
            setReports(prev => [report, ...prev]);
        } catch (err) {
            console.error('Report generation error:', err);
        } finally {
            setGenerating(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="spinner"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                    <FileText className="w-6 h-6 text-morocco-green" />
                    Administration - الإدارة
                </h2>

                <button
                    onClick={generateReport}
                    disabled={generating}
                    className="px-4 py-2 bg-morocco-green hover:bg-green-700 rounded-lg flex items-center gap-2 transition-colors disabled:opacity-50"
                >
                    {generating ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                        <RefreshCw className="w-4 h-4" />
                    )}
                    Générer Rapport
                </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 border-b border-slate-700">
                <button
                    onClick={() => setActiveTab('reports')}
                    className={`px-4 py-2 -mb-px transition-colors ${activeTab === 'reports'
                            ? 'border-b-2 border-morocco-green text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                >
                    Rapports ({reports.length})
                </button>
                <button
                    onClick={() => setActiveTab('logs')}
                    className={`px-4 py-2 -mb-px transition-colors ${activeTab === 'logs'
                            ? 'border-b-2 border-morocco-green text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                >
                    <span className="flex items-center gap-2">
                        <Activity className="w-4 h-4" />
                        Activité Agents ({logs.length})
                    </span>
                </button>
            </div>

            {/* Reports Tab */}
            {activeTab === 'reports' && (
                <div className="space-y-4">
                    {reports.length === 0 ? (
                        <div className="text-center py-12 text-slate-400">
                            <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                            <p>Aucun rapport généré</p>
                            <p className="text-sm">Cliquez sur "Générer Rapport" pour créer un rapport</p>
                        </div>
                    ) : (
                        reports.map(report => (
                            <div key={report.id} className="bg-slate-800/50 rounded-xl p-6 space-y-4">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <h3 className="text-lg font-semibold text-white">{report.title}</h3>
                                        <p className="text-sm text-slate-400">
                                            {new Date(report.created_at || report.generated_at).toLocaleString('fr-FR')}
                                        </p>
                                    </div>
                                    <button className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors">
                                        <Download className="w-4 h-4" />
                                    </button>
                                </div>

                                {/* Stats */}
                                {report.stats && (
                                    <div className="grid grid-cols-4 gap-3">
                                        <div className="bg-slate-700/50 rounded-lg p-3 text-center">
                                            <p className="text-2xl font-bold text-white">{report.stats.total_needs || 0}</p>
                                            <p className="text-xs text-slate-400">Total besoins</p>
                                        </div>
                                        <div className="bg-red-900/30 rounded-lg p-3 text-center">
                                            <p className="text-2xl font-bold text-red-400">{report.stats.critical_needs || 0}</p>
                                            <p className="text-xs text-slate-400">Critiques</p>
                                        </div>
                                        <div className="bg-green-900/30 rounded-lg p-3 text-center">
                                            <p className="text-2xl font-bold text-green-400">{report.stats.total_volunteers || 0}</p>
                                            <p className="text-xs text-slate-400">Bénévoles</p>
                                        </div>
                                        <div className="bg-purple-900/30 rounded-lg p-3 text-center">
                                            <p className="text-2xl font-bold text-purple-400">{report.stats.active_matches || 0}</p>
                                            <p className="text-xs text-slate-400">Matchings</p>
                                        </div>
                                    </div>
                                )}

                                {/* French Summary */}
                                <div className="bg-blue-900/20 border border-blue-800 rounded-lg p-4">
                                    <h4 className="text-sm font-semibold text-blue-300 mb-2">🇫🇷 Résumé (Français)</h4>
                                    <p className="text-sm text-slate-300">{report.summary_fr}</p>
                                </div>

                                {/* Arabic Summary */}
                                <div className="bg-green-900/20 border border-green-800 rounded-lg p-4" dir="rtl">
                                    <h4 className="text-sm font-semibold text-green-300 mb-2">🇲🇦 ملخص (العربية)</h4>
                                    <p className="text-sm text-slate-300 font-arabic">{report.summary_ar}</p>
                                </div>

                                {/* Priority Zones */}
                                {report.priority_zones && report.priority_zones.length > 0 && (
                                    <div>
                                        <h4 className="text-sm font-semibold text-slate-300 mb-2">Zones Prioritaires</h4>
                                        <div className="flex flex-wrap gap-2">
                                            {report.priority_zones.map((zone, i) => (
                                                <span
                                                    key={i}
                                                    className={`px-3 py-1 rounded-full text-sm ${zone.urgency === 'critical' ? 'bg-red-600' :
                                                            zone.urgency === 'high' ? 'bg-orange-600' : 'bg-yellow-600'
                                                        }`}
                                                >
                                                    {zone.location}: {zone.reason}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Recommendations */}
                                {report.recommendations && report.recommendations.length > 0 && (
                                    <div>
                                        <h4 className="text-sm font-semibold text-slate-300 mb-2">Recommandations</h4>
                                        <ul className="list-disc list-inside text-sm text-slate-400 space-y-1">
                                            {report.recommendations.map((rec, i) => (
                                                <li key={i}>{rec}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </div>
            )}

            {/* Agent Logs Tab */}
            {activeTab === 'logs' && (
                <div className="space-y-2">
                    {logs.length === 0 ? (
                        <div className="text-center py-12 text-slate-400">
                            <Activity className="w-12 h-12 mx-auto mb-4 opacity-50" />
                            <p>Aucune activité enregistrée</p>
                        </div>
                    ) : (
                        logs.map(log => (
                            <div
                                key={log.id}
                                className="bg-slate-800/50 rounded-lg p-3 flex items-center gap-4 hover:bg-slate-800 transition-colors"
                            >
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${log.agent_name === 'Ingestion' ? 'bg-blue-600' :
                                        log.agent_name === 'Prioritization' ? 'bg-orange-600' :
                                            log.agent_name === 'Matching' ? 'bg-purple-600' : 'bg-green-600'
                                    }`}>
                                    {log.agent_name === 'Ingestion' ? '📥' :
                                        log.agent_name === 'Prioritization' ? '📊' :
                                            log.agent_name === 'Matching' ? '🔗' : '📋'}
                                </div>

                                <div className="flex-1">
                                    <div className="flex items-center gap-2">
                                        <span className="font-semibold text-white">{log.agent_name}</span>
                                        <span className="text-slate-500">→</span>
                                        <span className="text-slate-300">{log.action}</span>
                                    </div>
                                    <div className="text-xs text-slate-500 mt-1">
                                        <span>In: {log.input_summary?.substring(0, 50)}...</span>
                                        <span className="mx-2">|</span>
                                        <span>Out: {log.output_summary?.substring(0, 50)}...</span>
                                    </div>
                                </div>

                                <div className="text-xs text-slate-500">
                                    {new Date(log.created_at).toLocaleTimeString('fr-FR')}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}
        </div>
    );
}

export default AdminPanel;
