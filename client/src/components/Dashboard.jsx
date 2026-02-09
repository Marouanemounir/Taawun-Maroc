import { useState, useEffect } from 'react';
import { AlertTriangle, Clock, MapPin, Users, TrendingUp, RefreshCw } from 'lucide-react';

function Dashboard() {
    const [needs, setNeeds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({ total: 0, critical: 0, byType: {} });

    const fetchNeeds = async () => {
        try {
            const res = await fetch('/api/needs');
            const data = await res.json();
            setNeeds(data);

            // Calculate stats
            const total = data.length;
            const critical = data.filter(n => n.priority_score >= 8).length;
            const byType = data.reduce((acc, n) => {
                acc[n.type] = (acc[n.type] || 0) + 1;
                return acc;
            }, {});
            setStats({ total, critical, byType });
        } catch (err) {
            console.error('Error fetching needs:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNeeds();
        const interval = setInterval(fetchNeeds, 10000);
        return () => clearInterval(interval);
    }, []);

    const triggerPrioritize = async () => {
        try {
            await fetch('/api/needs/prioritize', { method: 'POST' });
            setTimeout(fetchNeeds, 1000);
        } catch (err) {
            console.error('Error triggering prioritization:', err);
        }
    };

    const getUrgencyClass = (score) => {
        if (score >= 9) return 'urgency-critical pulse-critical';
        if (score >= 7) return 'urgency-high';
        if (score >= 5) return 'urgency-medium';
        return 'urgency-low';
    };

    const getTypeIcon = (type) => {
        const icons = {
            food: '🍞',
            water: '💧',
            medicine: '💊',
            shelter: '🏠',
            rescue: '🚨',
            volunteers: '👥',
            supplies: '📦',
            other: '❓'
        };
        return icons[type] || '❓';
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
            {/* Stats Cards */}
            <div className="grid grid-cols-4 gap-4">
                <div className="bg-gradient-to-br from-red-600 to-red-800 rounded-xl p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-red-200 text-sm">Besoins Critiques</p>
                            <p className="text-3xl font-bold text-white">{stats.critical}</p>
                        </div>
                        <AlertTriangle className="w-10 h-10 text-red-300" />
                    </div>
                </div>

                <div className="bg-gradient-to-br from-blue-600 to-blue-800 rounded-xl p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-blue-200 text-sm">Total Besoins</p>
                            <p className="text-3xl font-bold text-white">{stats.total}</p>
                        </div>
                        <TrendingUp className="w-10 h-10 text-blue-300" />
                    </div>
                </div>

                <div className="bg-gradient-to-br from-green-600 to-green-800 rounded-xl p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-green-200 text-sm">Types de besoins</p>
                            <p className="text-3xl font-bold text-white">{Object.keys(stats.byType).length}</p>
                        </div>
                        <Users className="w-10 h-10 text-green-300" />
                    </div>
                </div>

                <div className="bg-gradient-to-br from-purple-600 to-purple-800 rounded-xl p-4">
                    <button
                        onClick={triggerPrioritize}
                        className="w-full h-full flex items-center justify-center gap-2 text-white hover:scale-105 transition-transform"
                    >
                        <RefreshCw className="w-6 h-6" />
                        <span>Re-prioriser</span>
                    </button>
                </div>
            </div>

            {/* Type Breakdown */}
            <div className="flex flex-wrap gap-2">
                {Object.entries(stats.byType).map(([type, count]) => (
                    <span
                        key={type}
                        className="px-3 py-1 rounded-full bg-slate-700 text-sm flex items-center gap-2"
                    >
                        {getTypeIcon(type)} {type}: {count}
                    </span>
                ))}
            </div>

            {/* Needs List */}
            <div className="space-y-3">
                <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-morocco-red" />
                    Besoins Prioritaires
                </h2>

                {needs.length === 0 ? (
                    <p className="text-slate-400 text-center py-8">Aucun besoin signalé</p>
                ) : (
                    needs.map((need) => (
                        <div
                            key={need.id}
                            className={`rounded-xl p-4 ${getUrgencyClass(need.priority_score || need.urgency)}`}
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className="text-2xl">{getTypeIcon(need.type)}</span>
                                        <span className="font-semibold text-white capitalize">{need.type}</span>
                                        <span className="px-2 py-0.5 rounded-full bg-black/20 text-xs">
                                            Score: {need.priority_score?.toFixed(1) || need.urgency}
                                        </span>
                                    </div>

                                    <p className="text-white/90 mb-2 font-arabic" dir="auto">
                                        {need.original_text}
                                    </p>

                                    {need.translated_text && need.translated_text !== need.original_text && (
                                        <p className="text-white/70 text-sm italic mb-2">
                                            {need.translated_text}
                                        </p>
                                    )}

                                    <div className="flex items-center gap-4 text-white/70 text-sm">
                                        <span className="flex items-center gap-1">
                                            <MapPin className="w-4 h-4" />
                                            {need.location_name || 'Unknown'}
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <Clock className="w-4 h-4" />
                                            {new Date(need.created_at).toLocaleString('fr-FR')}
                                        </span>
                                    </div>
                                </div>

                                {need.priority_reasoning && (
                                    <div className="ml-4 p-2 bg-black/20 rounded-lg max-w-xs">
                                        <p className="text-xs text-white/70">{need.priority_reasoning}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}

export default Dashboard;
