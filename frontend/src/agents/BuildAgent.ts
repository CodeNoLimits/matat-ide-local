import { useAgentStore } from '../stores/agentStore';

export interface BuildConfig {
  buildCommand?: string;
  testCommand?: string;
  buildDir?: string;
  environment?: 'development' | 'staging' | 'production';
  nodeVersion?: string;
  packageManager?: 'npm' | 'yarn' | 'pnpm';
}

export interface BuildResult {
  success: boolean;
  duration: number;
  outputSize?: number;
  warnings: string[];
  errors: string[];
  artifacts?: string[];
}

export interface TestResult {
  success: boolean;
  duration: number;
  totalTests: number;
  passed: number;
  failed: number;
  skipped: number;
  coverage?: {
    lines: number;
    functions: number;
    branches: number;
    statements: number;
  };
  failedTests?: {
    name: string;
    error: string;
    file: string;
  }[];
}

export interface DeployResult {
  success: boolean;
  duration: number;
  deployUrl?: string;
  buildId?: string;
  environment: string;
}

export class BuildAgent {
  private config: BuildConfig = {
    buildCommand: 'npm run build',
    testCommand: 'npm test',
    buildDir: 'build',
    environment: 'development',
    packageManager: 'npm'
  };
  private agentId = 'build-agent';
  private isBuilding = false;
  private isTesting = false;
  private isDeploying = false;

  constructor() {
    this.initializeConfig();
  }

  private initializeConfig() {
    const savedConfig = localStorage.getItem('build-config');
    if (savedConfig) {
      this.config = { ...this.config, ...JSON.parse(savedConfig) };
    }
  }

  private saveConfig() {
    localStorage.setItem('build-config', JSON.stringify(this.config));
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

  private logWarning(message: string) {
    this.log(`⚠️ ${message}`, 'warning');
  }

  // Configuration
  async configure(config: Partial<BuildConfig>): Promise<void> {
    this.config = { ...this.config, ...config };
    this.saveConfig();
    this.logSuccess('Configuration de build mise à jour');
  }

  // Vérifier les dépendances
  async checkDependencies(): Promise<boolean> {
    this.logInfo('🔍 Vérification des dépendances...');

    try {
      // Vérifier package.json
      const response = await fetch('http://localhost:8000/api/files/package.json');
      if (!response.ok) {
        this.logError('package.json introuvable');
        return false;
      }

      const packageJson = await response.json();
      const pkg = JSON.parse(packageJson.content);

      // Vérifier node_modules
      const nodeModulesResponse = await fetch('http://localhost:8000/api/build/check-dependencies');
      const depCheck = await nodeModulesResponse.json();

      if (!depCheck.installed) {
        this.logWarning('Dépendances manquantes détectées');
        return false;
      }

      this.logSuccess(`${Object.keys(pkg.dependencies || {}).length} dépendances vérifiées`);
      return true;

    } catch (error) {
      this.logError(`Erreur vérification dépendances: ${error instanceof Error ? error.message : String(error)}`);
      return false;
    }
  }

  // Installer les dépendances
  async installDependencies(): Promise<boolean> {
    if (this.isBuilding) {
      this.logWarning('Build en cours, impossible d\'installer les dépendances');
      return false;
    }

    this.logInfo(`📦 Installation des dépendances avec ${this.config.packageManager}...`);

    try {
      const response = await fetch('http://localhost:8000/api/build/install', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          packageManager: this.config.packageManager
        })
      });

      if (!response.ok) {
        throw new Error('Erreur lors de l\'installation');
      }

