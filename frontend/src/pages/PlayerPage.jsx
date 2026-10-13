import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Play, Pause, SkipForward, Home, RotateCcw, Volume2, VolumeX, Vibrate, CheckCircle2 } from 'lucide-react';
import Button from '../components/layout/Button';
import { api } from '../utils/api';
import { useAuth } from '../hooks/useAuth';
import { vibrate, formatTime } from '../utils/helpers';
import { motion } from 'framer-motion';

const PlayerPage = () => {
  const { stackId } = useParams();
  const navigate = useNavigate();
  const { user, updateUserStats } = useAuth();

  const [stack, setStack] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [totalDuration, setTotalDuration] = useState(60);
  const [completedItems, setCompletedItems] = useState([]);
  const [showCompletion, setShowCompletion] = useState(false);
  const [showMiniPlayer, setShowMiniPlayer] = useState(false);
  const [settings, setSettings] = useState({
    vibrations: 1,
    sound: 'ding',
    volume: 0.5,
    muted: false
  });

  const timerRef = useRef(null);
  const audioRef = useRef(null);
  const startTimeRef = useRef(null);
  const timerDisplayRef = useRef(null);

  // Monitor scroll position of the main timer digits
  useEffect(() => {
    const handleScroll = () => {
      if (!timerDisplayRef.current) return;
      const rect = timerDisplayRef.current.getBoundingClientRect();
      // Show mini player as soon as the main timer numbers scroll above the viewport
      setShowMiniPlayer(rect.bottom < 50);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Load stack
  useEffect(() => {
    fetchStack();
  }, [stackId]);

  const fetchStack = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/stacks/${stackId}`);
      const fetchedStack = response.data.stack;
      if (fetchedStack?.items) {
        fetchedStack.items = [...fetchedStack.items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      }
      setStack(fetchedStack);
      setTotalDuration(fetchedStack.defaultDuration);
      setTimeLeft(fetchedStack.defaultDuration);
      setSettings(prev => ({
        ...prev,
        vibrations: response.data.stack.preferences.vibrations,
        sound: response.data.stack.preferences.sound
      }));
    } catch (err) {
      console.error('Error loading stack:', err);
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const playSound = () => {
    if (settings.muted || settings.sound === 'none' || !audioRef.current) return;

    try {
      audioRef.current.volume = settings.volume;
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(e => console.log('Audio play failed:', e));
    } catch (err) {
      console.error('Sound error:', err);
    }
  };

  const isTransitioningRef = useRef(false);

  // Timer logic
  useEffect(() => {
    if (!isPlaying) return;

    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 0) return 0;
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [isPlaying]);

  // Handle End of Timer Actions
  useEffect(() => {
    if (timeLeft === 0 && isPlaying && !isTransitioningRef.current) {
      // 1. Play Effects
      playSound();

      const vibrationCount = parseInt(settings.vibrations || 0, 10);
      if (vibrationCount > 0) {
        const pattern = [];
        for (let i = 0; i < vibrationCount; i++) {
          pattern.push(200);
          if (i < vibrationCount - 1) pattern.push(100);
        }
        vibrate(pattern);
      }

      // 2. Handle Transition
      isTransitioningRef.current = true;

      if (currentIndex < stack.items.length - 1) {
        const currentItem = stack.items[currentIndex];

        setCompletedItems(prev => [
          ...prev,
          {
            text: currentItem?.text,
            duration: totalDuration
          }
        ]);

        setTimeout(() => {
          setCurrentIndex(prev => prev + 1);
          setTimeLeft(totalDuration);
          startTimeRef.current = Date.now();
          isTransitioningRef.current = false;
        }, 500);
      } else {
        finishSession();
        isTransitioningRef.current = false;
      }
    }
  }, [timeLeft, isPlaying, currentIndex, stack, totalDuration, settings]);

  const handleSkip = () => {
    if (isTransitioningRef.current) return;

    if (currentIndex < stack.items.length - 1) {
      const durationSpent = totalDuration - timeLeft;
      setCompletedItems(prev => [
        ...prev,
        {
          text: stack.items[currentIndex].text,
          duration: durationSpent
        }
      ]);

      setCurrentIndex(prev => prev + 1);
      setTimeLeft(totalDuration);
      startTimeRef.current = Date.now();
    } else {
      finishSession();
    }
  };

  const adjustTime = (seconds) => {
    const newTime = Math.max(5, timeLeft + seconds);
    setTimeLeft(newTime);
    setTotalDuration(prev => prev + seconds);
  };

  const togglePlay = () => {
    if (!isPlaying) {
      startTimeRef.current = Date.now();
    }
    setIsPlaying(!isPlaying);
  };

  const finishSession = async () => {
    setIsPlaying(false);

    // Add last item
    const finalCompleted = [
      ...completedItems,
      {
        text: stack.items[currentIndex].text,
        duration: totalDuration - timeLeft
      }
    ];

    try {
      // Save session to backend
      await api.post('/stacks/sessions', {
        stackId,
        completedItems: finalCompleted,
        totalDuration: finalCompleted.reduce((sum, item) => sum + item.duration, 0),
        settings: {
          vibrations: settings.vibrations,
          sound: settings.sound,
          duration: totalDuration
        }
      });

      // Update user stats locally
      if (user?.stats) {
        updateUserStats({
          ...user.stats,
          totalSessions: user.stats.totalSessions + 1,
          totalTime: user.stats.totalTime + finalCompleted.reduce((sum, item) => sum + item.duration, 0),
          totalItems: user.stats.totalItems + finalCompleted.length
        });
      }

      setShowCompletion(true);
    } catch (err) {
      console.error('Error saving session:', err);
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setTimeLeft(totalDuration);
    setCompletedItems([]);
    setIsPlaying(false);
    setShowCompletion(false);
    startTimeRef.current = null;
  };

  const testVibration = () => {
    vibrate([100, 50, 100].slice(0, settings.vibrations).flat());
  };

  const testSound = () => {
    playSound();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading player...</p>
        </div>
      </div>
    );
  }

  if (!stack) return null;

  // Sort items by their order field so display is always in correct sequence
  const sortedItems = [...stack.items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const progressPercentage = ((totalDuration - timeLeft) / totalDuration) * 100;
  const isLastItem = currentIndex === sortedItems.length - 1;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-green-50 dark:from-gray-900 dark:to-slate-800">
      {/* Audio element */}
      <audio ref={audioRef} preload="auto">
        <source src={`/sounds/${settings.sound}.mp3`} type="audio/mpeg" />
        <source src={`/sounds/${settings.sound}.wav`} type="audio/wav" />
      </audio>

      {/* Main Container */}
      <div className="container mx-auto px-4 pt-6 pb-12 max-w-6xl flex flex-col">
        {/* Navigation & Header Info */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <button
              onClick={() => navigate('/dashboard')}
              className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-green-600 dark:text-gray-400 dark:hover:text-green-400 mb-1 transition-colors"
            >
              <Home size={16} className="mr-1.5" />
              Back to Dashboard
            </button>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">
              {stack.name}
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
              Item <span className="font-semibold text-green-600 dark:text-green-400">{currentIndex + 1}</span> of {sortedItems.length} completed
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={testSound}
              className="p-2.5 rounded-xl bg-white/70 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors shadow-sm"
              title="Test sound"
            >
              {settings.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <button
              onClick={testVibration}
              className="p-2.5 rounded-xl bg-white/70 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors shadow-sm"
              title="Test vibration"
            >
              <Vibrate size={18} />
            </button>
          </div>
        </div>

        {/* Sticky Compact Player Bar - top offset accounts for sticky navbar (h-16) */}
        <div className="sticky top-20 z-30 mb-6">
          <div className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl rounded-2xl p-4 sm:p-5 shadow-xl border border-gray-200/80 dark:border-gray-700/80 transition-all">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              {/* Big Timer Display */}
              <div className="flex items-center space-x-4">
                <button
                  onClick={togglePlay}
                  className="w-14 h-14 rounded-2xl bg-gradient-to-r from-green-500 to-yellow-600 text-white shadow-lg hover:shadow-green-500/25 transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center flex-shrink-0"
                  title={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? <Pause size={28} /> : <Play size={28} className="ml-1" />}
                </button>

                <div>
                  <div className="flex items-baseline space-x-3">
                    <span className="text-4xl sm:text-5xl font-extrabold font-mono text-gray-900 dark:text-white leading-none tracking-tight">
                      {formatTime(timeLeft)}
                    </span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                      {timeLeft}s left
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Default pace: {formatTime(stack.defaultDuration)}
                  </p>
                </div>
              </div>

              {/* Quick Time Adjusters & Skip Button */}
              <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-center">
                <div className="flex items-center space-x-1.5 bg-gray-100/80 dark:bg-gray-900/60 p-1.5 rounded-xl border border-gray-200 dark:border-gray-700">
                  <button
                    onClick={() => adjustTime(-5)}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                    title="Subtract 5 seconds"
                  >
                    -5s
                  </button>
                  <button
                    onClick={() => adjustTime(5)}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-950/40 transition-colors"
                    title="Add 5 seconds"
                  >
                    +5s
                  </button>
                  <button
                    onClick={() => adjustTime(10)}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors hidden sm:inline-block"
                    title="Add 10 seconds"
                  >
                    +10s
                  </button>
                </div>

                <Button
                  onClick={handleSkip}
                  variant="primary"
                  size="small"
                  className="flex items-center space-x-1.5 py-2 px-4 shadow-md text-sm font-semibold"
                >
                  <SkipForward size={16} />
                  <span>{isLastItem ? 'Finish Stack' : 'Skip to Next'}</span>
                </Button>
              </div>
            </div>

            {/* Micro Progress Bar */}
            <div className="mt-4">
              <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-green-500 via-emerald-400 to-yellow-500 rounded-full"
                  initial={{ width: '0%' }}
                  animate={{ width: `${progressPercentage}%` }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Content Display Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start mb-12">
          {/* Current Active Item - Hero / Primary Focus */}
          <div className="flex flex-col order-1 lg:order-2">
            <div className="flex items-center justify-between mb-3 pb-2">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Current Focus
              </h3>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-green-100 dark:bg-green-950/60 text-green-700 dark:text-green-300 border border-green-300 dark:border-green-800/50">
                Active
              </span>
            </div>
            <motion.div
              key={currentIndex}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.2 }}
              className="p-5 sm:p-6 bg-gradient-to-br from-green-50 via-emerald-50 to-amber-50 dark:from-green-950/40 dark:via-gray-800 dark:to-yellow-950/20 rounded-2xl border-2 border-green-500/50 dark:border-green-500/50 shadow-xl flex flex-col justify-center items-center text-center min-h-[170px]"
            >
              <div className="mb-3">
                <span className="inline-flex items-center px-3.5 py-1 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-full text-xs sm:text-sm font-bold shadow-md tracking-wide">
                  Item {currentIndex + 1} of {sortedItems.length}
                </span>
              </div>
              <p className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white leading-relaxed whitespace-pre-wrap max-w-md">
                {sortedItems[currentIndex]?.text}
              </p>
            </motion.div>
          </div>

          {/* Upcoming Items (Scrollable Wheel) */}
          <div className="flex flex-col bg-white/70 dark:bg-gray-800/70 backdrop-blur-md rounded-2xl p-5 border border-gray-200/80 dark:border-gray-700/80 shadow-md h-[420px] order-2 lg:order-3">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-100 dark:border-gray-700/60">
              <h3 className="text-base font-bold text-gray-800 dark:text-gray-200">
                Upcoming
              </h3>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
                {Math.max(0, sortedItems.length - (currentIndex + 1))} remaining
              </span>
            </div>
            <div className="custom-items-scroll pr-1 flex-1 space-y-3 overflow-y-auto">
              {sortedItems.slice(currentIndex + 1).map((item, index) => (
                <motion.div
                  key={item._id || index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  className="p-4 bg-white/90 dark:bg-gray-700/60 rounded-xl border border-gray-200/80 dark:border-gray-600/60 hover:border-green-400 dark:hover:border-green-500 shadow-sm transition-all"
                >
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block mb-1">
                    #{currentIndex + 2 + index}
                  </span>
                  <p className="text-gray-800 dark:text-gray-200 text-sm font-medium leading-snug">
                    {item.text}
                  </p>
                </motion.div>
              ))}
              {currentIndex >= sortedItems.length - 1 && (
                <div className="p-8 text-center text-gray-400 dark:text-gray-500 text-sm italic flex flex-col items-center gap-2">
                  <CheckCircle2 size={28} className="text-emerald-500" />
                  <span>All upcoming items reached!</span>
                </div>
              )}
            </div>
          </div>

          {/* Previous Items (Scrollable Wheel) */}
          <div className="flex flex-col bg-white/70 dark:bg-gray-800/70 backdrop-blur-md rounded-2xl p-5 border border-gray-200/80 dark:border-gray-700/80 shadow-md h-[420px] order-3 lg:order-1">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-100 dark:border-gray-700/60">
              <h3 className="text-base font-bold text-gray-800 dark:text-gray-200">
                Completed
              </h3>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                {completedItems.length} done
              </span>
            </div>
            <div className="custom-items-scroll pr-1 flex-1 space-y-3 overflow-y-auto">
              {completedItems.slice().reverse().map((item, index) => (
                <div
                  key={index}
                  className="p-4 bg-white/80 dark:bg-gray-700/50 rounded-xl border border-gray-200/60 dark:border-gray-700/60 opacity-85 hover:opacity-100 transition-opacity"
                >
                  <p className="text-gray-600 dark:text-gray-300 text-sm leading-snug line-through decoration-gray-400">
                    {item.text}
                  </p>
                  <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mt-2 flex items-center justify-between">
                    <span>Completed</span>
                    <span>{formatTime(item.duration)}</span>
                  </div>
                </div>
              ))}
              {completedItems.length === 0 && (
                <div className="p-8 text-center text-gray-400 dark:text-gray-500 text-sm italic">
                  No previous items yet
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Completion Modal */}
      <AnimatePresence>
        {showCompletion && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white dark:bg-gray-900 rounded-3xl p-8 max-w-md w-full shadow-2xl border border-gray-200 dark:border-gray-800"
            >
              <div className="text-center">
                <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-r from-green-500 to-emerald-500 flex items-center justify-center">
                  <span className="text-white text-4xl">✓</span>
                </div>

                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  Session Complete!
                </h2>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  You finished {sortedItems.length} items
                </p>

                <div className="space-y-4 mb-8">
                  <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                    <span className="text-gray-600 dark:text-gray-400">Total Time</span>
                    <span className="font-semibold text-gray-900 dark:text-white">
                      {formatTime(completedItems.reduce((sum, item) => sum + item.duration, 0))}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                    <span className="text-gray-600 dark:text-gray-400">Items Completed</span>
                    <span className="font-semibold text-gray-900 dark:text-white">
                      {sortedItems.length}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <Button
                    onClick={handleRestart}
                    variant="secondary"
                    className="flex items-center justify-center space-x-2"
                  >
                    <RotateCcw size={20} />
                    <span>Play Again</span>
                  </Button>
                  <Button
                    onClick={() => navigate('/dashboard')}
                    className="flex items-center justify-center space-x-2"
                  >
                    <Home size={20} />
                    <span>Dashboard</span>
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PlayerPage;