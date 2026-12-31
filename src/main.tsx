import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Keep the native status bar visible and outside the WebView where supported.
if (Capacitor.getPlatform() === 'android') {
  document.documentElement.classList.add('native-android');
  void (async () => {
    try {
      await StatusBar.setOverlaysWebView({ overlay: false });
      await StatusBar.setStyle({ style: Style.Dark });
      await StatusBar.show();
    } catch (error) {
      console.warn('Unable to configure the Android status bar.', error);
    }
  })();
}

createRoot(document.getElementById('root')!).render(<App />);
