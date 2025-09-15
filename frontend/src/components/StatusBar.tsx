import React, { useState, useEffect } from 'react';
import { useFileStore } from '../stores/fileStore';
import { useQuantumStore } from '../stores/quantumStore';

interface StatusBarProps {
  activeFile: string | null;
}

const StatusBar: React.FC<StatusBarProps> = ({ activeFile }) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [networkStatus, setNetworkStatus] = useState<'online' | 'offline'>('online');
  const [cpuUsage, setCpuUsage] = useState(0);
  const [memoryUsage, setMemoryUsage] = useState(0);

  const { files, unsavedFiles, isLoading } = useFileStore();
  const {
    isEvolutionEnabled,
    realTimeMetrics,
    systemState,
    claudeIntegration,
    evolutionLog
  } = useQuantumStore();

  // Mise à jour de l'heure
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Surveillance du statut réseau
  useEffect(() => {
    const updateNetworkStatus = () => {
      setNetworkStatus(navigator.onLine ? 'online' : 'offline');
    };

    window.addEventListener('online', updateNetworkStatus);
    window.addEventListener('offline', updateNetworkStatus);

    return () => {
      window.removeEventListener('online', updateNetworkStatus);
      window.removeEventListener('offline', updateNetworkStatus);
    };
  }, []);

  // Simulation des métriques système (dans un vrai environnement, ces données viendraient du backend)
  useEffect(() => {
    const interval = setInterval(() => {
      // Simuler CPU et mémoire
      setCpuUsage(realTimeMetrics.cpu_usage * 100);
      setMemoryUsage(realTimeMetrics.memory_usage * 100);
    }, 2000);

    return () => clearInterval(interval);
  }, [realTimeMetrics]);

  // Obtenir les informations du fichier actif
  const getActiveFileInfo = () => {
    if (!activeFile) return null;

    const content = files[activeFile] || '';
    const lines = content.split('\n').length;
    const chars = content.length;
    const words = content.trim() ? content.trim().split(/\s+/).length : 0;

    // Détecter le langage basé sur l'extension
    const extension = activeFile.split('.').pop()?.toLowerCase() || '';
    const languageMap: Record<string, string> = {
      'js': 'JavaScript',
      'ts': 'TypeScript',
      'tsx': 'TypeScript React',
      'jsx': 'JavaScript React',
      'py': 'Python',
      'html': 'HTML',
      'css': 'CSS',
      'scss': 'SCSS',
      'json': 'JSON',
      'md': 'Markdown',
      'txt': 'Text',
      'yml': 'YAML',
      'yaml': 'YAML'
    };

    return {
      lines,
      chars,
      words,
      language: languageMap[extension] || 'Unknown',
      isUnsaved: unsavedFiles.has(activeFile)
    };
  };

  const activeFileInfo = getActiveFileInfo();

  // Format des pourcentages
  const formatPercent = (value: number) => `${Math.round(value)}%`;

  // Format de l'heure
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  // Couleur selon la performance
  const getPerformanceColor = (value: number) => {
    if (value < 30) return '#4CAF50'; // Vert
    if (value < 70) return '#FF9800'; // Orange
    return '#f44336'; // Rouge
  };

  // Statut de l'évolution
  const getEvolutionStatus = () => {
    if (!isEvolutionEnabled) return { text: 'PAUSE', color: '#757575' };

    switch (systemState.phase) {
      case 'initializing': return { text: 'INIT', color: '#2196F3' };
      case 'learning': return { text: 'LEARN', color: '#FF9800' };
      case 'evolving': return { text: 'EVOLVE', color: '#9C27B0' };
      case 'optimizing': return { text: 'OPTIM', color: '#4CAF50' };
      case 'healing': return { text: 'HEAL', color: '#f44336' };
      default: return { text: 'ACTIVE', color: '#4CAF50' };
    }
  };

  const evolutionStatus = getEvolutionStatus();

  return (
    <div className="status-bar">
      {/* Section gauche - Info fichier */}
      <div className="status-section status-left">
        {activeFile ? (
          <>
            <span className="status-item">
              <span className="status-icon">📄</span>
              <span className="status-text">{activeFile.split('/').pop()}</span>
              {activeFileInfo?.isUnsaved && <span className="unsaved-dot">●</span>}
            </span>

            <span className="status-separator">|</span>

            <span className="status-item">
              <span className="status-text">{activeFileInfo?.language}</span>
            </span>

            <span className="status-separator">|</span>

            <span className="status-item">
              <span className="status-text">
                {activeFileInfo?.lines} lignes
              </span>
            </span>

            <span className="status-item">
              <span className="status-text">
                {activeFileInfo?.chars} caractères
              </span>
            </span>
          </>
        ) : (
          <span className="status-item">
            <span className="status-text">Aucun fichier ouvert</span>
          </span>
        )}

        {isLoading && (
          <>
            <span className="status-separator">|</span>
            <span className="status-item loading">
              <span className="loading-spinner">⏳</span>
              <span className="status-text">Chargement...</span>
            </span>
          </>
        )}
      </div>

      {/* Section centre - Métriques système */}
      <div className="status-section status-center">
        {/* CPU */}
        <span className="status-item metric">
          <span className="status-icon">⚡</span>
          <span className="status-text">CPU</span>
          <span
            className="metric-value"
            style={{ color: getPerformanceColor(cpuUsage) }}
          >
            {formatPercent(cpuUsage)}
          </span>
        </span>

        <span className="status-separator">|</span>

        {/* Mémoire */}
        <span className="status-item metric">
          <span className="status-icon">🧠</span>
          <span className="status-text">RAM</span>
          <span
            className="metric-value"
            style={{ color: getPerformanceColor(memoryUsage) }}
          >
            {formatPercent(memoryUsage)}
          </span>
        </span>

        <span className="status-separator">|</span>

        {/* Fitness */}
        <span className="status-item metric">
          <span className="status-icon">🎯</span>
          <span className="status-text">Fitness</span>
          <span
            className="metric-value"
            style={{ color: getPerformanceColor((1 - realTimeMetrics.fitness) * 100) }}
          >
            {formatPercent(realTimeMetrics.fitness * 100)}
          </span>
        </span>

        <span className="status-separator">|</span>

        {/* Évolution */}
        <span className="status-item evolution">
          <span className="status-icon">🧬</span>
          <span className="status-text">Evolution</span>
          <span
            className="evolution-status"
            style={{ color: evolutionStatus.color }}
          >
            {evolutionStatus.text}
          </span>
          {isEvolutionEnabled && (
            <span className="pulse-indicator" style={{ backgroundColor: evolutionStatus.color }}></span>
          )}
        </span>
      </div>

      {/* Section droite - Statuts généraux */}
      <div className="status-section status-right">
        {/* Claude Code */}
        <span className="status-item claude">
          <span className="status-icon">🤖</span>
          <span className="status-text">Claude</span>
          <span className={`claude-status ${claudeIntegration.available ? 'active' : 'inactive'}`}>
            {claudeIntegration.available ? 'ON' : 'OFF'}
          </span>
          {claudeIntegration.active_requests > 0 && (
            <span className="activity-indicator">({claudeIntegration.active_requests})</span>
          )}
        </span>

        <span className="status-separator">|</span>

        {/* Réseau */}
        <span className="status-item network">
          <span className="status-icon">🌐</span>
          <span className={`network-status ${networkStatus}`}>
            {networkStatus === 'online' ? 'ON' : 'OFF'}
          </span>
        </span>

        <span className="status-separator">|</span>

        {/* Fichiers non sauvés */}
        {unsavedFiles.size > 0 && (
          <>
            <span className="status-item unsaved">
              <span className="status-icon">💾</span>
              <span className="status-text">{unsavedFiles.size} non sauvé{unsavedFiles.size > 1 ? 's' : ''}</span>
            </span>
            <span className="status-separator">|</span>
          </>
        )}

        {/* Heure */}
        <span className="status-item time">
          <span className="status-icon">🕐</span>
          <span className="status-text">{formatTime(currentTime)}</span>
        </span>
      </div>

      {/* Barre de progression pour les cycles d'évolution */}
      {isEvolutionEnabled && systemState.phase === 'evolving' && (
        <div className="evolution-progress">
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{
                animation: 'progress-pulse 2s infinite',
                backgroundColor: evolutionStatus.color
              }}
            />
          </div>
        </div>
      )}

      {/* Notifications des logs récents */}
      {evolutionLog.length > 0 && (
        <div className="status-notification">
          <span className="notification-text">
            {evolutionLog[evolutionLog.length - 1]?.substring(13) || ''} {/* Enlever le timestamp */}
          </span>
        </div>
      )}
    </div>
  );
};

export default StatusBar;