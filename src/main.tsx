import { render } from 'preact';
import '@fontsource/eb-garamond/latin-400.css';
import '@fontsource/eb-garamond/latin-400-italic.css';
import '@fontsource/eb-garamond/latin-600.css';
import './styles.css';
import { App } from './App';
import { loadSettings, textSizePx } from './game/settings';

// Set the chosen text size before anything is drawn, so the first screen is already the right size.
try {
  document.documentElement.style.fontSize = `${textSizePx(loadSettings(window.localStorage).textSize)}px`;
} catch {
  // No storage: the usual size.
}

render(<App />, document.getElementById('app')!);
