// Pont amb la veu del sistema Android/iOS, com Breviarium (TextToSpeechService.ts).
// A Android, el motor de Google ofereix cada veu en dues versions: "-local" i "-network" (en línia).
import {Capacitor} from '@capacitor/core';
import {TextToSpeech} from '@capacitor-community/text-to-speech';

const native = Capacitor.isNativePlatform();
let cache = [];

window.NativeTTS = native ? {
  native: true,
  async voices() {
    if (cache.length) return cache;
    try {
      const {voices} = await TextToSpeech.getSupportedVoices();
      // L'índex de la llista és el que espera speak(): el desem abans de filtrar
      cache = voices.map((v, index) => ({...v, index}));
    } catch (e) {
      console.error('TTS voices', e);
    }
    return cache;
  },
  speak({text, lang, rate, pitch, voice}) {
    return TextToSpeech.speak({
      text,
      lang,
      rate,
      pitch,
      volume: 1,
      voice: voice >= 0 ? voice : undefined,
      category: 'playback',
    });
  },
  stop() {
    return TextToSpeech.stop().catch(() => {});
  },
  openInstall() {
    return TextToSpeech.openInstall().catch(() => {});
  },
} : null;
