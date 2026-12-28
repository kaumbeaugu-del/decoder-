import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {applySkin, loadSavedSkin} from './lib/skins';
import './index.css';

// Apply saved skin synchronously before first paint to prevent theme flash
applySkin(loadSavedSkin());

createRoot(document.getElementById('root')!).render(<App />);
