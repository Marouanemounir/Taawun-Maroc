import { useState, useEffect } from 'react';
import { Users, MapPin, Briefcase, CheckCircle, XCircle, ArrowRight, Loader2 } from 'lucide-react';

function VolunteerPortal() {
    const [volunteers, setVolunteers] = useState([]);
    const [matches, setMatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [registering, setRegistering] = useState(false);
    const [showForm, setShowForm] = useState(false);

    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        skills: [],
        location_name: '',
        latitude: null,
        longitude: null
    });

    const skillOptions = [
        { id: 'medical', label: 'Médical', labelAr: 'طبي', icon: '🏥' },
        { id: 'nurse', label: 'Infirmier', labelAr: 'ممرض', icon: '💉' },
        { id: 'first_aid', label: 'Premiers secours', labelAr: 'إسعافات أولية', icon: '🩹' },
        { id: 'search_rescue', label: 'Sauvetage', labelAr: 'إنقاذ', icon: '🚨' },
        { id: 'driver', label: 'Chauffeur', labelAr: 'سائق', icon: '🚗' },
        { id: 'logistics', label: 'Logistique', labelAr: 'لوجستيك', icon: '📦' },
        { id: 'construction', label: 'Construction', labelAr: 'بناء', icon: '🏗️' },
        { id: 'cooking', label: 'Cuisine', labelAr: 'طبخ', icon: '🍳' },
        { id: 'translation', label: 'Traduction', labelAr: 'ترجمة', icon: '🗣️' },
        { id: 'general', label: 'Général', labelAr: 'عام', icon: '👐' }
    ];

    const fetchData = async () => {
        try {
            const [volRes, matchRes] = await Promise.all([
                fetch('/api/volunteers'),
                fetch('/api/volunteers/matches')
            ]);

            setVolunteers(await volRes.json());
            setMatches(await matchRes.json());
        } catch (err) {
            console.error('Error fetching data:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 15000);
        return () => clearInterval(interval);
    }, []);

    const handleRegister = async (e) => {
        e.preventDefault();
        setRegistering(true);

        try {
            const res = await fetch('/api/volunteers', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });

            if (res.ok) {
                setShowForm(false);
                setFormData({ name: '', phone: '', skills: [], location_name: '', latitude: null, longitude: null });
                fetchData();
            }
        } catch (err) {
            console.error('Registration error:', err);
        } finally {
            setRegistering(false);
        }
    };

    const triggerMatching = async () => {
        try {
            await fetch('/api/volunteers/match', { method: 'POST' });
            setTimeout(fetchData, 1000);
        } catch (err) {
            console.error('Matching error:', err);
        }
    };

    const toggleSkill = (skillId) => {
        setFormData(prev => ({
            ...prev,
            skills: prev.skills.includes(skillId)
                ? prev.skills.filter(s => s !== skillId)
                : [...prev.skills, skillId]
        }));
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
                    <Users className="w-6 h-6 text-morocco-green" />
                    Bénévoles - المتطوعين
                </h2>

                <div className="flex gap-3">
                    <button
                        onClick={triggerMatching}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg flex items-center gap-2 transition-colors"
                    >
                        <ArrowRight className="w-4 h-4" />
                        Lancer Matching AI
                    </button>

                    <button
                        onClick={() => setShowForm(!showForm)}
                        className="px-4 py-2 bg-morocco-green hover:bg-green-700 rounded-lg transition-colors"
                    >
                        {showForm ? 'Annuler' : '+ S\'inscrire'}
                    </button>
                </div>
            </div>

            {/* Registration Form */}
            {showForm && (
                <form onSubmit={handleRegister} className="bg-slate-800/50 rounded-xl p-6 space-y-4">
                    <h3 className="text-lg font-semibold mb-4">Inscription Bénévole</h3>

                    <div className="grid grid-cols-2 gap-4">
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                            placeholder="Nom complet - الاسم الكامل"
                            className="px-4 py-3 bg-slate-700 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-morocco-green"
                            required
                        />

                        <input
                            type="tel"
                            value={formData.phone}
                            onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                            placeholder="Téléphone - الهاتف"
                            className="px-4 py-3 bg-slate-700 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-morocco-green"
                        />
                    </div>

                    <input
                        type="text"
                        value={formData.location_name}
                        onChange={(e) => setFormData(prev => ({ ...prev, location_name: e.target.value }))}
                        placeholder="Localisation (ex: Marrakech, Casablanca...)"
                        className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-morocco-green"
                    />

                    <div>
                        <label className="block text-sm text-slate-400 mb-2">Compétences - المهارات</label>
                        <div className="flex flex-wrap gap-2">
                            {skillOptions.map(skill => (
                                <button
                                    key={skill.id}
                                    type="button"
                                    onClick={() => toggleSkill(skill.id)}
                                    className={`px-3 py-2 rounded-lg flex items-center gap-2 transition-all ${formData.skills.includes(skill.id)
                                            ? 'bg-morocco-green text-white'
                                            : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                                        }`}
                                >
                                    <span>{skill.icon}</span>
                                    <span className="text-sm">{skill.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={registering || !formData.name}
                        className="w-full py-3 bg-morocco-green hover:bg-green-700 rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                    >
                        {registering ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                            <CheckCircle className="w-5 h-5" />
                        )}
                        <span>S'inscrire comme bénévole</span>
                    </button>
                </form>
            )}

            {/* Matches */}
            {matches.length > 0 && (
                <div>
                    <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                        <ArrowRight className="w-5 h-5 text-purple-400" />
                        Matchings AI ({matches.length})
                    </h3>
                    <div className="space-y-3">
                        {matches.map(match => (
                            <div key={match.id} className="bg-purple-900/30 border border-purple-700 rounded-xl p-4">
                                <div className="flex items-center justify-between">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-2">
                                            <span className="font-semibold text-purple-300">{match.volunteer_name}</span>
                                            <ArrowRight className="w-4 h-4 text-purple-400" />
                                            <span className="text-white">{match.need_type}</span>
                                        </div>
                                        <p className="text-sm text-slate-400">{match.need_text?.substring(0, 80)}...</p>
                                        <p className="text-xs text-purple-400 mt-1">{match.reasoning}</p>
                                    </div>
                                    <div className="flex flex-col items-center gap-2">
                                        <span className="px-3 py-1 bg-purple-600 rounded-full text-sm">
                                            Score: {(match.score * 100).toFixed(0)}%
                                        </span>
                                        <span className={`px-2 py-0.5 rounded text-xs ${match.status === 'accepted' ? 'bg-green-600' :
                                                match.status === 'rejected' ? 'bg-red-600' : 'bg-yellow-600'
                                            }`}>
                                            {match.status}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Volunteer List */}
            <div>
                <h3 className="text-lg font-semibold mb-3">
                    Bénévoles inscrits ({volunteers.length})
                </h3>
                <div className="grid grid-cols-2 gap-4">
                    {volunteers.map(vol => (
                        <div key={vol.id} className="bg-slate-800/50 rounded-xl p-4">
                            <div className="flex items-start justify-between">
                                <div>
                                    <h4 className="font-semibold text-white">{vol.name}</h4>
                                    <div className="flex items-center gap-1 text-sm text-slate-400 mt-1">
                                        <MapPin className="w-3 h-3" />
                                        {vol.location_name || 'Non spécifié'}
                                    </div>
                                </div>
                                <span className={`px-2 py-0.5 rounded text-xs ${vol.availability === 'available' ? 'bg-green-600' : 'bg-slate-600'
                                    }`}>
                                    {vol.availability === 'available' ? 'Disponible' : 'Occupé'}
                                </span>
                            </div>
                            <div className="flex flex-wrap gap-1 mt-3">
                                {vol.skills?.map(skill => (
                                    <span key={skill} className="px-2 py-0.5 bg-slate-700 rounded text-xs">
                                        {skillOptions.find(s => s.id === skill)?.icon} {skill}
                                    </span>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default VolunteerPortal;
