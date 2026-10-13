import { useState, useEffect } from 'react';
import {
  User, Check, Zap, Target, Rocket,
  Brain, Flame, Heart, Star, Coffee,
  Laptop, Book, Music
} from 'lucide-react';
import Modal from '../layout/Modal';
import Button from '../layout/Button';
import { useAuth } from '../../hooks/useAuth';
import { avatarIcons } from '../../utils/helpers';

const iconMap = {
  User, Zap, Target, Rocket,
  Brain, Flame, Heart, Star, Coffee,
  Laptop, Book, Music
};

const EditProfileModal = ({ isOpen, onClose }) => {
  const { user, updateProfile } = useAuth();
  const [username, setUsername] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('avatar1');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Generate avatars 1-12
  const avatars = Array.from({ length: 12 }, (_, i) => `avatar${i + 1}`);

  useEffect(() => {
    if (isOpen && user) {
      setUsername(user.username || '');
      setSelectedAvatar(user.avatar || 'avatar1');
      setError('');
    }
  }, [isOpen, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!username.trim()) {
      setError('Please enter a username');
      return;
    }

    if (username.length < 2 || username.length > 30) {
      setError('Username must be between 2 and 30 characters');
      return;
    }

    setLoading(true);
    const result = await updateProfile(username.trim(), selectedAvatar);
    setLoading(false);

    if (result.success) {
      onClose();
    } else {
      setError(result.error);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Profile"
    >
      <form onSubmit={handleSubmit} className="p-6">
        <div className="space-y-6">
          {/* Avatar Selection */}
          <div className="space-y-3">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Choose an Avatar
            </label>
            <div className="grid grid-cols-6 gap-3">
              {avatars.map(avatar => {
                const Icon = iconMap[avatarIcons[avatar]];
                return (
                  <button
                    key={avatar}
                    type="button"
                    onClick={() => setSelectedAvatar(avatar)}
                    className={`aspect-square rounded-xl border-2 flex items-center justify-center transition-all ${selectedAvatar === avatar
                      ? 'border-green-500 bg-green-50 dark:bg-green-900/30 scale-105 text-green-600 dark:text-green-400'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 text-gray-400'
                      }`}
                  >
                    <Icon size={24} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Username Input */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Username *
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your display name"
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 dark:focus:ring-green-400 transition-all"
              maxLength={30}
            />
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {username.length}/30 characters
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl p-4">
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          {/* Preview */}
          <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Preview
            </p>
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-full bg-gradient-to-r from-green-500 to-yellow-600 flex items-center justify-center text-white">
                {(() => {
                  const Icon = iconMap[avatarIcons[selectedAvatar]];
                  return <Icon size={24} />;
                })()}
              </div>
              <div>
                <p className="font-semibold text-gray-900 dark:text-white">
                  {username || 'Your Name'}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Streak: {user?.streak || 0} days
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <Button
              type="submit"
              variant="primary"
              size="large"
              loading={loading}
              fullWidth
            >
              <Check size={20} className="mr-2" />
              Save Changes
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              fullWidth
            >
              Cancel
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default EditProfileModal;
