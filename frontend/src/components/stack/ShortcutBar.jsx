import { Plus, X, Pencil } from 'lucide-react';
import { useState } from 'react';
import Button from '../layout/Button';
import Modal from '../layout/Modal';
import { api } from '../../utils/api';

const ShortcutBar = ({
  shortcuts = [],
  onAddShortcut,
  onUpdateShortcut,
  onSelectShortcut,
  onDeleteShortcut
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingShortcut, setEditingShortcut] = useState(null);
  const [key, setKey] = useState('');
  const [text, setText] = useState('');
  const [editKey, setEditKey] = useState('');
  const [editText, setEditText] = useState('');
  const [loading, setLoading] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState('');

  const handleAddShortcut = async () => {
    if (!key.trim() || !text.trim()) return;

    setLoading(true);
    try {
      await api.post('/user/shortcuts', { key: key.toUpperCase(), text });
      onAddShortcut({ key: key.toUpperCase(), text });
      setKey('');
      setText('');
      setShowAddModal(false);
    } catch (error) {
      console.error('Failed to add shortcut:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEdit = (shortcut) => {
    setEditingShortcut(shortcut);
    setEditKey(shortcut.key);
    setEditText(shortcut.text);
    setEditError('');
  };

  const handleUpdateShortcut = async () => {
    if (!editKey.trim() || !editText.trim()) return;

    setEditLoading(true);
    setEditError('');
    try {
      const response = await api.patch(`/user/shortcuts/${editingShortcut.key}`, {
        key: editKey.toUpperCase(),
        text: editText
      });
      const updated = response.data?.shortcut || { key: editKey.toUpperCase(), text: editText };
      if (onUpdateShortcut) {
        onUpdateShortcut(editingShortcut.key, updated);
      }
      setEditingShortcut(null);
    } catch (error) {
      console.error('Failed to update shortcut:', error);
      setEditError(error.response?.data?.error || 'Failed to update shortcut');
    } finally {
      setEditLoading(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 p-4 bg-white/50 dark:bg-gray-800/50 rounded-2xl border border-gray-200 dark:border-gray-700">
        {shortcuts.map((shortcut, index) => (
          <div key={index} className="flex items-center group relative">
            <button
              onClick={() => onSelectShortcut(shortcut.text)}
              className="px-3 py-2 bg-gradient-to-r from-green-500/10 to-yellow-500/10 hover:from-green-500/20 hover:to-yellow-500/20 text-green-600 dark:text-green-400 font-medium rounded-xl border border-green-200 dark:border-green-800 transition-all hover:-translate-y-0.5 active:translate-y-0"
              title={shortcut.text}
            >
              [{shortcut.key}]
            </button>
            <div className="flex items-center ml-1 opacity-0 group-hover:opacity-100 transition-all">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenEdit(shortcut);
                }}
                className="p-1 text-gray-400 hover:text-green-600 dark:hover:text-green-400 transition-colors"
                aria-label={`Edit shortcut ${shortcut.key}`}
                title="Edit shortcut"
              >
                <Pencil size={13} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteShortcut(shortcut.key);
                }}
                className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                aria-label={`Delete shortcut ${shortcut.key}`}
                title="Delete shortcut"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        ))}

        <button
          onClick={() => setShowAddModal(true)}
          className="px-3 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-xl border border-dashed border-gray-300 dark:border-gray-600 transition-colors flex items-center space-x-2"
        >
          <Plus size={18} />
          <span>Add Shortcut</span>
        </button>
      </div>

      {/* Add Shortcut Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add Shortcut"
        size="small"
      >
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Shortcut Key (1-3 letters)
            </label>
            <input
              type="text"
              value={key}
              onChange={(e) => setKey(e.target.value.toUpperCase())}
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors"
              placeholder="I"
              maxLength={3}
              autoFocus
            />
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              This will appear as [I] in the shortcut bar
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Text
            </label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors resize-none"
              placeholder="Input Shortcut Text"
              rows={3}
              maxLength={200}
            />
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              This text will be inserted when you click the shortcut
            </p>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button
              variant="secondary"
              onClick={() => setShowAddModal(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddShortcut}
              loading={loading}
              disabled={!key.trim() || !text.trim()}
            >
              Add Shortcut
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit Shortcut Modal */}
      <Modal
        isOpen={!!editingShortcut}
        onClose={() => setEditingShortcut(null)}
        title={`Edit Shortcut [${editingShortcut?.key || ''}]`}
        size="small"
      >
        <div className="p-6 space-y-4">
          {editError && (
            <div className="p-3 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-sm rounded-xl border border-red-200 dark:border-red-800">
              {editError}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Shortcut Key (1-3 letters)
            </label>
            <input
              type="text"
              value={editKey}
              onChange={(e) => setEditKey(e.target.value.toUpperCase())}
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors"
              placeholder="I"
              maxLength={3}
              autoFocus
            />
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              This will appear as [{editKey || '?'}] in the shortcut bar
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Text
            </label>
            <textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors resize-none"
              placeholder="Input Shortcut Text"
              rows={3}
              maxLength={200}
            />
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              This text will be inserted when you click the shortcut
            </p>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button
              variant="secondary"
              onClick={() => setEditingShortcut(null)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleUpdateShortcut}
              loading={editLoading}
              disabled={!editKey.trim() || !editText.trim()}
            >
              Save Changes
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default ShortcutBar;