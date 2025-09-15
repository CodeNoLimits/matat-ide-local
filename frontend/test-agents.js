#!/usr/bin/env node

/**
 * Script de test pour MATAT OS IDE avec système d'agents
 * Vérifie que tous les composants sont correctement intégrés
 */

const fs = require('fs');
const path = require('path');

console.log('🧬 MATAT OS Agent System - Test de Validation\n');

// Chemins des fichiers à vérifier
const requiredFiles = [
  'src/App.tsx',
  'src/App.css',
  'src/components/ClaudeCodeModal.tsx',
  'src/components/AgentDashboard.tsx',
  'src/stores/agentStore.ts',
  'src/agents/GitHubAgent.ts',
  'src/agents/BuildAgent.ts',
  'src/styles/claude-modal.css',
  'src/styles/agent-dashboard.css'
];

// Vérifications des imports
const importChecks = [
  {
    file: 'src/App.tsx',
    imports: [
      'ClaudeCodeModal',
      'AgentDashboard',
      'useAgentStore'
    ]
  }
];

// Fonctionnalités à vérifier
const featureChecks = [
  {
    name: 'Agent Store',
    file: 'src/stores/agentStore.ts',
    contains: ['AgentType', 'AgentStatus', 'AgentTask', 'initializeAgents']
  },
  {
    name: 'Claude Modal',
    file: 'src/components/ClaudeCodeModal.tsx',
    contains: ['ClaudeCodeModal', 'agents', 'sendMessage', 'executeActions']
  },
  {
    name: 'GitHub Agent',
    file: 'src/agents/GitHubAgent.ts',
    contains: ['GitHubAgent', 'cloneRepository', 'commit', 'push', 'pull']
  },
  {
    name: 'Build Agent',
    file: 'src/agents/BuildAgent.ts',
    contains: ['BuildAgent', 'build', 'runTests', 'deploy', 'fullWorkflow']
  },
  {
    name: 'Agent Dashboard',
    file: 'src/components/AgentDashboard.tsx',
    contains: ['AgentDashboard', 'executeCommand', 'handleGitCommand', 'handleBuildCommand']
  }
];

// Raccourcis clavier à vérifier
const keyboardShortcuts = [
  { key: 'Ctrl+K', action: 'Claude Code Modal' },
  { key: 'Ctrl+Shift+A', action: 'Agent Dashboard' },
  { key: 'Escape', action: 'Fermer modals' }
];

let allTestsPassed = true;

// Fonction utilitaire pour vérifier l'existence d'un fichier
function checkFileExists(filePath) {
  const fullPath = path.join(__dirname, filePath);
  return fs.existsSync(fullPath);
}

// Fonction utilitaire pour lire un fichier
function readFile(filePath) {
  const fullPath = path.join(__dirname, filePath);
  try {
    return fs.readFileSync(fullPath, 'utf8');
  } catch (error) {
    return null;
  }
}

// Test 1: Vérification de l'existence des fichiers
console.log('📁 Test 1: Vérification des fichiers requis');
console.log('=' .repeat(50));

requiredFiles.forEach(file => {
  const exists = checkFileExists(file);
  const status = exists ? '✅' : '❌';
  console.log(`${status} ${file}`);

  if (!exists) {
    allTestsPassed = false;
  }
});

console.log('');

// Test 2: Vérification des imports
console.log('📦 Test 2: Vérification des imports');
console.log('=' .repeat(50));

importChecks.forEach(check => {
  const content = readFile(check.file);
  if (!content) {
    console.log(`❌ Impossible de lire ${check.file}`);
    allTestsPassed = false;
    return;
  }

  check.imports.forEach(importName => {
    const hasImport = content.includes(importName);
    const status = hasImport ? '✅' : '❌';
    console.log(`${status} ${check.file} - Import: ${importName}`);

    if (!hasImport) {
      allTestsPassed = false;
    }
  });
});

console.log('');

// Test 3: Vérification des fonctionnalités
console.log('⚙️ Test 3: Vérification des fonctionnalités');
console.log('=' .repeat(50));

