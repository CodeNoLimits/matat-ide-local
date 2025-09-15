import React, { useState, useEffect } from 'react';
import { githubAgent, GitHubRepository, PullRequest } from '../agents/GitHubAgent';
import { useQuantumStore } from '../stores/quantumStore';

interface GitHubPanelProps {
  isVisible: boolean;
  onClose: () => void;
}

const GitHubPanel: React.FC<GitHubPanelProps> = ({ isVisible, onClose }) => {
  const [activeTab, setActiveTab] = useState<'repos' | 'status' | 'commits' | 'prs'>('repos');
  const [repositories, setRepositories] = useState<GitHubRepository[]>([]);
  const [selectedRepo, setSelectedRepo] = useState<GitHubRepository | null>(null);
  const [pullRequests, setPullRequests] = useState<PullRequest[]>([]);
  const [gitStatus, setGitStatus] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isConfigured, setIsConfigured] = useState(false);
  const [tokenInput, setTokenInput] = useState('');

  const { logEvolution } = useQuantumStore();

  // Vérifier la configuration GitHub au chargement
  useEffect(() => {
    if (isVisible) {
      checkGitHubConnection();
    }
  }, [isVisible]);

  const checkGitHubConnection = async () => {
    try {
      const connected = await githubAgent.testConnection();
      setIsConfigured(connected);
      if (connected) {
        loadRepositories();
        loadGitStatus();
      }
    } catch (error) {
      setIsConfigured(false);
    }
  };

  const configureGitHub = async () => {
    if (!tokenInput.trim()) return;

    setIsLoading(true);
    try {
      await githubAgent.configure({ token: tokenInput });
      setIsConfigured(true);
      setTokenInput('');
      await loadRepositories();
      logEvolution('🐙 GitHub configuré avec succès');
    } catch (error) {
      logEvolution(`❌ Erreur configuration GitHub: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const loadRepositories = async () => {
    setIsLoading(true);
    try {
      const repos = await githubAgent.getRepositories();
      setRepositories(repos);
      if (repos.length > 0) {
        setSelectedRepo(repos[0]);
        loadPullRequests(repos[0]);
      }
    } catch (error) {
      logEvolution(`❌ Erreur chargement repos: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const loadGitStatus = async () => {
    try {
      const status = await githubAgent.getGitStatus();
      setGitStatus(status);
    } catch (error) {
      console.log('No local git status available');
    }
  };

  const loadPullRequests = async (repo: GitHubRepository) => {
    try {
      const [owner, repoName] = repo.full_name.split('/');
      const prs = await githubAgent.getPullRequests(owner, repoName);
      setPullRequests(prs);
    } catch (error) {
      logEvolution(`❌ Erreur chargement PRs: ${error}`);
    }
  };

  const handleQuickAction = async (action: string) => {
    setIsLoading(true);
    try {
      switch (action) {
        case 'commit':
          const message = prompt('Message de commit:');
          if (message) {
            await githubAgent.commit(message);
            await loadGitStatus();
          }
          break;

        case 'push':
          await githubAgent.push();
          await loadGitStatus();
          break;

        case 'pull':
          await githubAgent.pull();
          await loadGitStatus();
          break;

        case 'clone':
          const repoUrl = prompt('URL du repository à cloner:');
          if (repoUrl) {
            await githubAgent.cloneRepository(repoUrl);
            await loadRepositories();
          }
          break;

        case 'createBranch':
          const branchName = prompt('Nom de la nouvelle branche:');
          if (branchName) {
            await githubAgent.createBranch(branchName);
            await loadGitStatus();
          }
          break;
      }
    } catch (error) {
      logEvolution(`❌ Erreur action ${action}: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!isVisible) return null;

  return (
    <div className="github-panel-overlay" onClick={onClose}>
      <div className="github-panel" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="github-header">
          <div className="header-left">
            <h2>🐙 GitHub Integration</h2>
            <div className="status-indicator">
              <span className={`status-dot ${isConfigured ? 'connected' : 'disconnected'}`}></span>
              <span className="status-text">
                {isConfigured ? 'Connecté' : 'Non configuré'}
              </span>
            </div>
          </div>

          <div className="header-actions">
            {!isConfigured && (
              <div className="github-config">
                <input
                  type="password"
                  placeholder="GitHub Personal Access Token"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && configureGitHub()}
                  className="token-input"
                />
                <button
                  onClick={configureGitHub}
                  disabled={!tokenInput.trim() || isLoading}
                  className="config-btn"
                >
                  {isLoading ? '⏳' : '🔗'} Connecter
                </button>
              </div>
            )}

            <button className="close-btn" onClick={onClose}>✕</button>
          </div>
        </div>

        {/* Navigation */}
        <div className="github-nav">
          <button
            className={`nav-btn ${activeTab === 'repos' ? 'active' : ''}`}
            onClick={() => setActiveTab('repos')}
          >
            📁 Repositories
          </button>
          <button
            className={`nav-btn ${activeTab === 'status' ? 'active' : ''}`}
            onClick={() => setActiveTab('status')}
          >
            📊 Status
          </button>
          <button
            className={`nav-btn ${activeTab === 'prs' ? 'active' : ''}`}
            onClick={() => setActiveTab('prs')}
          >
            🔄 Pull Requests
          </button>
        </div>

        {/* Quick Actions */}
        {isConfigured && (
          <div className="quick-actions">
            <button
              className="action-btn"
              onClick={() => handleQuickAction('commit')}
              disabled={isLoading}
            >
              📝 Commit
            </button>
            <button
              className="action-btn"
              onClick={() => handleQuickAction('push')}
              disabled={isLoading}
            >
              📤 Push
            </button>
            <button
              className="action-btn"
              onClick={() => handleQuickAction('pull')}
              disabled={isLoading}
            >
              📥 Pull
            </button>
            <button
              className="action-btn"
              onClick={() => handleQuickAction('clone')}
              disabled={isLoading}
            >
              📂 Clone
            </button>
            <button
              className="action-btn"
              onClick={() => handleQuickAction('createBranch')}
              disabled={isLoading}
            >
              🌿 Branch
            </button>
          </div>
        )}

        {/* Content */}
        <div className="github-content">
          {!isConfigured ? (
            <div className="config-prompt">
              <div className="config-info">
                <h3>🔐 Configuration GitHub Required</h3>
                <p>Pour utiliser l'intégration GitHub native, configurez votre Personal Access Token.</p>

                <div className="instructions">
                  <h4>Instructions:</h4>
                  <ol>
                    <li>Allez dans GitHub → Settings → Developer settings</li>
                    <li>Créez un Personal Access Token (Classic)</li>
                    <li>Sélectionnez les scopes: repo, workflow, gist</li>
                    <li>Copiez le token et collez-le ci-dessus</li>
                  </ol>
                </div>

                <div className="advantages">
                  <h4>🚀 Avantages vs Replit:</h4>
                  <ul>
                    <li>✅ Accès direct à tous vos repos</li>
                    <li>✅ Pas de limitations sandbox</li>
                    <li>✅ Workflow Git complet</li>
                    <li>✅ Integration native vs web-only</li>
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Repositories Tab */}
              {activeTab === 'repos' && (
                <div className="repos-content">
                  <div className="repos-list">
                    <h3>Vos Repositories ({repositories.length})</h3>
                    {isLoading ? (
                      <div className="loading">Chargement...</div>
                    ) : (
                      <div className="repos-grid">
                        {repositories.map(repo => (
                          <div
                            key={repo.id}
                            className={`repo-card ${selectedRepo?.id === repo.id ? 'selected' : ''}`}
                            onClick={() => {
                              setSelectedRepo(repo);
                              loadPullRequests(repo);
                            }}
                          >
                            <div className="repo-header">
                              <span className="repo-name">{repo.name}</span>
                              <span className={`repo-visibility ${repo.private ? 'private' : 'public'}`}>
                                {repo.private ? '🔒' : '🌐'}
                              </span>
                            </div>
                            <div className="repo-description">
                              {repo.description || 'Pas de description'}
                            </div>
                            <div className="repo-meta">
                              <span className="repo-branch">📌 {repo.default_branch}</span>
                              <span className="repo-updated">
                                🕒 {formatDate(repo.updated_at)}
                              </span>
                            </div>
                            <div className="repo-actions">
                              <button
                                className="action-btn-small"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  window.open(repo.clone_url, '_blank');
                                }}
                              >
                                🔗 View
                              </button>
                              <button
                                className="action-btn-small"
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  try {
                                    await githubAgent.cloneRepository(repo.clone_url);
                                    logEvolution(`📂 Repository ${repo.name} cloné`);
                                  } catch (error) {
                                    logEvolution(`❌ Erreur clonage: ${error}`);
                                  }
                                }}
                              >
                                📥 Clone
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Status Tab */}
              {activeTab === 'status' && (
                <div className="status-content">
                  <h3>📊 Git Status Local</h3>
                  {gitStatus ? (
                    <div className="git-status">
                      <div className="status-section">
                        <h4>🌿 Branche Actuelle</h4>
                        <p className="branch-name">{gitStatus.branch || 'main'}</p>
                      </div>

                      <div className="status-section">
                        <h4>📝 Modifications</h4>
                        <div className="changes-list">
                          <div className="change-type">
                            <span className="change-icon">✅</span>
                            <span>Staged: {gitStatus.staged || 0} fichiers</span>
                          </div>
                          <div className="change-type">
                            <span className="change-icon">📝</span>
                            <span>Modified: {gitStatus.modified || 0} fichiers</span>
                          </div>
                          <div className="change-type">
                            <span className="change-icon">❓</span>
                            <span>Untracked: {gitStatus.untracked || 0} fichiers</span>
                          </div>
                        </div>
                      </div>

                      <div className="status-actions">
                        <button
                          className="action-btn"
                          onClick={() => handleQuickAction('commit')}
                        >
                          📝 Commit Changes
                        </button>
                        <button
                          className="action-btn"
                          onClick={() => handleQuickAction('push')}
                        >
                          📤 Push to Remote
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="no-git">
                      <p>Aucun repository Git détecté dans ce dossier.</p>
                      <button
                        className="action-btn"
                        onClick={() => handleQuickAction('clone')}
                      >
                        📂 Cloner un Repository
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Pull Requests Tab */}
              {activeTab === 'prs' && (
                <div className="prs-content">
                  <h3>🔄 Pull Requests</h3>
                  {selectedRepo ? (
                    <div className="prs-list">
                      <h4>{selectedRepo.name}</h4>
                      {pullRequests.length > 0 ? (
                        <div className="pr-items">
                          {pullRequests.map(pr => (
                            <div key={pr.id} className={`pr-item ${pr.state}`}>
                              <div className="pr-header">
                                <span className="pr-number">#{pr.number}</span>
                                <span className="pr-title">{pr.title}</span>
                                <span className={`pr-state ${pr.state}`}>
                                  {pr.state === 'open' ? '🟢' :
                                   pr.state === 'merged' ? '🟣' : '🔴'}
                                  {pr.state}
                                </span>
                              </div>
                              <div className="pr-meta">
                                <span className="pr-author">👤 {pr.user.login}</span>
                                <span className="pr-date">
                                  🕒 {formatDate(pr.created_at)}
                                </span>
                              </div>
                              <div className="pr-body">
                                {pr.body || 'Pas de description'}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="no-prs">
                          <p>Aucune Pull Request trouvée pour ce repository.</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="select-repo">
                      <p>Sélectionnez un repository pour voir les Pull Requests.</p>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default GitHubPanel;