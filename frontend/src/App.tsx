import { useEffect, useState, useRef } from 'react';
import { Droplets, Activity, Wifi, WifiOff } from 'lucide-react';
import PipelineIntelligence from './components/PipelineIntelligence';
import { AnimatePresence, motion } from 'framer-motion';

// Types
interface SensorData {
  id: string;
  name: string;
  lat: number;
  lon: number;
  timestamp: string;
  flow_rate: number;
  pressure: number;
  turbidity: number;
  ph: number;
  temperature: number;
  wsi: number;
  leak_probability: number;
  status: "NORMAL" | "WARNING" | "CRITICAL";
}

function App() {
  const [nodes, setNodes] = useState<SensorData[]>([]);
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'PIPELINE_INTELLIGENCE'>('OVERVIEW');
  const [alerts, setAlerts] = useState<{ time: string, msg: string }[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  // WebSocket Connection with Reconnect Logic
  useEffect(() => {
    const connect = () => {
      console.log("Connecting to WebSocket...");
      const ws = new WebSocket('ws://localhost:8000/ws');
      wsRef.current = ws;

      ws.onopen = () => {
        console.log("Connected");
        setIsConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const data: SensorData[] = JSON.parse(event.data);
          // Simple validation
          if (Array.isArray(data) && data.length > 0) {
            setNodes(data);

            // Check for alerts
            data.forEach(node => {
              if (node.status !== 'NORMAL') {
                setAlerts(prev => {
                  const exists = prev.some(a => a.msg.includes(node.name) && a.msg.includes(node.status));
                  if (exists) return prev;
                  return [{ time: new Date().toLocaleTimeString(), msg: `${node.status} at ${node.name}: WSI ${node.wsi}` }, ...prev].slice(0, 10);
                });
              }
            });
          }
        } catch (e) {
          console.error("Error parsing WS data", e);
        }
      };

      ws.onclose = () => {
        console.log("Disconnected. Reconnecting...");
        setIsConnected(false);
        setTimeout(connect, 3000); // Reconnect after 3s
      };

      ws.onerror = (err) => {
        console.error("WS Error", err);
        ws.close();
      };
    };

    connect();

    return () => {
      wsRef.current?.close();
    };
  }, []);

  const systemStatus = nodes.some(n => n.status === 'CRITICAL') ? 'CRITICAL' : nodes.some(n => n.status === 'WARNING') ? 'WARNING' : 'NORMAL';

  return (
    <div className="min-h-screen bg-gray-950 text-white font-sans flex flex-col overflow-hidden">
      {/* Navbar */}
      <header className="bg-gray-900 border-b border-gray-800 p-4 sticky top-0 z-50 shadow-xl">
        <div className="container mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Droplets className="text-cyan-400" size={32} />
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                Chennai Smart Water
              </h1>
              <p className="text-xs text-gray-400 tracking-wider">INFRASTRUCTURE INTELLIGENCE PLATFORM</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Tab Switcher */}
            <div className="flex bg-gray-800 rounded-lg p-1">
              {['OVERVIEW', 'PIPELINE_INTELLIGENCE'].map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab as any)}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === tab ? 'bg-cyan-600 text-white shadow-lg' : 'text-gray-400 hover:text-white'}`}
                >
                  {tab.replace('_', ' ')}
                </button>
              ))}
            </div>

            {/* Status Indicators */}
            <div className="flex items-center gap-3">
              {isConnected ? <Wifi size={20} className="text-green-500" /> : <WifiOff size={20} className="text-red-500 animate-pulse" />}

              <div className={`px-4 py-2 rounded-full font-bold flex items-center gap-2 border ${systemStatus === 'CRITICAL' ? 'bg-red-500/20 border-red-500 text-red-500' : 'bg-green-500/20 border-green-500 text-green-500'}`}>
                <Activity size={18} />
                {systemStatus}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden relative p-6">
        <AnimatePresence mode="wait">

          {/* OVERVIEW TAB */}
          {activeTab === 'OVERVIEW' && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="grid grid-cols-1 md:grid-cols-3 gap-6 h-full w-full overflow-hidden">
              {/* Node List */}
              <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 overflow-y-auto pr-2 custom-scrollbar" style={{ maxHeight: '100%' }}>
                {nodes.length === 0 && (
                  <div className="col-span-full h-64 flex flex-col items-center justify-center text-gray-500">
                    <Activity className="animate-spin mb-4 text-cyan-500" size={48} />
                    <p>Waiting for Live Sensor Data...</p>
                    {!isConnected && <p className="text-xs text-red-400 mt-2">Check Backend Connection</p>}
                  </div>
                )}
                {nodes.map(node => (
                  <div key={node.id} className={`p-4 rounded-xl border bg-gray-900/50 backdrop-blur-sm transition-all hover:border-cyan-500/50 ${node.status === 'CRITICAL' ? 'border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.3)]' : node.status === 'WARNING' ? 'border-yellow-500' : 'border-gray-800'}`}>
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="font-bold text-lg text-gray-100">{node.name}</h3>
                        <div className="text-xs text-gray-500 font-mono">{node.id}</div>
                      </div>
                      <div className={`w-3 h-3 rounded-full ${node.status === 'CRITICAL' ? 'bg-red-500 animate-ping' : 'bg-green-500'}`} />
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="bg-gray-800/50 p-2 rounded">
                        <div className="text-gray-400 text-xs">FLOW</div>
                        <div className="font-mono text-cyan-300">{node.flow_rate.toFixed(1)} L/m</div>
                      </div>
                      <div className="bg-gray-800/50 p-2 rounded">
                        <div className="text-gray-400 text-xs">PRESSURE</div>
                        <div className="font-mono text-purple-300">{node.pressure.toFixed(1)} bar</div>
                      </div>
                      <div className="bg-gray-800/50 p-2 rounded">
                        <div className="text-gray-400 text-xs">WSI SCORE</div>
                        <div className={`font-bold ${node.wsi < 50 ? 'text-red-400' : 'text-green-400'}`}>{node.wsi}</div>
                      </div>
                      <div className="bg-gray-800/50 p-2 rounded">
                        <div className="text-gray-400 text-xs">LEAK PROB</div>
                        <div className="font-mono text-orange-300">{node.leak_probability}%</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Stats Side Panel */}
              <div className="space-y-6">
                {/* Alerts Card */}
                <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                  <h3 className="text-lg font-bold mb-4">System Health</h3>
                  <div className="space-y-3 h-64 overflow-y-auto custom-scrollbar">
                    {alerts.map((a, i) => (
                      <div key={i} className="text-sm p-3 bg-red-500/10 border-l-2 border-red-500 text-gray-300">
                        <span className="text-xs text-gray-500 block mb-1">{a.time}</span>
                        {a.msg}
                      </div>
                    ))}
                    {alerts.length === 0 && <div className="text-center text-gray-600 mt-10">No Active Alerts</div>}
                  </div>
                </div>

                {/* WSI Card (Re-added) */}
                <div className="bg-gradient-to-br from-blue-900/20 to-cyan-900/20 border border-cyan-900/30 rounded-xl p-6 text-center shadow-lg">
                  <h3 className="text-lg font-bold text-cyan-100">City Water Safety Index</h3>
                  <div className="text-5xl font-black text-cyan-400 my-4">
                    {nodes.length > 0 ? (nodes.reduce((acc, n) => acc + n.wsi, 0) / nodes.length).toFixed(1) : '--'}
                  </div>
                  <div className="text-sm text-cyan-200/60">Average System Quality</div>
                </div>
              </div>
            </motion.div>
          )}

          {/* PIPELINE INTELLIGENCE TAB */}
          {activeTab === 'PIPELINE_INTELLIGENCE' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full w-full absolute inset-0 p-6 pt-0">
              <PipelineIntelligence nodes={nodes} />
            </motion.div>
          )}

        </AnimatePresence>
      </main>
    </div>
  );
}

export default App;
