
import React, { useEffect, useState } from 'react';
import { analyticsTracker, LevelAnalyticsEvent } from '../utils/AnalyticsTracker';
import { balancerAI } from '../utils/BalancerAI';
import Button from './Button';
import RetroIcon from './RetroIcon';

interface Props {
    onClose: () => void;
}

const DevDashboard: React.FC<Props> = ({ onClose }) => {
    const [history, setHistory] = useState<LevelAnalyticsEvent[]>([]);
    const [stats, setStats] = useState<any>(null);
    const [aiReport, setAiReport] = useState<any>(null);

    const refresh = () => {
        setHistory(analyticsTracker.getHistory());
        setStats(analyticsTracker.getStats());
        setAiReport(balancerAI.getReport());
    };

    useEffect(() => {
        refresh();
    }, []);

    const handleReset = () => {
        if (confirm("Clear all analytics data?")) {
            analyticsTracker.reset();
            refresh();
        }
    };

    // Safe Stats
    const winRate = stats ? stats.winRate.toFixed(1) : "0";
    const avgShots = stats ? stats.avgShots.toFixed(1) : "0";
    const totalGames = stats ? stats.totalGames : 0;

    return (
        <div className="absolute inset-0 z-50 bg-slate-950 flex flex-col animate-in slide-in-from-right duration-300 font-mono text-sm">

            {/* Header */}
            <div className="p-4 bg-slate-900 border-b border-white/10 flex justify-between items-center shadow-lg">
                <div className="flex items-center gap-3">
                    <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors">
                        <RetroIcon name="arrow-left" size={20} />
                    </button>
                    <div>
                        <h1 className="text-lg font-bold text-cyan-400 flex items-center gap-2">
                            <RetroIcon name="activity" size={18} /> ANALYTICS DASHBOARD
                        </h1>
                        <div className="text-[10px] text-slate-500 uppercase tracking-widest">Local Session Data</div>
                    </div>
                </div>
                <button onClick={handleReset} className="p-2 bg-red-900/30 text-red-400 hover:bg-red-900/50 rounded-lg border border-red-900 flex gap-2 items-center text-xs font-bold transition-colors">
                    <RetroIcon name="trash" size={14} /> RESET
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 bg-slate-950/50">

                {/* KPI Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                    <div className="bg-slate-900 p-4 rounded-xl border border-white/5">
                        <div className="text-slate-500 text-xs uppercase mb-1 flex items-center gap-1"><RetroIcon name="target" size={12} /> Win Rate</div>
                        <div className={`text-2xl font-bold ${Number(winRate) > 50 ? 'text-green-400' : 'text-red-400'}`}>{winRate}%</div>
                    </div>
                    <div className="bg-slate-900 p-4 rounded-xl border border-white/5">
                        <div className="text-slate-500 text-xs uppercase mb-1 flex items-center gap-1"><RetroIcon name="chart" size={12} /> Avg Shots</div>
                        <div className="text-2xl font-bold text-yellow-400">{avgShots}</div>
                    </div>
                    <div className="bg-slate-900 p-4 rounded-xl border border-white/5">
                        <div className="text-slate-500 text-xs uppercase mb-1 flex items-center gap-1"><RetroIcon name="clock" size={12} /> Total Games</div>
                        <div className="text-2xl font-bold text-white">{totalGames}</div>
                    </div>
                    <div className="bg-slate-900 p-4 rounded-xl border border-white/5">
                        <div className="text-slate-500 text-xs uppercase mb-1">AI Tuning</div>
                        <div className="text-xl font-bold text-purple-400">{aiReport?.recommendedMultiplier.toFixed(2)}x</div>
                        <div className="text-[10px] text-slate-600 truncate">{aiReport?.reason}</div>
                    </div>
                </div>

                {/* Recent History Table */}
                <div className="bg-slate-900 rounded-xl border border-white/5 overflow-hidden mb-8">
                    <div className="p-3 bg-slate-800/50 border-b border-white/5 font-bold text-slate-400 text-xs uppercase tracking-wider">
                        Recent Sessions (Last 20)
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="text-slate-500 border-b border-white/5 text-[10px] uppercase">
                                    <th className="p-3">Result</th>
                                    <th className="p-3">Level</th>
                                    <th className="p-3">Shots</th>
                                    <th className="p-3">Pops</th>
                                    <th className="p-3">Time</th>
                                    <th className="p-3 text-right">Date</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {[...history].reverse().slice(0, 20).map((evt, i) => (
                                    <tr key={i} className="hover:bg-white/5 transition-colors">
                                        <td className="p-3">
                                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${evt.result === 'WIN' ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'}`}>
                                                {evt.result}
                                            </span>
                                        </td>
                                        <td className="p-3 text-slate-300 font-bold">{evt.level}</td>
                                        <td className="p-3 text-slate-400">{evt.shots}</td>
                                        <td className="p-3 text-slate-400">{evt.pops}</td>
                                        <td className="p-3 text-slate-400">{Math.round(evt.duration)}s</td>
                                        <td className="p-3 text-right text-slate-600 text-[10px]">
                                            {new Date(evt.timestamp).toLocaleTimeString()}
                                        </td>
                                    </tr>
                                ))}
                                {history.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="p-8 text-center text-slate-600 italic">No data recorded yet.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* AI Logic Explainer */}
                <div className="bg-slate-900/50 border border-dashed border-white/10 rounded-xl p-4 text-xs text-slate-500 leading-relaxed">
                    <strong className="text-slate-400 block mb-2">AUTO-BALANCE LOGIC:</strong>
                    Current Algorithm monitors the last 10 games.
                    <ul className="list-disc pl-4 space-y-1 mt-1">
                        <li>Win Rate &lt; 40% triggers difficulty reduction (0.9x).</li>
                        <li>Avg Shots &gt; 25 (struggle) reduces difficulty (0.85x).</li>
                        <li>Avg Shots &lt; 8 (speedrun) increases difficulty (1.15x).</li>
                        <li>Level &lt; 5 capped at 0.8x multiplier.</li>
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default DevDashboard;
