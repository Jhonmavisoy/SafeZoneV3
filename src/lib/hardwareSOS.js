import { VolumeButtons } from '@capgo/capacitor-volume-buttons';
import { Geolocation } from '@capacitor/geolocation';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { supabase } from './supabase';


let lastUp = 0;
let lastDown = 0;
let chordCount = 0;
let lastChordTime = 0;

const CHORD_THRESHOLD = 150; // ms between Up and Down to consider it a chord
const SEQUENCE_THRESHOLD = 2000; // ms window to complete 2 chords

export const initHardwareSOS = async () => {
  const isEnabled = localStorage.getItem('hardware_sos_enabled') !== 'false'; // Default to true if not set
  if (!isEnabled) {
    console.log('Hardware SOS is disabled in settings.');
    return;
  }

  console.log('Initializing Hardware SOS listener...');

  try {
    // Request permissions for Geolocation on init
    const perm = await Geolocation.checkPermissions();
    if (perm.location !== 'granted') {
      await Geolocation.requestPermissions();
    }

    // Remove any existing listeners first to avoid duplicates
    try {
      await VolumeButtons.removeAllListeners();
    } catch (e) {}

    await VolumeButtons.addListener('volumeButtonPressed', (event) => {
      const now = Date.now();
      
      if (event.direction === 'up') {
        lastUp = now;
      } else if (event.direction === 'down') {
        lastDown = now;
      }

      // Check for simultaneous press (Chord)
      if (lastUp > 0 && lastDown > 0 && Math.abs(lastUp - lastDown) < CHORD_THRESHOLD) {
        // Detected a chord!
        handleChordDetected(now);
        // Reset timers to avoid double counting same press
        lastUp = 0;
        lastDown = 0;
      }
    });

    console.log('Hardware SOS listener active.');
  } catch (error) {
    console.error('Failed to init hardware SOS:', error);
  }
};

const handleChordDetected = (now) => {
  if (now - lastChordTime < SEQUENCE_THRESHOLD) {
    chordCount++;
  } else {
    chordCount = 1;
  }
  
  lastChordTime = now;
  console.log(`Chord detected! Count: ${chordCount}`);

  if (chordCount >= 2) {
    console.log('SOS TRIGGERED BY HARDWARE!');
    triggerSOS();
    chordCount = 0; // Reset after trigger
  }
};

const triggerSOS = async () => {
  try {
    // 1. Get Location
    const position = await Geolocation.getCurrentPosition({
      enableHighAccuracy: true
    });

    const { latitude, longitude } = position.coords;

    // 2. Get User
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      console.warn('SOS triggered but no user logged in.');
      return;
    }

    // 3. Send to Supabase (using sos_alerts table)
    const { error } = await supabase.from('sos_alerts').insert([
      {
        user_id: user.id,
        latitude: latitude,
        longitude: longitude,
        status: 'active'
      }
    ]);

    if (error) throw error;

    // 4. Feedback (Haptic & Alert)
    await Haptics.impact({ style: ImpactStyle.Heavy });
    setTimeout(() => Haptics.impact({ style: ImpactStyle.Heavy }), 200);
    setTimeout(() => Haptics.impact({ style: ImpactStyle.Heavy }), 400);

    // 5. Also create a notification for the user

    await supabase.from('notifications').insert([
      {
        user_id: user.id,
        title: '🚨 SOS ACTIVADO',
        body: 'Se ha enviado una alerta de emergencia desde los botones físicos.',
        category: 'sos'
      }
    ]);

    // 5. Feedback (Haptic or Alert)
    alert('🚨 ¡ALERTA SOS ENVIADA! Las autoridades y tu red de contactos han sido notificadas.');


  } catch (error) {
    console.error('Error triggering SOS:', error);
  }
};
