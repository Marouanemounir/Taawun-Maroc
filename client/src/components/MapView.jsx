import { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Custom marker icons by urgency
const createIcon = (color) => L.divIcon({
    className: 'custom-marker',
    html: `<div style="
    background: ${color};
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 3px solid white;
    box-shadow: 0 2px 8px rgba(0,0,0,0.4);
  "></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
});

const urgencyIcons = {
    critical: createIcon('#DC2626'),
    high: createIcon('#EA580C'),
    medium: createIcon('#EAB308'),
    low: createIcon('#22C55E'),
};

function HeatmapLayer({ data }) {
    const map = useMap();

    useEffect(() => {
        if (!data || data.length === 0) return;

        // Load leaflet.heat dynamically
        const script = document.createElement('script');
        script.src = 'https://unpkg.com/leaflet.heat@0.2.0/dist/leaflet-heat.js';
        script.onload = () => {
            if (window.L.heatLayer) {
                const heat = window.L.heatLayer(data, {
                    radius: 25,
                    blur: 15,
                    maxZoom: 10,
                    gradient: {
                        0.4: '#22C55E',
                        0.6: '#EAB308',
                        0.8: '#EA580C',
                        1.0: '#DC2626'
                    }
                }).addTo(map);

                return () => map.removeLayer(heat);
            }
        };
        document.head.appendChild(script);
    }, [data, map]);

    return null;
}

function MapView() {
    const [geoData, setGeoData] = useState(null);
    const [heatmapData, setHeatmapData] = useState([]);
    const [showHeatmap, setShowHeatmap] = useState(true);
    const [loading, setLoading] = useState(true);

    // Morocco center coordinates
    const moroccoCenter = [31.7917, -7.0926];

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [geoRes, heatRes] = await Promise.all([
                    fetch('/api/needs/geo'),
                    fetch('/api/needs/heatmap')
                ]);

                const geo = await geoRes.json();
                const heat = await heatRes.json();

                setGeoData(geo);
                setHeatmapData(heat);
            } catch (err) {
                console.error('Error fetching map data:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
        const interval = setInterval(fetchData, 15000);
        return () => clearInterval(interval);
    }, []);

    const getUrgencyLevel = (score) => {
        if (score >= 9) return 'critical';
        if (score >= 7) return 'high';
        if (score >= 5) return 'medium';
        return 'low';
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-full">
                <div className="spinner"></div>
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col">
            {/* Controls */}
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-white">
                    Carte des Besoins - خريطة الاحتياجات
                </h2>
                <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 text-slate-300">
                        <input
                            type="checkbox"
                            checked={showHeatmap}
                            onChange={(e) => setShowHeatmap(e.target.checked)}
                            className="w-4 h-4 rounded"
                        />
                        <span>Heatmap</span>
                    </label>

                    {/* Legend */}
                    <div className="flex items-center gap-2 text-xs">
                        <span className="flex items-center gap-1">
                            <div className="w-3 h-3 rounded-full bg-red-600"></div> Critique
                        </span>
                        <span className="flex items-center gap-1">
                            <div className="w-3 h-3 rounded-full bg-orange-500"></div> Urgent
                        </span>
                        <span className="flex items-center gap-1">
                            <div className="w-3 h-3 rounded-full bg-yellow-500"></div> Moyen
                        </span>
                        <span className="flex items-center gap-1">
                            <div className="w-3 h-3 rounded-full bg-green-500"></div> Faible
                        </span>
                    </div>
                </div>
            </div>

            {/* Map */}
            <div className="flex-1 rounded-xl overflow-hidden border border-slate-600">
                <MapContainer
                    center={moroccoCenter}
                    zoom={6}
                    style={{ height: '100%', width: '100%' }}
                >
                    <TileLayer
                        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    />

                    {showHeatmap && <HeatmapLayer data={heatmapData} />}

                    {geoData?.features?.map((feature) => {
                        const { coordinates } = feature.geometry;
                        const { id, type, urgency, text, location_name } = feature.properties;
                        const level = getUrgencyLevel(urgency);

                        return (
                            <Marker
                                key={id}
                                position={[coordinates[1], coordinates[0]]}
                                icon={urgencyIcons[level]}
                            >
                                <Popup>
                                    <div className="p-2 min-w-[200px]">
                                        <div className="flex items-center gap-2 mb-2">
                                            <span className={`px-2 py-0.5 rounded text-xs text-white ${level === 'critical' ? 'bg-red-600' :
                                                    level === 'high' ? 'bg-orange-500' :
                                                        level === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                                                }`}>
                                                {type}
                                            </span>
                                            <span className="font-semibold">{location_name}</span>
                                        </div>
                                        <p className="text-sm" dir="auto">{text}</p>
                                        <p className="text-xs text-gray-500 mt-2">
                                            Urgence: {urgency}/10
                                        </p>
                                    </div>
                                </Popup>
                            </Marker>
                        );
                    })}
                </MapContainer>
            </div>

            {/* Stats */}
            <div className="mt-4 flex items-center justify-center gap-8 text-sm text-slate-400">
                <span>{geoData?.features?.length || 0} besoins sur la carte</span>
                <span>|</span>
                <span>Dernière mise à jour: {new Date().toLocaleTimeString('fr-FR')}</span>
            </div>
        </div>
    );
}

export default MapView;
