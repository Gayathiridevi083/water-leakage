import { useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Icon } from 'leaflet';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Tube, Sphere } from '@react-three/drei';
import * as THREE from 'three';
import { Info, AlertTriangle, Droplets, Activity } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// --- Icons ---
const RedIcon = new Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/markers-default/red-2x.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

const GreenIcon = new Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/markers-default/green-2x.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

const VioletIcon = new Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/markers-default/violet-2x.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

interface NodeData {
    id: string;
    flow_rate: number;
    pressure: number;
    wsi: number;
    leak_probability: number;
    status: string;
    lat: number;
    lon: number;
    name: string;
}

// Stats Panel
function SidePanel({ selectedNode }: { selectedNode: NodeData | null }) {
    if (!selectedNode) return (
        <div className="absolute top-4 right-4 w-80 bg-gray-900/90 backdrop-blur border border-gray-700 p-6 rounded-xl shadow-2xl z-[1000] text-center pointer-events-auto">
            <Info className="mx-auto text-cyan-400 mb-2" size={32} />
            <h3 className="text-xl font-bold text-gray-200">Select a Node</h3>
            <p className="text-gray-500 text-sm">Click on any pipeline marker on the map to view real-time intelligence.</p>
        </div>
    );

    const wsiColor = selectedNode.wsi > 80 ? 'text-green-500' : selectedNode.wsi > 50 ? 'text-yellow-500' : 'text-red-500';

    return (
        <motion.div
            initial={{ x: 50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            key={selectedNode.id}
            className="absolute top-4 right-4 w-80 bg-gray-900/95 backdrop-blur border border-gray-700 p-6 rounded-xl shadow-2xl z-[1000] pointer-events-auto"
        >
            <div className="flex justify-between items-start mb-6">
                <div>
                    <h2 className="text-xl font-bold text-white leading-tight">{selectedNode.name}</h2>
                    <div className="text-xs text-gray-500 mb-2">{selectedNode.id}</div>
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${selectedNode.status === 'CRITICAL' ? 'bg-red-500 text-white' : selectedNode.status === 'WARNING' ? 'bg-yellow-500 text-black' : 'bg-green-500 text-black'}`}>
                        {selectedNode.status}
                    </span>
                </div>
                {selectedNode.status === 'CRITICAL' && <AlertTriangle className="text-red-500 animate-pulse" size={28} />}
            </div>

            <div className="space-y-6">
                {/* WSI Gauge */}
                <div className="text-center relative">
                    <svg className="w-24 h-24 mx-auto transform -rotate-90">
                        <circle cx="48" cy="48" r="40" stroke="#374151" strokeWidth="6" fill="transparent" />
                        <circle
                            cx="48" cy="48" r="40"
                            stroke="currentColor"
                            strokeWidth="6"
                            fill="transparent"
                            strokeDasharray={251}
                            strokeDashoffset={251 - (251 * selectedNode.wsi) / 100}
                            className={wsiColor}
                        />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className={`text-2xl font-bold ${wsiColor}`}>{selectedNode.wsi}</span>
                        <span className="text-[10px] text-gray-400">WSI</span>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="bg-gray-800 p-2 rounded-lg">
                        <div className="flex items-center gap-1 text-cyan-400 mb-1">
                            <Droplets size={14} /> <span className="text-[10px]">FLOW</span>
                        </div>
                        <div className="text-lg font-mono">{selectedNode.flow_rate.toFixed(0)}</div>
                    </div>
                    <div className="bg-gray-800 p-2 rounded-lg">
                        <div className="flex items-center gap-1 text-purple-400 mb-1">
                            <Activity size={14} /> <span className="text-[10px]">PRES</span>
                        </div>
                        <div className="text-lg font-mono">{selectedNode.pressure.toFixed(1)}</div>
                    </div>
                </div>

                <div className="bg-gray-800 p-3 rounded-lg">
                    <div className="flex justify-between items-center mb-1">
                        <span className="text-[10px] text-gray-400">LEAK PROB</span>
                        <span className={`text-xs font-bold ${selectedNode.leak_probability > 70 ? 'text-red-500' : 'text-green-500'}`}>
                            {selectedNode.leak_probability}%
                        </span>
                    </div>
                    <div className="w-full bg-gray-700 h-1.5 rounded-full overflow-hidden">
                        <div
                            className={`h-full ${selectedNode.leak_probability > 70 ? 'bg-red-500' : 'bg-green-500'}`}
                            style={{ width: `${selectedNode.leak_probability}%` }}
                        />
                    </div>
                </div>
            </div>
        </motion.div>
    );
}

// 3D Pipe Internal Component
function PipeVisualizer({ status }: { status: string }) {
    const curve = useMemo(() => new THREE.CatmullRomCurve3([
        new THREE.Vector3(-8, 0, 0),
        new THREE.Vector3(-4, 1.5, 0),
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(4, -1.5, 0),
        new THREE.Vector3(8, 0, 0),
    ]), []);

    const color = status === 'CRITICAL' ? '#ef4444' : status === 'WARNING' ? '#a855f7' : '#22c55e';

    return (
        <group>
            <ambientLight intensity={0.5} />
            <pointLight position={[10, 10, 10]} />
            <Tube args={[curve, 64, 2, 8, false]}>
                <meshStandardMaterial color={color} transparent opacity={0.6} wireframe={false} roughness={0.2} metalness={0.8} />
            </Tube>
            <Sphere position={[-8, 0, 0]} args={[2.5]}><meshStandardMaterial color={color} /></Sphere>
            <Sphere position={[8, 0, 0]} args={[2.5]}><meshStandardMaterial color={color} /></Sphere>
        </group>
    );
}


export default function PipelineIntelligence({ nodes }: { nodes: NodeData[] }) {
    const [selectedNode, setSelectedNode] = useState<NodeData | null>(null);
    const center = [13.0300, 80.2250]; // T-Nagar Center

    const systemStatus = nodes.some(n => n.status === 'CRITICAL') ? 'CRITICAL' : nodes.some(n => n.status === 'WARNING') ? 'WARNING' : 'NORMAL';

    return (
        <div className="flex flex-col h-full w-full gap-4">
            {/* Split View: Map (Top) & 3D (Bottom) */}

            {/* Top: Geospatial Map */}
            <div className="relative h-2/3 w-full rounded-xl overflow-hidden border border-gray-800 shadow-2xl">
                <MapContainer center={center as any} zoom={13} style={{ height: '100%', width: '100%' }}>
                    {/* Dark Matter Tiles */}
                    <TileLayer
                        attribution='&copy; <a href="https://carto.com/attributions">CARTO</a>'
                        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                    />

                    {/* Pipeline Route */}
                    <Polyline
                        positions={nodes.map(n => [n.lat, n.lon])}
                        color={systemStatus === 'CRITICAL' ? '#ef4444' : '#06b6d4'}
                        weight={4}
                        dashArray="10, 10"
                        opacity={0.6}
                    />

                    {/* Nodes */}
                    {nodes.map(node => (
                        <Marker
                            key={node.id}
                            position={[node.lat, node.lon]}
                            icon={node.status === 'CRITICAL' ? RedIcon : node.status === 'WARNING' ? VioletIcon : GreenIcon}
                            eventHandlers={{
                                click: () => setSelectedNode(node),
                            }}
                        />
                    ))}
                </MapContainer>

                <SidePanel selectedNode={selectedNode} />
            </div>

            {/* Bottom: 3D Digital Twin & Alerts */}
            <div className="h-1/3 w-full grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 3D View */}
                <div className="md:col-span-2 bg-black rounded-xl border border-gray-800 relative overflow-hidden">
                    <div className="absolute top-2 left-2 z-10 bg-black/50 px-2 py-1 rounded text-xs text-cyan-400 font-mono">
                        DIGITAL TWIN LIVE FEED
                    </div>
                    <Canvas camera={{ position: [0, 0, 15], fov: 45 }}>
                        <PipeVisualizer status={systemStatus} />
                        <OrbitControls autoRotate enableZoom={false} />
                    </Canvas>
                </div>

                {/* Alert/Log Box */}
                <div className="bg-gray-900 rounded-xl border border-gray-800 p-4 overflow-hidden flex flex-col">
                    <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-2">System Events</h3>
                    <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2">
                        {nodes.filter(n => n.status !== 'NORMAL').map((n, i) => (
                            <div key={i} className={`text-xs p-2 rounded border-l-2 ${n.status === 'CRITICAL' ? 'bg-red-900/20 border-red-500' : 'bg-yellow-900/20 border-yellow-500'}`}>
                                <div className="font-bold">{n.name}</div>
                                <div>{n.status} - WSI: {n.wsi}</div>
                            </div>
                        ))}
                        {nodes.every(n => n.status === 'NORMAL') && (
                            <div className="text-center text-gray-600 text-xs mt-10">System Nominal</div>
                        )}
                    </div>
                </div>
            </div>

            {/* Critical Alert Overlay */}
            <AnimatePresence>
                {systemStatus === 'CRITICAL' && (
                    <motion.div
                        initial={{ y: 50, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 50, opacity: 0 }}
                        className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-red-600 text-white px-8 py-3 rounded-full font-bold shadow-[0_0_20px_rgba(220,38,38,0.6)] z-50 flex items-center gap-3"
                    >
                        <AlertTriangle className="animate-bounce" />
                        CRITICAL PIPELINE FAILURE DETECTED
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
