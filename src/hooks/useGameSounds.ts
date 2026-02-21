import { useCallback, useRef, useEffect } from 'react';

// Web Audio API based sound generation for game effects
export const useGameSounds = () => {
  const audioContextRef = useRef<AudioContext | null>(null);
  const warningPlayedRef = useRef<boolean>(false);

  // Initialize audio context on first interaction
  const initAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    }
    return audioContextRef.current;
  }, []);

  // Reset warning state for new question
  const resetWarning = useCallback(() => {
    warningPlayedRef.current = false;
  }, []);

  // Play a synthesized tone
  const playTone = useCallback((
    frequency: number, 
    duration: number, 
    type: OscillatorType = 'sine',
    volume: number = 0.3
  ) => {
    try {
      const ctx = initAudioContext();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);

      // Envelope for smoother sound
      gainNode.gain.setValueAtTime(0, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + duration);
    } catch (e) {
      console.log('Audio playback failed:', e);
    }
  }, [initAudioContext]);

  // Correct answer sound - happy ascending tones
  const playCorrect = useCallback(() => {
    const ctx = initAudioContext();
    if (ctx.state === 'suspended') ctx.resume();

    // C5 -> E5 -> G5 chord progression
    const notes = [523.25, 659.25, 783.99];
    
    notes.forEach((freq, i) => {
      setTimeout(() => {
        playTone(freq, 0.15, 'sine', 0.25);
      }, i * 80);
    });
  }, [initAudioContext, playTone]);

  // Incorrect answer sound - descending sad tones
  const playIncorrect = useCallback(() => {
    const ctx = initAudioContext();
    if (ctx.state === 'suspended') ctx.resume();

    // G4 -> E4 descending
    playTone(392, 0.2, 'triangle', 0.2);
    setTimeout(() => {
      playTone(329.63, 0.3, 'triangle', 0.15);
    }, 150);
  }, [initAudioContext, playTone]);

  // Timer warning sound - urgent beeps
  const playTimerWarning = useCallback(() => {
    if (warningPlayedRef.current) return;
    warningPlayedRef.current = true;

    const ctx = initAudioContext();
    if (ctx.state === 'suspended') ctx.resume();

    // Three quick beeps
    [0, 200, 400].forEach((delay) => {
      setTimeout(() => {
        playTone(800, 0.1, 'square', 0.15);
      }, delay);
    });
  }, [initAudioContext, playTone]);

  // Tick sound for countdown (last 5 seconds)
  const playTick = useCallback(() => {
    playTone(600, 0.05, 'sine', 0.1);
  }, [playTone]);

  // Time's up sound
  const playTimeUp = useCallback(() => {
    const ctx = initAudioContext();
    if (ctx.state === 'suspended') ctx.resume();

    // Low buzzer
    playTone(200, 0.4, 'sawtooth', 0.15);
  }, [initAudioContext, playTone]);

  // Game start fanfare
  const playGameStart = useCallback(() => {
    const ctx = initAudioContext();
    if (ctx.state === 'suspended') ctx.resume();

    // C5 -> E5 -> G5 -> C6
    const notes = [523.25, 659.25, 783.99, 1046.5];
    
    notes.forEach((freq, i) => {
      setTimeout(() => {
        playTone(freq, 0.2, 'sine', 0.2);
      }, i * 120);
    });
  }, [initAudioContext, playTone]);

  // Next question sound
  const playNextQuestion = useCallback(() => {
    playTone(440, 0.1, 'sine', 0.2);
    setTimeout(() => {
      playTone(554.37, 0.15, 'sine', 0.2);
    }, 100);
  }, [playTone]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  return {
    playCorrect,
    playIncorrect,
    playTimerWarning,
    playTick,
    playTimeUp,
    playGameStart,
    playNextQuestion,
    resetWarning,
    initAudioContext,
  };
};
