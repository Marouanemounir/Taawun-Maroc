import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import {
    Home,
    Map,
    Users,
    FileText,
    PlusCircle,
    Activity,
    Globe,
    AlertTriangle
} from 'lucide-react';

import Dashboard from './components/Dashboard';
import MapView from './components/MapView';
import NeedForm from './components/NeedForm';
import VolunteerPortal from './components/VolunteerPortal';
import AdminPanel from './components/AdminPanel';
import AgentFlow from './components/AgentFlow';

function App() {
    const [lang, setLang] = useState('fr');
    const [agentLogs, setAgentLogs] = useState([]);

    const translations = {
        fr: {
            title: 'Taawun Maroc',
            subtitle: 'Coordination Humanitaire',
            dashboard: 'Tableau de bord',
            map: 'Carte',
            submit: 'Signaler',
            volunteers: 'Bénévoles',
            admin: 'Rapports'
        },
        ar: {
            title: 'تعاون المغرب',
            subtitle: 'التنسيق الإنساني',
            dashboard: 'لوحة التحكم',
            map: 'الخريطة',
            submit: 'إبلاغ',
            volunteers: 'المتطوعين',
            admin: 'التقارير'
        }
    };

    const t = translations[lang];

    // Fetch agent logs periodically
    useEffect(() => {
        const fetchLogs = async () => {
            try {
                const res = await fetch('/api/reports/logs?limit=10');
                const data = await res.json();
                setAgentLogs(data);
            } catch (err) {
                console.error('Error fetching logs:', err);
            }
        };
        fetchLogs();
        const interval = setInterval(fetchLogs, 5000);
        return () => clearInterval(interval);
    }, []);

    return (
        <BrowserRouter>
            <div className="min-h-screen flex flex-col">
                {/* Header */}
                <header className="glass-card mx-4 mt-4 px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full morocco-gradient flex items-center justify-center">
                            <AlertTriangle className="w-6 h-6 text-white" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-white">{t.title}</h1>
                            <p className="text-sm text-slate-400">{t.subtitle}</p>
                        </div>
                    </div>

                    {/* Language Toggle */}
                    <div className="flex items-center gap-3">
                        <Globe className="w-5 h-5 text-slate-400" />
                        <select
                            value={lang}
                            onChange={(e) => setLang(e.target.value)}
                            className="bg-slate-700 text-white px-3 py-2 rounded-lg border border-slate-600 focus:outline-none focus:border-morocco-green"
                        >
                            <option value="fr">Français</option>
                            <option value="ar">العربية</option>
                        </select>
                    </div>
                </header>

                <div className="flex flex-1 gap-4 p-4">
                    {/* Sidebar Navigation */}
                    <nav className="glass-card w-64 p-4 flex flex-col gap-2">
                        <NavLink
                            to="/"
                            className={({ isActive }) =>
                                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${isActive
                                    ? 'bg-morocco-green text-white'
                                    : 'text-slate-300 hover:bg-slate-700'
                                }`
                            }
                        >
                            <Home className="w-5 h-5" />
                            <span>{t.dashboard}</span>
                        </NavLink>

                        <NavLink
                            to="/map"
                            className={({ isActive }) =>
                                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${isActive
                                    ? 'bg-morocco-green text-white'
                                    : 'text-slate-300 hover:bg-slate-700'
                                }`
                            }
                        >
                            <Map className="w-5 h-5" />
                            <span>{t.map}</span>
                        </NavLink>

                        <NavLink
                            to="/submit"
                            className={({ isActive }) =>
                                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${isActive
                                    ? 'bg-morocco-red text-white'
                                    : 'text-slate-300 hover:bg-slate-700'
                                }`
                            }
                        >
                            <PlusCircle className="w-5 h-5" />
                            <span>{t.submit}</span>
                        </NavLink>

                        <NavLink
                            to="/volunteers"
                            className={({ isActive }) =>
                                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${isActive
                                    ? 'bg-morocco-green text-white'
                                    : 'text-slate-300 hover:bg-slate-700'
                                }`
                            }
                        >
                            <Users className="w-5 h-5" />
                            <span>{t.volunteers}</span>
                        </NavLink>

                        <NavLink
                            to="/admin"
                            className={({ isActive }) =>
                                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${isActive
                                    ? 'bg-morocco-green text-white'
                                    : 'text-slate-300 hover:bg-slate-700'
                                }`
                            }
                        >
                            <FileText className="w-5 h-5" />
                            <span>{t.admin}</span>
                        </NavLink>

                        {/* Agent Flow Visualization */}
                        <div className="mt-auto">
                            <AgentFlow logs={agentLogs} />
                        </div>
                    </nav>

                    {/* Main Content */}
                    <main className="flex-1 glass-card p-6 overflow-auto">
                        <Routes>
                            <Route path="/" element={<Dashboard />} />
                            <Route path="/map" element={<MapView />} />
                            <Route path="/submit" element={<NeedForm />} />
                            <Route path="/volunteers" element={<VolunteerPortal />} />
                            <Route path="/admin" element={<AdminPanel />} />
                        </Routes>
                    </main>
                </div>
            </div>
        </BrowserRouter>
    );
}

export default App;
