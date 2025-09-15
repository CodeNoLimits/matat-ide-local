import React, { useState, useEffect } from 'react';

interface DashboardProps {
  onFileSelect: (filePath: string) => void;
  realTimeMetrics: {
    fitness: number;
    evolution_progress?: number;
    quantum_coherence?: number;
    consciousness_level?: number;
    memoryUsage?: number;
    cpuUsage?: number;
  };
}

interface ProjectStats {
  files: number;
  linesOfCode: number;
  size: string;
  language: string;
  health: number;
}

interface GitStatus {
  branch: string;
  commitsAhead: number;
  commitsBehind: number;
  uncommittedChanges: number;
  lastCommit: string;
  status: 'clean' | 'modified' | 'staged';
}

const Dashboard: React.FC<DashboardProps> = ({ onFileSelect, realTimeMetrics }) => {
  const [projectStats, setProjectStats] = useState<ProjectStats>({
    files: 120,
    linesOfCode: 2500,
    size: '5MB',
    language: 'JavaScript',
    health: 95
  });

  const [gitStatus, setGitStatus] = useState<GitStatus>({
    branch: 'main',
    commitsAhead: 0,
    commitsBehind: 0,
    uncommittedChanges: 3,
    lastCommit: '2 hours ago',
    status: 'modified'
  });

  const [recentFiles] = useState([
    { name: 'App.tsx', path: '/src/App.tsx', modified: '5 min ago' },
    { name: 'Dashboard.tsx', path: '/src/components/Dashboard.tsx', modified: '10 min ago' },
    { name: 'server.js', path: '/backend/server.js', modified: '1 hour ago' },
    { name: 'package.json', path: '/package.json', modified: '2 hours ago' }
  ]);

  const handleAnalyze = () => {
    console.log('Analyzing project...');
  };

  const handleBuild = () => {
    console.log('Building project...');
  };

  const handleCommit = () => {
    console.log('Opening commit dialog...');
  };

  const handlePush = () => {
    console.log('Pushing to remote...');
  };

  const getHealthColor = (health: number) => {
    if (health >= 90) return '#00ff88';
    if (health >= 70) return '#ffaa00';
    return '#ff4444';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'clean': return '#00ff88';
      case 'modified': return '#ffaa00';
      case 'staged': return '#00aaff';
      default: return '#666';
    }
  };

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Dashboard</h1>
        <div className="dashboard-actions">
          <button className="action-btn primary" onClick={handleAnalyze}>
            <span className="btn-icon">🔍</span>
            Analyze
          </button>
          <button className="action-btn success" onClick={handleBuild}>
            <span className="btn-icon">⚡</span>
            Build
          </button>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Project Overview Panel */}
        <div className="dashboard-panel project-overview">
          <div className="panel-header">
            <h3>Project Overview</h3>
            <span className="panel-icon">📊</span>
          </div>
          <div className="panel-content">
            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-label">Files</span>
                <span className="stat-value">{projectStats.files}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Lines of code</span>
                <span className="stat-value">{projectStats.linesOfCode.toLocaleString()}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Size</span>
                <span className="stat-value">{projectStats.size}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Language</span>
                <span className="stat-value">{projectStats.language}</span>
              </div>
            </div>

            <div className="health-indicator">
              <div className="health-label">
                <span>Health</span>
                <span
                  className="health-value"
                  style={{ color: getHealthColor(projectStats.health) }}
                >
                  {projectStats.health}%
                </span>
              </div>
              <div className="health-bar">
                <div
                  className="health-fill"
                  style={{
                    width: `${projectStats.health}%`,
                    backgroundColor: getHealthColor(projectStats.health)
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Git Status Panel */}
        <div className="dashboard-panel git-status">
          <div className="panel-header">
            <h3>Git Status</h3>
            <span className="panel-icon">🔄</span>
          </div>
          <div className="panel-content">
            <div className="git-info">
              <div className="git-branch">
                <span className="branch-icon">🌿</span>
                <span className="branch-name">{gitStatus.branch}</span>
                <span
                  className="status-indicator"
                  style={{ color: getStatusColor(gitStatus.status) }}
                >
                  ●
                </span>
              </div>

              <div className="git-stats">
                <div className="git-stat">
                  <span className="stat-icon">⬆️</span>
                  <span>{gitStatus.commitsAhead} ahead</span>
                </div>
                <div className="git-stat">
                  <span className="stat-icon">⬇️</span>
                  <span>{gitStatus.commitsBehind} behind</span>
                </div>
                <div className="git-stat">
                  <span className="stat-icon">📝</span>
                  <span>{gitStatus.uncommittedChanges} uncommitted</span>
                </div>
              </div>

              <div className="last-commit">
                <span className="commit-label">Last commit:</span>
                <span className="commit-time">{gitStatus.lastCommit}</span>
              </div>
            </div>

            <div className="git-actions">
              <button className="git-btn primary" onClick={handleCommit}>
                <span className="btn-icon">💾</span>
                Commit
              </button>
              <button className="git-btn secondary" onClick={handlePush}>
                <span className="btn-icon">🚀</span>
                Push
              </button>
            </div>
          </div>
        </div>

        {/* Recent Files Panel */}
        <div className="dashboard-panel recent-files">
          <div className="panel-header">
            <h3>Recent Files</h3>
            <span className="panel-icon">📁</span>
          </div>
          <div className="panel-content">
            <div className="files-list">
              {recentFiles.map((file, index) => (
                <div
                  key={index}
                  className="file-item"
                  onClick={() => onFileSelect(file.path)}
                >
                  <div className="file-info">
                    <span className="file-name">{file.name}</span>
                    <span className="file-path">{file.path}</span>
                  </div>
                  <span className="file-modified">{file.modified}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* System Metrics Panel */}
        <div className="dashboard-panel system-metrics">
          <div className="panel-header">
            <h3>System Metrics</h3>
            <span className="panel-icon">⚡</span>
          </div>
          <div className="panel-content">
            <div className="metrics-grid">
              <div className="metric-item">
                <span className="metric-label">Fitness</span>
                <div className="metric-bar">
                  <div
                    className="metric-fill fitness"
                    style={{ width: `${realTimeMetrics.fitness * 100}%` }}
                  />
                </div>
                <span className="metric-value">{Math.round(realTimeMetrics.fitness * 100)}%</span>
              </div>

              <div className="metric-item">
                <span className="metric-label">Evolution</span>
                <div className="metric-bar">
                  <div
                    className="metric-fill evolution"
                    style={{ width: `${(realTimeMetrics.evolution_progress || 0) * 100}%` }}
                  />
                </div>
                <span className="metric-value">{Math.round((realTimeMetrics.evolution_progress || 0) * 100)}%</span>
              </div>

              <div className="metric-item">
                <span className="metric-label">Quantum</span>
                <div className="metric-bar">
                  <div
                    className="metric-fill quantum"
                    style={{ width: `${(realTimeMetrics.quantum_coherence || 0) * 100}%` }}
                  />
                </div>
                <span className="metric-value">{Math.round((realTimeMetrics.quantum_coherence || 0) * 100)}%</span>
              </div>

              <div className="metric-item">
                <span className="metric-label">Consciousness</span>
                <div className="metric-bar">
                  <div
                    className="metric-fill consciousness"
                    style={{ width: `${(realTimeMetrics.consciousness_level || 0) * 100}%` }}
                  />
                </div>
                <span className="metric-value">{Math.round((realTimeMetrics.consciousness_level || 0) * 100)}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;