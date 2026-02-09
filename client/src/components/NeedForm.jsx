import { useState, useRef } from 'react';
import { Send, MapPin, Camera, Mic, MicOff, AlertCircle, CheckCircle, Loader2, Square } from 'lucide-react';

function NeedForm() {
    const [formData, setFormData] = useState({
        text: '',
        latitude: null,
        longitude: null,
        locationName: '',
        imageBase64: null,
        audioBase64: null
    });
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState(null);
    const [gettingLocation, setGettingLocation] = useState(false);

    // Audio recording states
    const [isRecording, setIsRecording] = useState(false);
    const [audioURL, setAudioURL] = useState(null);
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);

    // Quick phrases for common needs
    const quickPhrases = [
        { ar: 'محتاجين ماء', fr: 'Besoin d\'eau' },
        { ar: 'عندنا جرحى', fr: 'Blessés' },
        { ar: 'خصنا ماكلة', fr: 'Besoin alimentaire' },
        { ar: 'الدار طاحت', fr: 'Maison effondrée' },
        { ar: 'محتاجين دوا', fr: 'Médicaments urgents' },
        { ar: 'عندنا شيوخ/صغار', fr: 'Personnes vulnérables' }
    ];

    // Start audio recording
    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorderRef.current = new MediaRecorder(stream);
            audioChunksRef.current = [];

            mediaRecorderRef.current.ondataavailable = (event) => {
                audioChunksRef.current.push(event.data);
            };

            mediaRecorderRef.current.onstop = () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                const url = URL.createObjectURL(audioBlob);
                setAudioURL(url);

                // Convert to base64
                const reader = new FileReader();
                reader.onloadend = () => {
                    const base64 = reader.result.split(',')[1];
                    setFormData(prev => ({ ...prev, audioBase64: base64 }));
                };
                reader.readAsDataURL(audioBlob);

                // Stop all tracks
                stream.getTracks().forEach(track => track.stop());
            };

            mediaRecorderRef.current.start();
            setIsRecording(true);
        } catch (err) {
            console.error('Microphone error:', err);
            setError('Impossible d\'accéder au microphone');
        }
    };

    // Stop audio recording
    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
        }
    };

    // Clear audio
    const clearAudio = () => {
        setAudioURL(null);
        setFormData(prev => ({ ...prev, audioBase64: null }));
    };

    // Get current location
    const getCurrentLocation = () => {
        setGettingLocation(true);
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    setFormData(prev => ({
                        ...prev,
                        latitude: position.coords.latitude,
                        longitude: position.coords.longitude
                    }));
                    setGettingLocation(false);
                },
                (err) => {
                    console.error('Geolocation error:', err);
                    setGettingLocation(false);
                    setError('Impossible d\'obtenir votre position');
                }
            );
        } else {
            setError('Géolocalisation non supportée');
            setGettingLocation(false);
        }
    };

    // Handle image upload
    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64 = reader.result.split(',')[1];
                setFormData(prev => ({ ...prev, imageBase64: base64 }));
            };
            reader.readAsDataURL(file);
        }
    };

    // Submit form
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.text.trim() && !formData.audioBase64) {
            setError('Veuillez décrire votre besoin (texte ou audio)');
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const res = await fetch('/api/needs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    text: formData.text || '[Message audio - تسجيل صوتي]',
                    latitude: formData.latitude,
                    longitude: formData.longitude,
                    imageBase64: formData.imageBase64,
                    audioBase64: formData.audioBase64
                })
            });

            if (!res.ok) throw new Error('Erreur lors de l\'envoi');

            setSuccess(true);
            setFormData({ text: '', latitude: null, longitude: null, locationName: '', imageBase64: null, audioBase64: null });
            setAudioURL(null);

            setTimeout(() => setSuccess(false), 5000);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto">
            <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-white mb-2">
                    إبلاغ عن حاجة - Signaler un Besoin
                </h2>
                <p className="text-slate-400">
                    Décrivez votre besoin en darija, arabe ou français (texte ou audio)
                </p>
            </div>

            {success && (
                <div className="mb-6 p-4 bg-green-600/20 border border-green-500 rounded-xl flex items-center gap-3">
                    <CheckCircle className="w-6 h-6 text-green-500" />
                    <div>
                        <p className="text-green-400 font-semibold">Besoin envoyé avec succès!</p>
                        <p className="text-green-300 text-sm">Notre système d'IA le traite maintenant.</p>
                    </div>
                </div>
            )}

            {error && (
                <div className="mb-6 p-4 bg-red-600/20 border border-red-500 rounded-xl flex items-center gap-3">
                    <AlertCircle className="w-6 h-6 text-red-500" />
                    <p className="text-red-400">{error}</p>
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Quick Phrases */}
                <div>
                    <label className="block text-sm text-slate-400 mb-2">Phrases rapides:</label>
                    <div className="flex flex-wrap gap-2">
                        {quickPhrases.map((phrase, i) => (
                            <button
                                key={i}
                                type="button"
                                onClick={() => setFormData(prev => ({
                                    ...prev,
                                    text: prev.text + (prev.text ? ' ' : '') + phrase.ar
                                }))}
                                className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm transition-colors"
                            >
                                {phrase.ar} <span className="text-slate-400">({phrase.fr})</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Text Input */}
                <div>
                    <label className="block text-sm text-slate-400 mb-2">
                        Description du besoin - وصف الحاجة
                    </label>
                    <textarea
                        value={formData.text}
                        onChange={(e) => setFormData(prev => ({ ...prev, text: e.target.value }))}
                        placeholder="Example: محتاجين لماء وماكلة، عندنا 10 عائلات..."
                        className="w-full h-32 px-4 py-3 bg-slate-700 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-morocco-green resize-none font-arabic"
                        dir="auto"
                    />
                </div>

                {/* Audio Recording */}
                <div>
                    <label className="block text-sm text-slate-400 mb-2">
                        Message vocal - رسالة صوتية
                    </label>
                    <div className="flex items-center gap-3">
                        {!isRecording ? (
                            <button
                                type="button"
                                onClick={startRecording}
                                className="flex items-center gap-2 px-4 py-3 bg-red-600 hover:bg-red-700 rounded-xl transition-colors"
                            >
                                <Mic className="w-5 h-5" />
                                <span>Enregistrer - تسجيل</span>
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={stopRecording}
                                className="flex items-center gap-2 px-4 py-3 bg-red-600 hover:bg-red-700 rounded-xl transition-colors animate-pulse"
                            >
                                <Square className="w-5 h-5" />
                                <span>Arrêter - توقف</span>
                            </button>
                        )}

                        {isRecording && (
                            <div className="flex items-center gap-2 text-red-400">
                                <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                                <span>Enregistrement en cours...</span>
                            </div>
                        )}

                        {audioURL && !isRecording && (
                            <div className="flex items-center gap-3 flex-1">
                                <audio src={audioURL} controls className="flex-1 h-10" />
                                <button
                                    type="button"
                                    onClick={clearAudio}
                                    className="p-2 text-red-400 hover:text-red-300"
                                >
                                    ✕
                                </button>
                            </div>
                        )}
                    </div>
                    <p className="text-xs text-slate-500 mt-2">
                        💡 Parlez en darija, arabe ou français - L'IA analysera votre message
                    </p>
                </div>

                {/* Location */}
                <div>
                    <label className="block text-sm text-slate-400 mb-2">
                        Position GPS - الموقع
                    </label>
                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={getCurrentLocation}
                            disabled={gettingLocation}
                            className="flex items-center gap-2 px-4 py-3 bg-morocco-green hover:bg-green-700 rounded-xl transition-colors disabled:opacity-50"
                        >
                            {gettingLocation ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <MapPin className="w-5 h-5" />
                            )}
                            <span>Obtenir ma position</span>
                        </button>

                        {formData.latitude && (
                            <div className="flex items-center px-4 py-3 bg-slate-700 rounded-xl text-sm">
                                <MapPin className="w-4 h-4 mr-2 text-morocco-green" />
                                {formData.latitude.toFixed(4)}, {formData.longitude.toFixed(4)}
                            </div>
                        )}
                    </div>

                    <input
                        type="text"
                        value={formData.locationName}
                        onChange={(e) => setFormData(prev => ({ ...prev, locationName: e.target.value }))}
                        placeholder="Ou entrez le nom du lieu: Marrakech, Douar Taghia..."
                        className="mt-3 w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-morocco-green"
                    />
                </div>

                {/* Image Upload */}
                <div>
                    <label className="block text-sm text-slate-400 mb-2">
                        Photo (optionnel) - صورة
                    </label>
                    <label className="flex items-center justify-center gap-3 px-4 py-6 bg-slate-700 border-2 border-dashed border-slate-600 rounded-xl cursor-pointer hover:border-morocco-green transition-colors">
                        <Camera className="w-6 h-6 text-slate-400" />
                        <span className="text-slate-400">
                            {formData.imageBase64 ? '✅ Image sélectionnée' : 'Cliquez pour ajouter une photo'}
                        </span>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageUpload}
                            className="hidden"
                        />
                    </label>
                </div>

                {/* Submit */}
                <button
                    type="submit"
                    disabled={loading || (!formData.text.trim() && !formData.audioBase64)}
                    className="w-full py-4 bg-gradient-to-r from-morocco-red to-red-700 hover:from-red-700 hover:to-morocco-red text-white font-semibold rounded-xl flex items-center justify-center gap-3 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {loading ? (
                        <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            <span>Envoi en cours...</span>
                        </>
                    ) : (
                        <>
                            <Send className="w-5 h-5" />
                            <span>Envoyer - إرسال</span>
                        </>
                    )}
                </button>
            </form>

            {/* AI Processing Info */}
            <div className="mt-8 p-4 bg-slate-800/50 rounded-xl border border-slate-700">
                <h3 className="text-sm font-semibold text-slate-300 mb-2">
                    🤖 Traitement par IA
                </h3>
                <p className="text-xs text-slate-400">
                    Votre besoin sera analysé par Gemini AI pour:
                </p>
                <ul className="text-xs text-slate-400 mt-2 space-y-1">
                    <li>• Extraction automatique du type de besoin</li>
                    <li>• Transcription audio (si message vocal)</li>
                    <li>• Évaluation de l'urgence (1-10)</li>
                    <li>• Détection de doublons</li>
                    <li>• Matching avec bénévoles disponibles</li>
                </ul>
            </div>
        </div>
    );
}

export default NeedForm;
