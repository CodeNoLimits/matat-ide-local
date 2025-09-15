import { useAgentStore } from '../stores/agentStore';
import { useFileStore } from '../stores/fileStore';

export interface GitHubConfig {
  token?: string;
  username?: string;
  repository?: string;
  branch?: string;
}

export interface GitHubRepository {
  id: number;
  name: string;
  full_name: string;
  description: string;
  private: boolean;
  clone_url: string;
  ssh_url: string;
  default_branch: string;
  updated_at: string;
}

export interface GitHubCommit {
  sha: string;
  message: string;
  author: {
    name: string;
    email: string;
    date: string;
  };
  url: string;
}

export interface PullRequest {
  id: number;
  number: number;
  title: string;
  body: string;
  state: 'open' | 'closed' | 'merged';
  created_at: string;
  updated_at: string;
  user: {
    login: string;
    avatar_url: string;
  };
}

export class GitHubAgent {
  private config: GitHubConfig = {};
  private agentId = 'git-agent';
  private baseUrl = 'https://api.github.com';

  constructor() {
    this.initializeConfig();
  }

  private initializeConfig() {
    // Récupérer la config depuis localStorage ou variables d'environnement
    const savedConfig = localStorage.getItem('github-config');
    if (savedConfig) {
      this.config = JSON.parse(savedConfig);
    }

    // Initialiser avec des valeurs par défaut
    if (!this.config.branch) {
      this.config.branch = 'main';
    }
  }

