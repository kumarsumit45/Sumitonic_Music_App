import { createAudioPlayer } from 'expo-audio';
import { playerListData } from './app/constants';

class AudioPlayerService {
  constructor() {
    this.player = null;
    this.currentTrackIndex = 0;
    this.isLoaded = false;
    this.isPlaying = false;
    this.manuallyPaused = false;
    this.position = 0;
    this.duration = 0;
    this.repeatMode = 'off'; // 'off', 'track', 'queue'
    this.listeners = new Map();
    this.playerStatusListener = null;
  }

  async setupPlayer() {
    try {
      if (this.player) {
        this.cleanup();
      }
      return true;
    } catch (error) {
      console.error('Setup player error:', error);
      return false;
    }
  }

  async loadTrack(index = 0) {
    try {
      console.log('Loading track:', index, 'Total tracks:', playerListData.length);

      if (index < 0 || index >= playerListData.length) {
        console.log('Invalid track index:', index);
        return false;
      }

      // Cleanup previous player
      if (this.player) {
        console.log('Cleaning up previous player');
        this.cleanup();
      }

      this.currentTrackIndex = index;
      const track = playerListData[index];
      console.log('Loading track:', track.title, 'URL:', track.url);

      // Create new audio player with the track
      this.player = createAudioPlayer(track.url, {
        updateInterval: 500, // Update every 500ms for smoother UI
      });

      // Debug: Log available methods on the player
      console.log('Player object:', this.player);
      console.log('Player methods:', Object.getOwnPropertyNames(this.player));
      console.log('Player prototype methods:', Object.getOwnPropertyNames(Object.getPrototypeOf(this.player)));
      console.log('Has pause method:', typeof this.player.pause);
      console.log('Has play method:', typeof this.player.play);
      console.log('Has stop method:', typeof this.player.stop);

      // Set up status listener
      this.playerStatusListener = this.player.addListener('playbackStatusUpdate', (status) => {
        this.handleStatusUpdate(status);
      });

      // Try to trigger initial status update after a brief delay
      setTimeout(() => {
        try {
          // Force an initial status update when track loads
          this.notifyListeners('playbackUpdate', {
            position: 0,
            duration: this.duration / 1000,
            isPlaying: false
          });
        } catch (error) {
          console.log('Could not send initial status:', error);
        }
      }, 100);

      this.isLoaded = true;
      console.log('Track loaded successfully, notifying listeners');
      this.notifyListeners('trackChanged', { track, index });
      return true;
    } catch (error) {
      console.error('Load track error:', error);
      this.isLoaded = false;
      return false;
    }
  }

  handleStatusUpdate(status) {
    try {
      this.position = (status.currentTime || 0) * 1000; // Convert to milliseconds for compatibility
      this.duration = (status.duration || 0) * 1000;

      // Only update isPlaying from status if it's a valid boolean value and we haven't manually paused
      const wasPlaying = this.isPlaying;

      // Don't override our manual pause state if status.isPlaying is undefined
      if (typeof status.isPlaying === 'boolean') {
        // Only accept status updates that make sense
        if (!this.manuallyPaused) {
          this.isPlaying = status.isPlaying;
        }
      }

      // Log status for debugging
      console.log('Status update:', {
        currentTime: status.currentTime,
        duration: status.duration,
        isPlaying: status.isPlaying,
        wasPlaying: wasPlaying,
        manuallyPaused: this.manuallyPaused,
        finalIsPlaying: this.isPlaying
      });

      // Check if track ended
      if (status.duration > 0 && status.currentTime >= status.duration && this.isPlaying) {
        this.handleTrackEnd();
      }

      this.notifyListeners('playbackUpdate', {
        position: status.currentTime || 0,
        duration: status.duration || 0,
        isPlaying: this.isPlaying
      });
    } catch (error) {
      console.error('Status update error:', error);
    }
  }

  async handleTrackEnd() {
    this.isPlaying = false;

    if (this.repeatMode === 'queue') {
      await this.skipToNext();
    } else if (this.repeatMode === 'track') {
      await this.seekTo(0);
      await this.play();
    } else {
      this.notifyListeners('trackEnd');
    }
  }