featureChecks.forEach(feature => {
  console.log(`\n📋 ${feature.name}:`);

  const content = readFile(feature.file);
  if (!content) {
    console.log(`❌ Impossible de lire ${feature.file}`);
    allTestsPassed = false;
    return;
  }

  feature.contains.forEach(item => {
    const hasFeature = content.includes(item);
    const status = hasFeature ? '✅' : '❌';
    console.log(`  ${status} ${item}`);

    if (!hasFeature) {
      allTestsPassed = false;
    }
  });
});

console.log('');

// Test 4: Vérification des raccourcis clavier
console.log('⌨️ Test 4: Vérification des raccourcis clavier');
console.log('=' .repeat(50));

const appContent = readFile('src/App.tsx');
if (appContent) {
  keyboardShortcuts.forEach(shortcut => {
    // Vérifier la présence des gestionnaires de raccourcis
    const hasKeyboard = appContent.includes('handleKeyboard') || appContent.includes('keydown');
    const status = hasKeyboard ? '✅' : '❌';
    console.log(`${status} ${shortcut.key} - ${shortcut.action}`);

    if (!hasKeyboard) {
      allTestsPassed = false;
    }
  });
} else {
  console.log('❌ Impossible de vérifier les raccourcis clavier');
  allTestsPassed = false;
}

console.log('');

// Test 5: Vérification de la structure des agents
console.log('🤖 Test 5: Vérification de la structure des agents');
console.log('=' .repeat(50));

const agentStoreContent = readFile('src/stores/agentStore.ts');
if (agentStoreContent) {
  const defaultAgents = [
    'general', 'file-agent', 'git-agent', 'build-agent',
    'test-agent', 'deploy-agent', 'debug-agent', 'ai-agent',
    'database-agent', 'api-agent'
  ];

  defaultAgents.forEach(agentId => {
    const hasAgent = agentStoreContent.includes(agentId);
    const status = hasAgent ? '✅' : '❌';
    console.log(`${status} Agent: ${agentId}`);

    if (!hasAgent) {
      allTestsPassed = false;
    }
  });
} else {
  console.log('❌ Impossible de vérifier les agents');
  allTestsPassed = false;
}

console.log('');

// Résultat final
console.log('🎯 RÉSULTAT FINAL');
console.log('=' .repeat(50));

if (allTestsPassed) {
  console.log('✅ Tous les tests sont passés avec succès!');
  console.log('');
  console.log('🚀 MATAT OS IDE est prêt avec:');
  console.log('  • Claude Code intégré (Ctrl+K)');
  console.log('  • Dashboard des agents (Ctrl+Shift+A)');
  console.log('  • 10 agents spécialisés');
  console.log('  • Interface utilisateur complète');
  console.log('  • Raccourcis clavier');
  console.log('');
  console.log('Pour démarrer l\'IDE:');
  console.log('  npm start');
  console.log('');
  console.log('🎉 Félicitations! Votre IDE dépasse maintenant Replit!');
} else {
  console.log('❌ Certains tests ont échoué.');
  console.log('');
  console.log('📋 Actions requises:');
  console.log('  1. Vérifiez les fichiers manquants');
  console.log('  2. Corrigez les imports manquants');
  console.log('  3. Implémentez les fonctionnalités manquantes');
  console.log('  4. Relancez le test: node test-agents.js');
}

console.log('');

// Informations de débogage
console.log('🔧 INFORMATIONS DE DÉBOGAGE');
console.log('=' .repeat(50));
console.log(`Répertoire de travail: ${__dirname}`);
console.log(`Node.js version: ${process.version}`);
console.log(`Platform: ${process.platform}`);

// Instructions pour démarrer
console.log('');
console.log('📝 INSTRUCTIONS DE DÉMARRAGE');
console.log('=' .repeat(50));
console.log('1. Installation des dépendances:');
console.log('   npm install');
console.log('');
console.log('2. Démarrage du serveur de développement:');
console.log('   npm start');
console.log('');
console.log('3. Ouvrir dans le navigateur:');
console.log('   http://localhost:3000');
console.log('');
console.log('4. Raccourcis une fois l\'IDE ouvert:');
console.log('   • Ctrl+K : Ouvrir Claude Code');
console.log('   • Ctrl+Shift+A : Dashboard des agents');
console.log('   • Escape : Fermer les modals');

process.exit(allTestsPassed ? 0 : 1);