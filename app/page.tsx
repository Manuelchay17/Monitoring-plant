"use client";
import { useEffect, useState } from 'react';
import { 
  Thermometer, 
  Droplets, 
  Power, 
  Wind, 
  RefreshCw, 
  Leaf, 
  Activity, 
  ShieldAlert,
  Cpu,
  Settings2
} from 'lucide-react';
import { db } from '@/app/src/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import History from '@/app/components/History';

export default function Dashboard() {
  const [data, setData] = useState({ 
    temp: 0, 
    humidity: 0, 
    soil: 0, 
    relay: 0, 
    motion: 0,
    systemMode: 1 // V10: 1 = AUTO, 0 = MANUAL
  });
  const [isSwitching, setIsSwitching] = useState(false);
  const [isModeLoading, setIsModeLoading] = useState(false);
  const token = "638xPwy28eeZrAyikGtno-VPvnUqP7bn";

  const fetchData = async () => {
    try {
      const [t, h, s, r, m, mode] = await Promise.all([
        fetch(`https://blynk.cloud/external/api/get?token=${token}&V0`).then(res => res.text()),
        fetch(`https://blynk.cloud/external/api/get?token=${token}&V1`).then(res => res.text()),
        fetch(`https://blynk.cloud/external/api/get?token=${token}&V2`).then(res => res.text()),
        fetch(`https://blynk.cloud/external/api/get?token=${token}&V12`).then(res => res.text()),
        fetch(`https://blynk.cloud/external/api/get?token=${token}&V3`).then(res => res.text()),
        fetch(`https://blynk.cloud/external/api/get?token=${token}&V10`).then(res => res.text()),
      ]);

      setData({
        temp: parseFloat(t) || 0,
        humidity: parseFloat(h) || 0,
        soil: parseInt(s) || 0,
        relay: parseInt(r) || 0,
        motion: parseInt(m) || 0,
        systemMode: parseInt(mode) || 0
      });
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const toggleSystemMode = async () => {
    const newMode = data.systemMode === 1 ? 0 : 1;
    setIsModeLoading(true);
    try {
      await fetch(`https://blynk.cloud/external/api/update?token=${token}&V10=${newMode}`);
      setData(prev => ({ ...prev, systemMode: newMode }));
    } catch (e) {
      alert("Gagal mengubah mode sistem!");
    } finally {
      setIsModeLoading(false);
    }
  };

  const toggleRelay = async () => {
    const oldState = data.relay;
    const newState = oldState === 1 ? 0 : 1;
    const action = newState === 1 ? "START WATERING" : "STOP WATERING";
    
    setData(prev => ({ ...prev, relay: newState }));
    setIsSwitching(true);

    try {
      await Promise.all([
        fetch(`https://blynk.cloud/external/api/update?token=${token}&V12=${newState}`),
        addDoc(collection(db, "watering_logs"), {
          action: action,
          timestamp: serverTimestamp(),
          temperature: data.temp,
          soil_moisture: data.soil,
          mode: data.systemMode === 1 ? "AUTO" : "MANUAL"
        })
      ]);
    } catch (e) {
      setData(prev => ({ ...prev, relay: oldState }));
      alert("Koneksi gagal! Silakan coba lagi.");
    } finally {
      setIsSwitching(false);
      fetchData();
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <main className="relative min-h-screen flex flex-col items-center justify-center bg-slate-950 overflow-x-hidden font-sans p-4">
      {/* Background Decor */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-900/20 blur-[120px] rounded-full"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-900/20 blur-[120px] rounded-full"></div>

      <div className="relative z-10 w-full max-w-4xl">
        {/* Header */}
        <div className="text-center mb-10">
          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-medium mb-4 transition-all duration-500 ${
            data.motion === 1 
            ? 'bg-red-500/20 border-red-500/50 text-red-400 animate-pulse' 
            : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
          }`}>
            {data.motion === 1 ? <ShieldAlert size={16} /> : <Leaf size={16} />}
            {data.motion === 1 ? "MOTION DETECTED!" : "Smart Garden System Active"}
          </div>
          
          <h1 className="text-5xl font-black text-white tracking-tight italic uppercase">
            Plant<span className="text-emerald-500">Monitoring</span>
          </h1>
        </div>

        {/* Dashboard Grid */}
        <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 p-8 rounded-[2.5rem] shadow-2xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* Stats Section */}
            <div className="space-y-4">
              <StatCard icon={<Thermometer size={28}/>} label="Temperature" value={`${data.temp}°C`} color="orange" />
              <StatCard icon={<Wind size={28}/>} label="Humidity" value={`${data.humidity}%`} color="cyan" />
              <StatCard icon={<Droplets size={28}/>} label="Soil Moisture" value={`${data.soil}%`} color="blue" isSoil={true} soilValue={data.soil} />
              <StatCard 
                icon={<Activity size={28}/>} 
                label="Security Status" 
                value={data.motion === 1 ? "ALARM" : "SECURE"} 
                color={data.motion === 1 ? "red" : "emerald"} 
              />
            </div>

            {/* Control Section */}
            <div className={`flex flex-col items-center justify-center p-8 rounded-[2rem] border transition-all duration-500 ${
              data.relay === 1 
              ? 'bg-emerald-500/10 border-emerald-500/40 shadow-[0_0_50px_-10px_rgba(16,185,129,0.1)]' 
              : 'bg-white/5 border-white/5'
            }`}>
              
              {/* MODE TOGGLE CARD */}
              <div className="w-full bg-slate-950/50 rounded-2xl p-4 border border-white/5 mb-8 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${data.systemMode === 1 ? 'bg-emerald-500/20 text-emerald-500' : 'bg-slate-800 text-slate-400'}`}>
                    <Settings2 size={20} />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">System Mode</p>
                    <p className="text-sm font-bold text-white">{data.systemMode === 1 ? 'AUTOMATIC' : 'MANUAL'}</p>
                  </div>
                </div>
                <button 
                  onClick={toggleSystemMode}
                  disabled={isModeLoading}
                  className={`relative w-12 h-6 rounded-full transition-colors duration-300 ${data.systemMode === 1 ? 'bg-emerald-500' : 'bg-slate-700'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all duration-300 ${data.systemMode === 1 ? 'left-7' : 'left-1'}`}></div>
                </button>
              </div>

              <div className={`mb-6 p-6 rounded-full transition-all duration-700 ${
                data.relay === 1 ? 'bg-emerald-500 text-white shadow-[0_0_30px_rgba(16,185,129,0.5)] rotate-[360deg]' : 'bg-slate-800 text-slate-500'
              }`}>
                <Power size={48} strokeWidth={2.5} />
              </div>
              
              <p className="text-slate-400 mb-2 uppercase text-[10px] tracking-[0.2em] font-bold">Pump Status</p>
              <h3 className={`text-3xl font-black mb-8 ${data.relay === 1 ? 'text-emerald-400' : 'text-slate-600'}`}>
                {isSwitching ? "..." : (data.relay === 1 ? 'WATERING' : 'STANDBY')}
              </h3>

              <button 
                onClick={toggleRelay}
                disabled={isSwitching}
                className={`w-full py-4 rounded-2xl font-black text-lg transition-all active:scale-95 shadow-lg flex items-center justify-center gap-3 ${
                  data.relay === 1 
                  ? 'bg-red-500/20 text-red-500 border border-red-500/50 hover:bg-red-500 hover:text-white' 
                  : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                } ${isSwitching ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {isSwitching && <RefreshCw size={20} className="animate-spin" />}
                {data.relay === 1 ? "FORCE STOP" : "START WATERING"}
              </button>

              {data.systemMode === 1 && (
                <p className="mt-4 text-[10px] text-slate-500 text-center italic">
                  *Device is in Auto Mode. Sensor will override manual control if soil is dry.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Real-time History Table */}
        <History />
      </div>
    </main>
  );
}

function StatCard({ icon, label, value, color, isSoil = false, soilValue = 0 }) {
  const colorMap = {
    orange: "text-orange-500 bg-orange-500/10 border-orange-500/30",
    cyan: "text-cyan-500 bg-cyan-500/10 border-cyan-500/30",
    blue: "text-blue-500 bg-blue-500/10 border-blue-500/30",
    red: "text-red-400 bg-red-500/20 border-red-500/40 animate-pulse",
    emerald: "text-emerald-500 bg-emerald-500/10 border-emerald-500/30",
  };

  return (
    <div className={`flex items-center gap-5 p-5 rounded-3xl bg-white/5 border border-white/5 hover:bg-white/[0.08] transition-all duration-300`}>
      <div className={`p-3 rounded-2xl ${colorMap[color]}`}>
        {icon}
      </div>
      <div className="flex-1">
        <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">{label}</p>
        <h2 className="text-2xl font-bold text-white">{value}</h2>
        {isSoil && (
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-2">
            <div className="h-full bg-blue-500 transition-all duration-1000" style={{ width: `${soilValue}%` }}></div>
          </div>
        )}
      </div>
    </div>
  );
}