  async play() {
    try {
      console.log('Play called - isLoaded:', this.isLoaded, 'player exists:', !!this.player, 'manuallyPaused:', this.manuallyPaused);

      // If we're manually paused, we need to recreate the player and seek to position
      if (this.manuallyPaused || !this.player) {
        console.log('Resuming from pause or no player - reloading track at position:', this.position / 1000);
        const savedPosition = this.position / 1000;
        await this.loadTrack(this.currentTrackIndex);

        // Seek to the saved position if we have one
        if (savedPosition > 0 && this.player) {
          try {
            await this.seekTo(savedPosition);
          } catch (seekError) {
            console.error('Error seeking to position:', seekError);
          }
        }

        this.manuallyPaused = false;
      }

      if (!this.isLoaded && this.currentTrackIndex < playerListData.length) {
        console.log('Loading track for play:', this.currentTrackIndex);
        await this.loadTrack(this.currentTrackIndex);
      }

      if (this.player) {
        console.log('Available methods on player for play:', Object.getOwnPropertyNames(this.player));

        if (typeof this.player.play === 'function') {
          console.log('Starting playback with player.play()...');
          this.player.play();
          console.log('player.play() called successfully');
        } else if (typeof this.player.playAsync === 'function') {
          console.log('Starting playback with player.playAsync()...');
          await this.player.playAsync();
          console.log('player.playAsync() called successfully');
        } else {
          console.log('No play methods found');
          return false;
        }

        this.isPlaying = true;
        this.manuallyPaused = false;

        // Notify listeners immediately
        this.notifyListeners('playbackUpdate', {
          position: this.position / 1000,
          duration: this.duration / 1000,
          isPlaying: true
        });

        console.log('Play successful, isPlaying:', this.isPlaying, 'manuallyPaused:', this.manuallyPaused);
        return true;
      }
      console.log('No player available');
      return false;
    } catch (error) {
      console.error('Play error:', error);
      this.isPlaying = false;
      return false;
    }
  }

  async pause() {
    try {
      console.log('Pause called - player exists:', !!this.player, 'current isPlaying:', this.isPlaying);

      if (this.player) {
        console.log('Available methods on player:', Object.getOwnPropertyNames(this.player));

        // Since expo-audio createAudioPlayer doesn't have pause method,
        // we implement pause by cleaning up the current player
        console.log('Implementing manual pause by removing player...');

        // Store current position before cleaning up
        const currentPosition = this.position / 1000;

        // Cleanup current player to stop playback
        this.cleanup();

        // Set manual pause state
        this.manuallyPaused = true;
        this.isPlaying = false;
        this.position = currentPosition * 1000; // Restore position

        // Notify listeners immediately
        this.notifyListeners('playbackUpdate', {
          position: currentPosition,
          duration: this.duration / 1000,
          isPlaying: false
        });

        console.log('Manual pause successful, isPlaying:', this.isPlaying, 'manuallyPaused:', this.manuallyPaused);
        return true;
      }
      console.log('No player available');
      return false;
    } catch (error) {
      console.error('Pause error:', error);
      this.isPlaying = false;
      this.manuallyPaused = true;
      this.notifyListeners('playbackUpdate', {
        position: this.position / 1000,
        duration: this.duration / 1000,
        isPlaying: false
      });
      return false;
    }
  }

  async skipToNext() {
    try {
      const wasPlaying = this.isPlaying;
      const nextIndex = (this.currentTrackIndex + 1) % playerListData.length;
      console.log('Skipping to next track:', nextIndex, playerListData[nextIndex]?.title);

      // First stop current playback completely
      if (this.player) {
        console.log('Stopping current track before skip');
        try {
          if (typeof this.player.pause === 'function') {
            this.player.pause();
          }
          if (typeof this.player.stop === 'function') {
            this.player.stop();
          }
        } catch (stopError) {
          console.error('Error stopping current track:', stopError);
        }
      }

      await this.loadTrack(nextIndex);
      if (wasPlaying) {
        await this.play();
      }
    } catch (error) {
      console.error('Skip to next error:', error);
    }
  }

