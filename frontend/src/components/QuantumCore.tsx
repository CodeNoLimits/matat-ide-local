import React, { useEffect, useState } from 'react';
import { useQuantumStore } from '../stores/quantumStore';

interface SystemMetrics {
  cpu_usage: number;
  memory_usage: number;
  fitness: number;
  consciousness_level: number;
  uptime: number;
  evolution_cycles: number;
  mutations_applied: number;
  error_rate: number;
  response_time: number;
  user_satisfaction: number;
}

interface Mutation {
  id: string;
  type: 'optimization' | 'feature' | 'healing' | 'evolution';
  description: string;
  fitness_impact: number;
  timestamp: number;
  status: 'pending' | 'applied' | 'rejected' | 'testing';
  performance_gain?: number;
}

interface SystemState {
  phase: 'initializing' | 'learning' | 'evolving' | 'optimizing' | 'healing';
  last_evolution: number;
  next_evolution: number;
  adaptation_score: number;
  learning_patterns: string[];
  active_healing: boolean;
}

interface QuantumCoreProps {
  metrics: SystemMetrics;
  mutations: Mutation[];
  systemState: SystemState;
  evolutionEnabled: boolean;
}

const QuantumCore: React.FC<QuantumCoreProps> = ({
  metrics,
  mutations,
  systemState,
  evolutionEnabled
}) => {
  const [selectedTab, setSelectedTab] = useState<'overview' | 'mutations' | 'logs' | 'metrics'>('overview');
  const {
    evolutionLog,
    applyMutation,
    rejectMutation,
    triggerHealing,
    realTimeMetrics,
    updateMetrics
  } = useQuantumStore();

  // Animation des métriques en temps réel
  useEffect(() => {
    const interval = setInterval(() => {
      // Simuler des fluctuations réalistes
      const variance = () => (Math.random() - 0.5) * 0.02; // ±2%

      updateMetrics({
        cpu_usage: Math.max(0, Math.min(1, realTimeMetrics.cpu_usage + variance())),
        memory_usage: Math.max(0, Math.min(1, realTimeMetrics.memory_usage + variance())),
        consciousness_level: Math.max(0, Math.min(1, realTimeMetrics.consciousness_level + variance() * 0.5)),
        response_time: Math.max(10, realTimeMetrics.response_time + variance() * 10),
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [realTimeMetrics, updateMetrics]);

  // Formatage des métriques
  const formatPercent = (value: number) => `${Math.round(value * 100)}%`;
  const formatUptime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  // Couleur basée sur la performance
  const getPerformanceColor = (value: number) => {
    if (value > 0.8) return '#4CAF50'; // Vert
    if (value > 0.6) return '#FF9800'; // Orange
    return '#f44336'; // Rouge
  };

  const renderOverview = () => (
    <div className="quantum-overview">
      {/* État du système */}
      <div className="system-status">
        <h3>🧬 État Quantique</h3>
        <div className="status-grid">
          <div className="status-item">
            <span className="status-label">Phase:</span>
            <span className={`status-value phase-${systemState.phase}`}>
              {systemState.phase.toUpperCase()}
            </span>
          </div>
          <div className="status-item">
            <span className="status-label">Évolution:</span>
            <span className={`status-value ${evolutionEnabled ? 'active' : 'inactive'}`}>
              {evolutionEnabled ? 'ACTIVE' : 'PAUSE'}
            </span>
          </div>
          <div className="status-item">
            <span className="status-label">Healing:</span>
            <span className={`status-value ${systemState.active_healing ? 'active' : 'inactive'}`}>
              {systemState.active_healing ? 'EN COURS' : 'STANDBY'}
            </span>
          </div>
        </div>
      </div>

      {/* Métriques essentielles */}
      <div className="core-metrics">
        <h3>📊 Métriques Core</h3>
        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-header">
              <span className="metric-icon">🧠</span>
              <span className="metric-name">Conscience</span>
            </div>
            <div className="metric-value">
              {formatPercent(realTimeMetrics.consciousness_level)}
            </div>
            <div className="metric-bar">
              <div
                className="metric-fill"
                style={{
                  width: formatPercent(realTimeMetrics.consciousness_level),
                  backgroundColor: getPerformanceColor(realTimeMetrics.consciousness_level)
                }}
              />
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-header">
              <span className="metric-icon">⚡</span>
              <span className="metric-name">Fitness</span>
            </div>
            <div className="metric-value">
              {formatPercent(realTimeMetrics.fitness)}
            </div>
            <div className="metric-bar">
              <div
                className="metric-fill"
                style={{
                  width: formatPercent(realTimeMetrics.fitness),
                  backgroundColor: getPerformanceColor(realTimeMetrics.fitness)
                }}
              />
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-header">
              <span className="metric-icon">🔄</span>
              <span className="metric-name">Évolution</span>
            </div>
            <div className="metric-value">
              #{realTimeMetrics.evolution_cycles}
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-header">
              <span className="metric-icon">🧬</span>
              <span className="metric-name">Mutations</span>
            </div>
            <div className="metric-value">
              {realTimeMetrics.mutations_applied}
            </div>
          </div>
        </div>
      </div>

      {/* Actions rapides */}
      <div className="quick-actions">
        <h3>⚡ Actions Rapides</h3>
        <div className="action-buttons">
          <button
            className="quantum-btn healing"
            onClick={triggerHealing}
            disabled={systemState.active_healing}
          >
            🔧 Déclencher Healing
          </button>

          <button
            className="quantum-btn evolution"
            onClick={() => useQuantumStore.getState().generateRandomMutation()}
          >
            🧬 Forcer Mutation
          </button>

          <button
            className="quantum-btn analyze"
            onClick={() => {
              // Analyser les patterns utilisateur
              console.log('Analyse des patterns...');
            }}
          >
            🔍 Analyser Patterns
          </button>
        </div>
      </div>
    </div>
  );

  const renderMutations = () => (
    <div className="mutations-panel">
      <h3>🧬 Mutations Système</h3>

      <div className="mutations-stats">
        <div className="stat">
          <span className="stat-label">Pending:</span>
          <span className="stat-value">
            {mutations.filter(m => m.status === 'pending').length}
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">Applied:</span>
          <span className="stat-value">
            {mutations.filter(m => m.status === 'applied').length}
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">Success Rate:</span>
          <span className="stat-value">
            {mutations.length > 0
              ? Math.round((mutations.filter(m => m.status === 'applied').length / mutations.length) * 100)
              : 0}%
          </span>
        </div>
      </div>

      <div className="mutations-list">
        {mutations.slice(-10).reverse().map((mutation) => (
          <div key={mutation.id} className={`mutation-item ${mutation.status}`}>
            <div className="mutation-header">
              <span className={`mutation-type ${mutation.type}`}>
                {mutation.type.toUpperCase()}
              </span>
              <span className={`mutation-status ${mutation.status}`}>
                {mutation.status.toUpperCase()}
              </span>
            </div>

            <div className="mutation-description">
              {mutation.description}
            </div>

            <div className="mutation-details">
              <span className="fitness-impact">
                Impact: {mutation.fitness_impact > 0 ? '+' : ''}
                {Math.round(mutation.fitness_impact * 100)}%
              </span>
              {mutation.performance_gain && (
                <span className="performance-gain">
                  Gain: +{Math.round(mutation.performance_gain)}%
                </span>
              )}
              <span className="timestamp">
                {new Date(mutation.timestamp).toLocaleTimeString()}
              </span>
            </div>

            {mutation.status === 'pending' && (
              <div className="mutation-actions">
                <button
                  className="quantum-btn small approve"
                  onClick={() => applyMutation(mutation)}
                >
                  ✅ Appliquer
                </button>
                <button
                  className="quantum-btn small reject"
                  onClick={() => rejectMutation(mutation.id)}
                >
                  ❌ Rejeter
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  const renderLogs = () => (
    <div className="evolution-logs">
      <h3>📜 Logs d'Évolution</h3>

      <div className="logs-container">
        {evolutionLog.slice(-20).reverse().map((log, index) => (
          <div key={index} className="log-entry">
            {log}
          </div>
        ))}
      </div>

      <div className="logs-actions">
        <button
          className="quantum-btn small"
          onClick={() => useQuantumStore.getState().clearLogs?.()}
        >
          🗑️ Vider les logs
        </button>

        <button
          className="quantum-btn small"
          onClick={() => {
            const logsText = evolutionLog.join('\n');
            navigator.clipboard.writeText(logsText);
          }}
        >
          📋 Copier
        </button>
      </div>
    </div>
  );

  const renderMetrics = () => (
    <div className="detailed-metrics">
      <h3>📈 Métriques Détaillées</h3>

      <div className="metrics-categories">
        <div className="metric-category">
          <h4>🖥️ Système</h4>
          <div className="metric-items">
            <div className="metric-item">
              <span>CPU Usage:</span>
              <span>{formatPercent(realTimeMetrics.cpu_usage)}</span>
            </div>
            <div className="metric-item">
              <span>Memory Usage:</span>
              <span>{formatPercent(realTimeMetrics.memory_usage)}</span>
            </div>
            <div className="metric-item">
              <span>Uptime:</span>
              <span>{formatUptime(realTimeMetrics.uptime)}</span>
            </div>
          </div>
        </div>

        <div className="metric-category">
          <h4>⚡ Performance</h4>
          <div className="metric-items">
            <div className="metric-item">
              <span>Response Time:</span>
              <span>{Math.round(realTimeMetrics.response_time)}ms</span>
            </div>
            <div className="metric-item">
              <span>Error Rate:</span>
              <span>{formatPercent(realTimeMetrics.error_rate)}</span>
            </div>
            <div className="metric-item">
              <span>User Satisfaction:</span>
              <span>{formatPercent(realTimeMetrics.user_satisfaction)}</span>
            </div>
          </div>
        </div>

        <div className="metric-category">
          <h4>🧬 Évolution</h4>
          <div className="metric-items">
            <div className="metric-item">
              <span>Evolution Cycles:</span>
              <span>{realTimeMetrics.evolution_cycles}</span>
            </div>
            <div className="metric-item">
              <span>Mutations Applied:</span>
              <span>{realTimeMetrics.mutations_applied}</span>
            </div>
            <div className="metric-item">
              <span>Fitness Score:</span>
              <span>{formatPercent(realTimeMetrics.fitness)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="quantum-core">
      {/* Tabs de navigation */}
      <div className="quantum-tabs">
        <button
          className={`tab ${selectedTab === 'overview' ? 'active' : ''}`}
          onClick={() => setSelectedTab('overview')}
        >
          🧬 Vue d'ensemble
        </button>
        <button
          className={`tab ${selectedTab === 'mutations' ? 'active' : ''}`}
          onClick={() => setSelectedTab('mutations')}
        >
          🔬 Mutations
        </button>
        <button
          className={`tab ${selectedTab === 'logs' ? 'active' : ''}`}
          onClick={() => setSelectedTab('logs')}
        >
          📜 Logs
        </button>
        <button
          className={`tab ${selectedTab === 'metrics' ? 'active' : ''}`}
          onClick={() => setSelectedTab('metrics')}
        >
          📊 Métriques
        </button>
      </div>

      {/* Contenu des tabs */}
      <div className="quantum-content">
        {selectedTab === 'overview' && renderOverview()}
        {selectedTab === 'mutations' && renderMutations()}
        {selectedTab === 'logs' && renderLogs()}
        {selectedTab === 'metrics' && renderMetrics()}
      </div>

      {/* Indicateur d'état en bas */}
      <div className="quantum-status-bar">
        <div className="status-indicator">
          <span className={`pulse ${evolutionEnabled ? 'active' : 'inactive'}`}></span>
          <span>Quantum Core {evolutionEnabled ? 'ACTIVE' : 'STANDBY'}</span>
        </div>

        <div className="next-evolution">
          Prochaine évolution: {new Date(systemState.next_evolution).toLocaleTimeString()}
        </div>
      </div>
    </div>
  );
};

export default QuantumCore;