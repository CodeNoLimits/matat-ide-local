import React, { useEffect, useState, useRef } from 'react';
import { useFileStore } from '../stores/fileStore';
import { useQuantumStore } from '../stores/quantumStore';

interface FileNode {
  name: string;
  type: 'file' | 'directory';
  path: string;
  children?: FileNode[];
  size?: number;
  modified?: number;
}

interface FileExplorerProps {
  onFileSelect: (path: string) => void;
}

const FileExplorer: React.FC<FileExplorerProps> = ({ onFileSelect }) => {
  const [expandedDirs, setExpandedDirs] = useState<Set<string>>(new Set());
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    path: string;
    type: 'file' | 'directory';
  } | null>(null);
  const [isCreating, setIsCreating] = useState<{ type: 'file' | 'directory'; parent: string } | null>(null);
  const [newItemName, setNewItemName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const {
    fileTree,
    activeFile,
    unsavedFiles,
    refreshFileTree,
    createFile,
    deleteFile,
    renameFile,
    setActiveFile
  } = useFileStore();

  const { logEvolution } = useQuantumStore();

  useEffect(() => {
    refreshFileTree();
  }, [refreshFileTree]);

  useEffect(() => {
    if (isCreating && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isCreating]);

  const toggleDirectory = (path: string) => {
    const newExpanded = new Set(expandedDirs);
    if (newExpanded.has(path)) {
      newExpanded.delete(path);
    } else {
      newExpanded.add(path);
    }
    setExpandedDirs(newExpanded);
  };

  const handleFileClick = (path: string) => {
    setActiveFile(path);
    onFileSelect(path);
    logEvolution(`📁 Fichier ouvert: ${path}`);
  };

  const handleContextMenu = (e: React.MouseEvent, node: FileNode) => {
    e.preventDefault();
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      path: node.path,
      type: node.type
    });
  };

  const closeContextMenu = () => {
    setContextMenu(null);
  };

  const handleCreateNew = (type: 'file' | 'directory', parentPath: string = '') => {
    setIsCreating({ type, parent: parentPath });
    setNewItemName('');
    closeContextMenu();
  };

  const confirmCreate = async () => {
    if (!isCreating || !newItemName.trim()) return;

    const fullPath = isCreating.parent
      ? `${isCreating.parent}/${newItemName.trim()}`
      : newItemName.trim();

    try {
      if (isCreating.type === 'file') {
        await createFile(fullPath, '');
        logEvolution(`🆕 Nouveau fichier créé: ${fullPath}`);
      } else {
        // Pour les dossiers, on crée un fichier .gitkeep
        await createFile(`${fullPath}/.gitkeep`, '');
        logEvolution(`📁 Nouveau dossier créé: ${fullPath}`);
      }

      setIsCreating(null);
      setNewItemName('');
      await refreshFileTree();
    } catch (error) {
      console.error('Erreur création:', error);
      logEvolution(`❌ Erreur création: ${error}`);
    }
  };

  const cancelCreate = () => {
    setIsCreating(null);
    setNewItemName('');
  };

  const handleDelete = async (path: string) => {
    if (window.confirm(`Supprimer ${path} ?`)) {
      try {
        await deleteFile(path);
        logEvolution(`🗑️ Fichier supprimé: ${path}`);
        await refreshFileTree();
      } catch (error) {
        console.error('Erreur suppression:', error);
        logEvolution(`❌ Erreur suppression: ${error}`);
      }
    }
    closeContextMenu();
  };

  const getFileIcon = (node: FileNode): string => {
    if (node.type === 'directory') {
      return expandedDirs.has(node.path) ? '📂' : '📁';
    }

    const ext = node.name.split('.').pop()?.toLowerCase() || '';
    const iconMap: Record<string, string> = {
      'js': '🟨',
      'ts': '🔷',
      'tsx': '⚛️',
      'jsx': '⚛️',
      'py': '🐍',
      'html': '🌐',
      'css': '🎨',
      'scss': '🎨',
      'json': '📋',
      'md': '📝',
      'txt': '📄',
      'yml': '⚙️',
      'yaml': '⚙️',
      'xml': '📜',
      'svg': '🖼️',
      'png': '🖼️',
      'jpg': '🖼️',
      'jpeg': '🖼️',
      'gif': '🖼️',
      'pdf': '📕',
      'zip': '📦',
      'tar': '📦',
      'gz': '📦'
    };

    return iconMap[ext] || '📄';
  };

  const formatFileSize = (bytes?: number): string => {
    if (!bytes) return '';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${Math.round(bytes / Math.pow(1024, i) * 100) / 100} ${sizes[i]}`;
  };

  const formatModifiedDate = (timestamp?: number): string => {
    if (!timestamp) return '';
    return new Date(timestamp).toLocaleDateString();
  };

  const renderFileNode = (node: FileNode, depth: number = 0): React.ReactNode => {
    const isExpanded = expandedDirs.has(node.path);
    const isActive = activeFile === node.path;
    const isUnsaved = unsavedFiles.has(node.path);

    return (
      <div key={node.path}>
        <div
          className={`file-node ${isActive ? 'active' : ''} ${isUnsaved ? 'unsaved' : ''}`}
          style={{ paddingLeft: `${depth * 20 + 10}px` }}
          onClick={() => {
            if (node.type === 'directory') {
              toggleDirectory(node.path);
            } else {
              handleFileClick(node.path);
            }
          }}
          onContextMenu={(e) => handleContextMenu(e, node)}
        >
          <span className="file-icon">{getFileIcon(node)}</span>
          <span className="file-name">
            {node.name}
            {isUnsaved && <span className="unsaved-indicator">●</span>}
          </span>

          {node.type === 'file' && (
            <div className="file-meta">
              <span className="file-size">{formatFileSize(node.size)}</span>
              <span className="file-modified">{formatModifiedDate(node.modified)}</span>
            </div>
          )}
        </div>

        {/* Afficher les enfants si c'est un dossier expansé */}
        {node.type === 'directory' && isExpanded && node.children && (
          <div className="directory-children">
            {/* Zone de création dans le dossier */}
            {isCreating && isCreating.parent === node.path && (
              <div
                className="creating-item"
                style={{ paddingLeft: `${(depth + 1) * 20 + 10}px` }}
              >
                <span className="file-icon">
                  {isCreating.type === 'file' ? '📄' : '📁'}
                </span>
                <input
                  ref={inputRef}
                  type="text"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      confirmCreate();
                    } else if (e.key === 'Escape') {
                      cancelCreate();
                    }
                  }}
                  onBlur={cancelCreate}
                  placeholder={`Nom du ${isCreating.type === 'file' ? 'fichier' : 'dossier'}...`}
                />
              </div>
            )}

            {node.children.map(child => renderFileNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="file-explorer">
      {/* Header */}
      <div className="explorer-header">
        <h3>🗂️ Explorateur</h3>
        <div className="explorer-actions">
          <button
            className="quantum-btn small"
            onClick={() => handleCreateNew('file')}
            title="Nouveau fichier"
          >
            📄
          </button>
          <button
            className="quantum-btn small"
            onClick={() => handleCreateNew('directory')}
            title="Nouveau dossier"
          >
            📁
          </button>
          <button
            className="quantum-btn small"
            onClick={refreshFileTree}
            title="Actualiser"
          >
            🔄
          </button>
        </div>
      </div>

      {/* Arbre des fichiers */}
      <div className="file-tree">
        {/* Zone de création à la racine */}
        {isCreating && !isCreating.parent && (
          <div className="creating-item" style={{ paddingLeft: '10px' }}>
            <span className="file-icon">
              {isCreating.type === 'file' ? '📄' : '📁'}
            </span>
            <input
              ref={inputRef}
              type="text"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  confirmCreate();
                } else if (e.key === 'Escape') {
                  cancelCreate();
                }
              }}
              onBlur={cancelCreate}
              placeholder={`Nom du ${isCreating.type === 'file' ? 'fichier' : 'dossier'}...`}
            />
          </div>
        )}

        {fileTree.length > 0 ? (
          fileTree.map(node => renderFileNode(node))
        ) : (
          <div className="empty-tree">
            <p>Aucun fichier trouvé</p>
            <button
              className="quantum-btn"
              onClick={() => handleCreateNew('file')}
            >
              🆕 Créer un fichier
            </button>
          </div>
        )}
      </div>

      {/* Menu contextuel */}
      {contextMenu && (
        <>
          <div className="context-overlay" onClick={closeContextMenu} />
          <div
            className="context-menu"
            style={{
              left: contextMenu.x,
              top: contextMenu.y
            }}
          >
            <div className="context-item" onClick={() => handleCreateNew('file', contextMenu.path)}>
              📄 Nouveau fichier
            </div>
            <div className="context-item" onClick={() => handleCreateNew('directory', contextMenu.path)}>
              📁 Nouveau dossier
            </div>
            <div className="context-divider" />
            <div className="context-item" onClick={() => navigator.clipboard.writeText(contextMenu.path)}>
              📋 Copier le chemin
            </div>
            <div className="context-divider" />
            <div
              className="context-item danger"
              onClick={() => handleDelete(contextMenu.path)}
            >
              🗑️ Supprimer
            </div>
          </div>
        </>
      )}

      {/* Stats en bas */}
      <div className="explorer-footer">
        <div className="explorer-stats">
          <span>{fileTree.length} éléments</span>
          <span>{unsavedFiles.size} non sauvés</span>
        </div>
      </div>
    </div>
  );
};

export default FileExplorer;