  async skipToPrevious() {
    try {
      const wasPlaying = this.isPlaying;
      const prevIndex = this.currentTrackIndex === 0
        ? playerListData.length - 1
        : this.currentTrackIndex - 1;
      console.log('Skipping to previous track:', prevIndex, playerListData[prevIndex]?.title);

      // First stop current playback completely
      if (this.player) {
        console.log('Stopping current track before skip');
        try {
          if (typeof this.player.pause === 'function') {
            this.player.pause();
          }
          if (typeof this.player.stop === 'function') {
            this.player.stop();
          }
        } catch (stopError) {
          console.error('Error stopping current track:', stopError);
        }
      }

      await this.loadTrack(prevIndex);
      if (wasPlaying) {
        await this.play();
      }
    } catch (error) {
      console.error('Skip to previous error:', error);
    }
  }

  async seekTo(position) {
    try {
      if (this.player) {
        this.player.seekTo(position); // expo-audio uses seconds
        return true;
      }
      return false;
    } catch (error) {
      console.error('Seek error:', error);
      return false;
    }
  }

  async setRepeatMode(mode) {
    this.repeatMode = mode;
    // Note: expo-audio doesn't have built-in looping, we handle it in handleTrackEnd
  }

  getActiveTrack() {
    return playerListData[this.currentTrackIndex] || null;
  }

  getActiveTrackIndex() {
    return this.currentTrackIndex;
  }

  getProgress() {
    return {
      position: this.position / 1000, // Convert back to seconds
      duration: this.duration / 1000
    };
  }

  getPlaybackState() {
    if (!this.isLoaded) return { state: 'none' };
    return {
      state: this.isPlaying ? 'playing' : 'paused'
    };
  }

  // Force immediate state update
  forceStateUpdate() {
    this.notifyListeners('playbackUpdate', {
      position: this.position / 1000,
      duration: this.duration / 1000,
      isPlaying: this.isPlaying
    });
  }

  // Event listener methods
  addEventListener(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);

    return () => {
      const eventListeners = this.listeners.get(event);
      if (eventListeners) {
        eventListeners.delete(callback);
      }
    };
  }

  notifyListeners(event, data) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error('Listener error:', error);
        }
      });
    }
  }

  cleanup() {
    try {
      console.log('Cleanup called - stopping current player');

      // First, try to stop/pause the current player
      if (this.player) {
        try {
          // Try different methods to stop the audio
          if (typeof this.player.pause === 'function') {
            this.player.pause();
            console.log('Player paused during cleanup');
          }
          if (typeof this.player.stop === 'function') {
            this.player.stop();
            console.log('Player stopped during cleanup');
          }
        } catch (stopError) {
          console.error('Error stopping player during cleanup:', stopError);
        }
      }

      if (this.playerStatusListener) {
        this.playerStatusListener.remove();
        this.playerStatusListener = null;
      }

      if (this.player) {
        // Remove the player resources using the correct method
        if (typeof this.player.remove === 'function') {
          this.player.remove();
        }
        if (typeof this.player.release === 'function') {
          this.player.release();
        }
        this.player = null;
      }

      // Don't clear all listeners - only clear when explicitly needed
      // this.listeners.clear();
      this.isLoaded = false;
      this.isPlaying = false;
      // Don't reset position and duration if manually paused
      if (!this.manuallyPaused) {
        this.position = 0;
        this.duration = 0;
      }
      console.log('Cleanup completed');
    } catch (error) {
      console.error('Cleanup error:', error);
    }
  }
}

// Create singleton instance
export const audioPlayerService = new AudioPlayerService();

// Export setup functions for compatibility
export async function setupPlayer() {
  return await audioPlayerService.setupPlayer();
}

export async function addTrack() {
  return await audioPlayerService.loadTrack(0);
}

// Playback service is not needed for expo-audio
export async function playbackService() {
  // No-op for expo-audio
  return true;
}