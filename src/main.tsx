import { render } from 'preact';
import '@fontsource/eb-garamond/latin-400.css';
import '@fontsource/eb-garamond/latin-400-italic.css';
import '@fontsource/eb-garamond/latin-600.css';
import './styles.css';
import { App } from './App';

render(<App />, document.getElementById('app')!);
