"use client";
import { useEffect, useState } from 'react';
import { db } from '@/app/src/lib/firebase';
import { 
  collection, 
  query, 
  orderBy, 
  limit, 
  onSnapshot, 
  Timestamp,
  doc,
  deleteDoc 
} from 'firebase/firestore';
import { Clock, Droplet, Thermometer, Trash2, AlertTriangle, X } from 'lucide-react';

interface Log {
  id: string;
  action: string;
  timestamp: Timestamp | null;
  temperature: number;
  soil_moisture: number;
}

export default function History() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Fungsi untuk memicu modal
  const confirmDelete = (id: string) => {
    setSelectedId(id);
    setIsModalOpen(true);
  };

  // Fungsi hapus yang sebenarnya
  const handleDelete = async () => {
    if (selectedId) {
      try {
        await deleteDoc(doc(db, "watering_logs", selectedId));
        setIsModalOpen(false);
        setSelectedId(null);
      } catch (error) {
        console.error("Gagal menghapus:", error);
        alert("Gagal menghapus data!");
      }
    }
  };

  useEffect(() => {
    const q = query(
      collection(db, "watering_logs"),
      orderBy("timestamp", "desc"),
      limit(10)
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const logData: Log[] = [];
      querySnapshot.forEach((doc) => {
        logData.push({ id: doc.id, ...doc.data() } as Log);
      });
      setLogs(logData);
    });

    return () => unsubscribe();
  }, []);

  const formatTime = (ts: Timestamp | null) => {
    if (!ts) return "Memproses...";
    try {
      return ts.toDate().toLocaleString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: 'short'
      });
    } catch (e) {
      return "Format Error";
    }
  };

  return (
    <div className="mt-10 relative">
      <div className="bg-slate-900/40 backdrop-blur-xl border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl">
        <div className="p-6 border-b border-white/5 flex items-center justify-between">
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            <Clock className="text-emerald-500" size={20} />
            Riwayat Penyiraman
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/5 text-slate-400 text-[10px] uppercase tracking-wider">
                <th className="px-6 py-4 font-bold">Waktu</th>
                <th className="px-6 py-4 font-bold">Aksi</th>
                <th className="px-6 py-4 font-bold text-center">Kondisi</th>
                <th className="px-6 py-4 font-bold text-right">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-white/5 transition-colors group">
                  <td className="px-6 py-4 text-sm text-slate-300">
                    {formatTime(log.timestamp)}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold ${
                      log.action.includes("START") 
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" 
                      : "bg-red-500/10 text-red-400 border border-red-500/20"
                    }`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex justify-center gap-4 text-xs font-bold">
                      <span className="text-orange-400">{log.temperature}°C</span>
                      <span className="text-blue-400">{log.soil_moisture}%</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => confirmDelete(log.id)}
                      className="p-2 text-slate-500 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- CUSTOM MODAL KONFIRMASI --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Overlay Gelap */}
          <div 
            className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
            onClick={() => setIsModalOpen(false)}
          ></div>
          
          {/* Kotak Modal */}
          <div className="relative bg-slate-900 border border-white/10 p-8 rounded-[2rem] shadow-2xl max-w-sm w-full text-center animate-in fade-in zoom-in duration-300">
            <div className="mx-auto w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mb-6">
              <AlertTriangle size={32} />
            </div>
            
            <h4 className="text-xl font-bold text-white mb-2">Hapus Riwayat?</h4>
            <p className="text-slate-400 text-sm mb-8">
              Data yang dihapus tidak dapat dikembalikan. Apakah Anda yakin?
            </p>
            
            <div className="flex gap-3">
              <button 
                onClick={() => setIsModalOpen(false)}
                className="flex-1 py-3 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700 transition-all"
              >
                Batal
              </button>
              <button 
                onClick={handleDelete}
                className="flex-1 py-3 rounded-xl bg-red-500 text-white font-bold hover:bg-red-600 shadow-lg shadow-red-500/20 transition-all"
              >
                Ya, Hapus
              </button>
            </div>

            {/* Tombol Close Pojok */}
            <button 
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-slate-500 hover:text-white"
            >
              <X size={20} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}