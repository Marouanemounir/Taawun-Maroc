import { Bot, ArrowRight } from 'lucide-react';

function AgentFlow({ logs = [] }) {
    const agents = [
        { id: 'Ingestion', name: 'Ingestion', nameAr: 'استقبال', icon: '📥', color: 'from-blue-500 to-blue-700' },
        { id: 'Prioritization', name: 'Prioritization', nameAr: 'ترتيب', icon: '📊', color: 'from-orange-500 to-orange-700' },
        { id: 'Matching', name: 'Matching', nameAr: 'مطابقة', icon: '🔗', color: 'from-purple-500 to-purple-700' },
        { id: 'Reporting', name: 'Reporting', nameAr: 'تقارير', icon: '📋', color: 'from-green-500 to-green-700' }
    ];

    // Get recent activity per agent
    const getAgentActivity = (agentId) => {
        return logs.filter(l => l.agent_name === agentId).length;
    };

    return (
        <div className="bg-slate-800/50 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-4">
                <Bot className="w-5 h-5 text-morocco-green" />
                <span className="text-sm font-semibold text-white">Agent Flow</span>
            </div>

            <div className="space-y-2">
                {agents.map((agent, index) => (
                    <div key={agent.id}>
                        <div className={`
              relative p-3 rounded-lg bg-gradient-to-r ${agent.color}
              flex items-center justify-between
              ${getAgentActivity(agent.id) > 0 ? 'ring-2 ring-white/30 ring-offset-2 ring-offset-slate-800' : ''}
            `}>
                            <div className="flex items-center gap-2">
                                <span className="text-xl">{agent.icon}</span>
                                <div>
                                    <p className="text-sm font-medium text-white">{agent.name}</p>
                                    <p className="text-xs text-white/70">{agent.nameAr}</p>
                                </div>
                            </div>

                            {getAgentActivity(agent.id) > 0 && (
                                <span className="px-2 py-0.5 bg-white/20 rounded-full text-xs">
                                    {getAgentActivity(agent.id)}
                                </span>
                            )}
                        </div>

                        {index < agents.length - 1 && (
                            <div className="flex justify-center py-1">
                                <ArrowRight className="w-4 h-4 text-slate-500 flow-arrow" />
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {/* Recent Activity */}
            <div className="mt-4 pt-4 border-t border-slate-700">
                <p className="text-xs text-slate-400 mb-2">Dernière activité:</p>
                {logs.slice(0, 2).map(log => (
                    <div key={log.id} className="text-xs text-slate-500 truncate mb-1">
                        {log.agent_name}: {log.action}
                    </div>
                ))}
                {logs.length === 0 && (
                    <p className="text-xs text-slate-600 italic">En attente...</p>
                )}
            </div>
        </div>
    );
}

export default AgentFlow;