      const result = await response.json();
      this.logSuccess(`Dépendances installées en ${result.duration}ms`);
      return true;

    } catch (error) {
      this.logError(`Échec installation: ${error instanceof Error ? error.message : String(error)}`);
      return false;
    }
  }

  // Lancer un build
  async build(environment?: 'development' | 'staging' | 'production'): Promise<BuildResult> {
    if (this.isBuilding) {
      throw new Error('Build déjà en cours');
    }

    const env = environment || this.config.environment;
    this.isBuilding = true;
    useAgentStore.getState().updateAgentStatus(this.agentId, 'busy');

    this.logInfo(`🔨 Démarrage du build ${env}...`);

    try {
      const startTime = Date.now();

      // Vérifier les dépendances d'abord
      const depsOk = await this.checkDependencies();
      if (!depsOk) {
        await this.installDependencies();
      }

      // Lancer le build
      const response = await fetch('http://localhost:8000/api/build/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          command: this.config.buildCommand,
          environment: env,
          outputDir: this.config.buildDir
        })
      });

      if (!response.ok) {
        throw new Error('Erreur lors du build');
      }

      const result = await response.json();
      const duration = Date.now() - startTime;

      const buildResult: BuildResult = {
        success: result.success,
        duration,
        outputSize: result.outputSize,
        warnings: result.warnings || [],
        errors: result.errors || [],
        artifacts: result.artifacts || []
      };

      if (buildResult.success) {
        this.logSuccess(`Build réussi en ${duration}ms`);
        if (buildResult.outputSize) {
          this.logInfo(`Taille du bundle: ${(buildResult.outputSize / 1024 / 1024).toFixed(2)} MB`);
        }
        if (buildResult.warnings.length > 0) {
          this.logWarning(`${buildResult.warnings.length} avertissements générés`);
        }
      } else {
        this.logError(`Build échoué: ${buildResult.errors.join(', ')}`);
      }

      return buildResult;

    } catch (error) {
      this.logError(`Build échoué: ${error instanceof Error ? error.message : String(error)}`);
      throw error;
    } finally {
      this.isBuilding = false;
      useAgentStore.getState().updateAgentStatus(this.agentId, 'idle');
    }
  }

  // Lancer les tests
  async runTests(pattern?: string): Promise<TestResult> {
    if (this.isTesting) {
      throw new Error('Tests déjà en cours');
    }

    this.isTesting = true;
    useAgentStore.getState().updateAgentStatus(this.agentId, 'busy');

    this.logInfo('🧪 Lancement des tests...');

    try {
      const startTime = Date.now();

      const response = await fetch('http://localhost:8000/api/build/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          command: this.config.testCommand,
          pattern: pattern || undefined,
          coverage: true
        })
      });

      if (!response.ok) {
        throw new Error('Erreur lors des tests');
      }

      const result = await response.json();
      const duration = Date.now() - startTime;

      const testResult: TestResult = {
        success: result.success,
        duration,
        totalTests: result.totalTests || 0,
        passed: result.passed || 0,
        failed: result.failed || 0,
        skipped: result.skipped || 0,
        coverage: result.coverage,
        failedTests: result.failedTests || []
      };

      if (testResult.success) {
        this.logSuccess(
          `Tests réussis: ${testResult.passed}/${testResult.totalTests} en ${duration}ms`
        );
        if (testResult.coverage) {
          this.logInfo(
            `Coverage: ${testResult.coverage.lines}% lignes, ${testResult.coverage.functions}% fonctions`
          );
        }
      } else {
        this.logError(`${testResult.failed} tests échoués`);
        testResult.failedTests?.forEach(test => {
          this.logError(`❌ ${test.name}: ${test.error}`);
        });
      }

      return testResult;

    } catch (error) {
      this.logError(`Tests échoués: ${error instanceof Error ? error.message : String(error)}`);
      throw error;
    } finally {
      this.isTesting = false;
      useAgentStore.getState().updateAgentStatus(this.agentId, 'idle');
    }
  }

  // Analyse de performance
  async analyzePerformance(): Promise<any> {
    this.logInfo('📊 Analyse de performance...');

    try {
      const response = await fetch('http://localhost:8000/api/build/analyze');
      if (!response.ok) {
        throw new Error('Erreur analyse performance');
      }

      const analysis = await response.json();

      this.logInfo(`Bundle principal: ${analysis.mainBundle?.size || 'N/A'}`);
      this.logInfo(`Chunks: ${analysis.chunks?.length || 0}`);
      this.logInfo(`Assets: ${analysis.assets?.length || 0}`);

      if (analysis.recommendations?.length > 0) {
        this.logWarning('Recommandations d\'optimisation:');
        analysis.recommendations.forEach((rec: string) => {
          this.logWarning(`• ${rec}`);
        });
      }

      return analysis;

    } catch (error) {
      this.logError(`Erreur analyse: ${error instanceof Error ? error.message : String(error)}`);
      throw error;
    }
  }

  // Déploiement
  async deploy(environment: 'staging' | 'production' = 'staging'): Promise<DeployResult> {
    if (this.isDeploying) {
      throw new Error('Déploiement déjà en cours');
    }

    this.isDeploying = true;
    useAgentStore.getState().updateAgentStatus(this.agentId, 'busy');

    this.logInfo(`🚀 Déploiement vers ${environment}...`);

    try {
      const startTime = Date.now();

      // Build d'abord si nécessaire
      if (environment === 'production') {
        this.logInfo('Build de production requis...');
        const buildResult = await this.build('production');
        if (!buildResult.success) {
          throw new Error('Build de production échoué');
        }
      }

      const response = await fetch('http://localhost:8000/api/build/deploy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          environment,
          buildDir: this.config.buildDir
        })
      });

      if (!response.ok) {
        throw new Error('Erreur lors du déploiement');
      }

      const result = await response.json();
      const duration = Date.now() - startTime;

      const deployResult: DeployResult = {
        success: result.success,
        duration,
        deployUrl: result.deployUrl,
        buildId: result.buildId,
        environment
      };

      if (deployResult.success) {
        this.logSuccess(`Déploiement réussi en ${duration}ms`);
        if (deployResult.deployUrl) {
          this.logSuccess(`URL: ${deployResult.deployUrl}`);
        }
      } else {
        this.logError('Déploiement échoué');
      }

      return deployResult;

    } catch (error) {
      this.logError(`Déploiement échoué: ${error instanceof Error ? error.message : String(error)}`);
      throw error;
    } finally {
      this.isDeploying = false;
      useAgentStore.getState().updateAgentStatus(this.agentId, 'idle');
    }
  }

  // Workflow complet: Test → Build → Deploy
  async fullWorkflow(targetEnvironment: 'staging' | 'production' = 'staging'): Promise<void> {
    this.logInfo('🔄 Démarrage du workflow complet...');

    try {
      // 1. Tests
      this.logInfo('Étape 1/3: Tests');
      const testResult = await this.runTests();
      if (!testResult.success) {
        throw new Error('Tests échoués - arrêt du workflow');
      }

      // 2. Build
      this.logInfo('Étape 2/3: Build');
      const buildResult = await this.build(targetEnvironment);
      if (!buildResult.success) {
        throw new Error('Build échoué - arrêt du workflow');
      }

      // 3. Deploy
      this.logInfo('Étape 3/3: Déploiement');
      const deployResult = await this.deploy(targetEnvironment);
      if (!deployResult.success) {
        throw new Error('Déploiement échoué');
      }

      this.logSuccess('✅ Workflow complet terminé avec succès!');

    } catch (error) {
      this.logError(`Workflow échoué: ${error instanceof Error ? error.message : String(error)}`);
      throw error;
    }
  }

  // Nettoyage
  async clean(): Promise<void> {
    this.logInfo('🧹 Nettoyage des fichiers de build...');

    try {
      const response = await fetch('http://localhost:8000/api/build/clean', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          buildDir: this.config.buildDir
        })
      });

      if (!response.ok) {
        throw new Error('Erreur lors du nettoyage');
      }

      this.logSuccess('Fichiers de build nettoyés');

    } catch (error) {
      this.logError(`Erreur nettoyage: ${error instanceof Error ? error.message : String(error)}`);
      throw error;
    }
  }

  // Surveiller les fichiers pour auto-build
  startWatcher(): void {
    this.logInfo('👀 Surveillance des fichiers activée');

    // Simulation de watcher (dans un vrai projet, utiliser chokidar ou équivalent)
    setInterval(async () => {
      if (this.isBuilding || this.isTesting) return;

      try {
        const response = await fetch('http://localhost:8000/api/build/check-changes');
        const result = await response.json();

        if (result.hasChanges) {
          this.logInfo('Changements détectés - build automatique...');
          await this.build('development');
        }
      } catch (error) {
        // Ignorer les erreurs de watcher
      }
    }, 5000);
  }

  // Obtenir les logs de build
  async getBuildLogs(): Promise<string[]> {
    try {
      const response = await fetch('http://localhost:8000/api/build/logs');
      if (!response.ok) {
        throw new Error('Impossible de récupérer les logs');
      }

      const result = await response.json();
      return result.logs || [];

    } catch (error) {
      this.logError(`Erreur logs: ${error instanceof Error ? error.message : String(error)}`);
      return [];
    }
  }

  // Status
  getStatus() {
    return {
      building: this.isBuilding,
      testing: this.isTesting,
      deploying: this.isDeploying,
      config: this.config
    };
  }

  // Obtenir la configuration
  getConfig(): BuildConfig {
    return { ...this.config };
  }
}

// Instance singleton
export const buildAgent = new BuildAgent();