  private async makeRequest(endpoint: string, options: RequestInit = {}): Promise<any> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      'Accept': 'application/vnd.github.v3+json',
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> || {})
    };

    if (this.config.token) {
      headers['Authorization'] = `token ${this.config.token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers
      });

      if (!response.ok) {
        throw new Error(`GitHub API Error: ${response.status} - ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      this.logError(`Erreur API GitHub: ${error instanceof Error ? error.message : String(error)}`);
      throw error;
    }
  }

  private log(message: string, type: 'info' | 'success' | 'warning' | 'error' = 'info') {
    useAgentStore.getState().addMessage({
      agentId: this.agentId,
      content: message,
      type
    });
  }

  private logError(message: string) {
    this.log(`❌ ${message}`, 'error');
  }

  private logSuccess(message: string) {
    this.log(`✅ ${message}`, 'success');
  }

  private logInfo(message: string) {
    this.log(`ℹ️ ${message}`, 'info');
  }

  // Configuration
  async configure(config: Partial<GitHubConfig>): Promise<void> {
    this.config = { ...this.config, ...config };
    localStorage.setItem('github-config', JSON.stringify(this.config));

    // Tester la connexion
    if (config.token) {
      try {
        await this.getUser();
        this.logSuccess('Configuration GitHub mise à jour avec succès');
      } catch (error) {
        this.logError('Token GitHub invalide');
        throw error;
      }
    }
  }

  // Obtenir l'utilisateur actuel
  async getUser(): Promise<any> {
    if (!this.config.token) {
      throw new Error('Token GitHub requis');
    }

    const user = await this.makeRequest('/user');
    this.config.username = user.login;
    this.logInfo(`Connecté en tant que ${user.login}`);
    return user;
  }

  // Lister les repositories
  async getRepositories(): Promise<GitHubRepository[]> {
    if (!this.config.token) {
      throw new Error('Token GitHub requis');
    }

    this.logInfo('Récupération des repositories...');

    const repos = await this.makeRequest('/user/repos?sort=updated&per_page=50');

    this.logSuccess(`${repos.length} repositories trouvés`);
    return repos;
  }

  // Obtenir un repository spécifique
  async getRepository(owner: string, repo: string): Promise<GitHubRepository> {
    const repository = await this.makeRequest(`/repos/${owner}/${repo}`);
    this.logInfo(`Repository ${repository.full_name} récupéré`);
    return repository;
  }

  // Cloner un repository (simulation)
  async cloneRepository(repoUrl: string, localPath?: string): Promise<void> {
    this.logInfo(`🔄 Clonage de ${repoUrl}...`);

    // Simulation du clonage
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Ici on devrait appeler l'API backend pour effectuer le vrai clone
    try {
      const response = await fetch('http://localhost:8000/api/git/clone', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          url: repoUrl,
          path: localPath || './cloned-repo'
        })
      });

      if (!response.ok) {
        throw new Error('Erreur lors du clonage');
      }

      this.logSuccess(`Repository cloné avec succès`);

      // Rafraîchir l'arbre des fichiers
      useFileStore.getState().refreshFileTree();

    } catch (error) {
      this.logError(`Échec du clonage: ${error instanceof Error ? error.message : String(error)}`);
      throw error;
    }
  }

  // Obtenir l'état Git local
  async getGitStatus(): Promise<any> {
    try {
      const response = await fetch('http://localhost:8000/api/git/status');
      if (!response.ok) {
        throw new Error('Impossible d\'obtenir le statut Git');
      }

      const status = await response.json();
      this.logInfo(`Statut Git: ${status.branch} - ${status.changes} modifications`);
      return status;
    } catch (error) {
      this.logError(`Erreur statut Git: ${error instanceof Error ? error.message : String(error)}`);
      throw error;
    }
  }

  // Faire un commit
  async commit(message: string, files?: string[]): Promise<void> {
    this.logInfo(`📝 Création du commit: "${message}"`);

    try {
      const response = await fetch('http://localhost:8000/api/git/commit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message,
          files: files || []
        })
      });

      if (!response.ok) {
        throw new Error('Erreur lors du commit');
      }

      const result = await response.json();
      this.logSuccess(`Commit créé: ${result.sha?.substring(0, 7)}`);

    } catch (error) {
      this.logError(`Échec du commit: ${error instanceof Error ? error.message : String(error)}`);
      throw error;
    }
  }

  // Push vers GitHub
  async push(branch?: string): Promise<void> {
    const targetBranch = branch || this.config.branch || 'main';
    this.logInfo(`🚀 Push vers ${targetBranch}...`);

    try {
      const response = await fetch('http://localhost:8000/api/git/push', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          branch: targetBranch
        })
      });

      if (!response.ok) {
        throw new Error('Erreur lors du push');
      }

      this.logSuccess(`Push réussi vers ${targetBranch}`);

    } catch (error) {
      this.logError(`Échec du push: ${error instanceof Error ? error.message : String(error)}`);
      throw error;
    }
  }

  // Pull depuis GitHub
  async pull(branch?: string): Promise<void> {
    const targetBranch = branch || this.config.branch || 'main';
    this.logInfo(`📥 Pull depuis ${targetBranch}...`);

    try {
      const response = await fetch('http://localhost:8000/api/git/pull', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          branch: targetBranch
        })
      });

      if (!response.ok) {
        throw new Error('Erreur lors du pull');
      }

      this.logSuccess(`Pull réussi depuis ${targetBranch}`);

      // Rafraîchir l'arbre des fichiers
      useFileStore.getState().refreshFileTree();

    } catch (error) {
      this.logError(`Échec du pull: ${error instanceof Error ? error.message : String(error)}`);
      throw error;
    }
  }

  // Créer une branche
  async createBranch(branchName: string): Promise<void> {
    this.logInfo(`🌿 Création de la branche ${branchName}...`);

    try {
      const response = await fetch('http://localhost:8000/api/git/branch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: branchName
        })
      });

      if (!response.ok) {
        throw new Error('Erreur lors de la création de branche');
      }

      this.logSuccess(`Branche ${branchName} créée`);

    } catch (error) {
      this.logError(`Échec création branche: ${error instanceof Error ? error.message : String(error)}`);
      throw error;
    }
  }

  // Obtenir les commits
  async getCommits(owner: string, repo: string, branch?: string): Promise<GitHubCommit[]> {
    const sha = branch || this.config.branch || 'main';
    const commits = await this.makeRequest(`/repos/${owner}/${repo}/commits?sha=${sha}&per_page=20`);

    this.logInfo(`${commits.length} commits récupérés`);
    return commits;
  }

  // Créer une Pull Request
  async createPullRequest(
    owner: string,
    repo: string,
    title: string,
    body: string,
    head: string,
    base: string = 'main'
  ): Promise<PullRequest> {
    this.logInfo(`📋 Création de la Pull Request: ${title}`);

    const pr = await this.makeRequest(`/repos/${owner}/${repo}/pulls`, {
      method: 'POST',
      body: JSON.stringify({
        title,
        body,
        head,
        base
      })
    });

    this.logSuccess(`Pull Request #${pr.number} créée`);
    return pr;
  }

  // Obtenir les Pull Requests
  async getPullRequests(owner: string, repo: string, state: 'open' | 'closed' | 'all' = 'open'): Promise<PullRequest[]> {
    const prs = await this.makeRequest(`/repos/${owner}/${repo}/pulls?state=${state}&per_page=20`);

    this.logInfo(`${prs.length} Pull Requests trouvées`);
    return prs;
  }

  // Merger une Pull Request
  async mergePullRequest(
    owner: string,
    repo: string,
    pullNumber: number,
    commitTitle?: string,
    mergeMethod: 'merge' | 'squash' | 'rebase' = 'merge'
  ): Promise<void> {
    this.logInfo(`🔄 Merge de la Pull Request #${pullNumber}...`);

    await this.makeRequest(`/repos/${owner}/${repo}/pulls/${pullNumber}/merge`, {
      method: 'PUT',
      body: JSON.stringify({
        commit_title: commitTitle,
        merge_method: mergeMethod
      })
    });

    this.logSuccess(`Pull Request #${pullNumber} mergée`);
  }

  // Workflow automatique: commit + push + PR
  async autoWorkflow(
    commitMessage: string,
    prTitle?: string,
    prBody?: string,
    targetBranch: string = 'main'
  ): Promise<void> {
    try {
      this.logInfo('🔄 Démarrage du workflow automatique...');

      // 1. Commit des changements
      await this.commit(commitMessage);

      // 2. Push
      await this.push();

      // 3. Créer une PR si demandée
      if (prTitle && this.config.username && this.config.repository) {
        await this.createPullRequest(
          this.config.username,
          this.config.repository,
          prTitle,
          prBody || commitMessage,
          this.config.branch || 'main',
          targetBranch
        );
      }

      this.logSuccess('✅ Workflow automatique terminé avec succès!');

    } catch (error) {
      this.logError(`Échec du workflow: ${error instanceof Error ? error.message : String(error)}`);
      throw error;
    }
  }

  // Obtenir la configuration actuelle
  getConfig(): GitHubConfig {
    return { ...this.config };
  }

  // Tester la connexion
  async testConnection(): Promise<boolean> {
    try {
      await this.getUser();
      return true;
    } catch (error) {
      return false;
    }
  }
}

// Instance singleton
export const githubAgent = new GitHubAgent();