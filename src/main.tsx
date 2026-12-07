import {createRoot} from 'react-dom/client';import {Capacitor} from '@capacitor/core';import App from './App';import {UIProvider} from './ui';import './fonts';import './pwa';import './styles.css';
createRoot(document.getElementById('root')!).render(<UIProvider><App/></UIProvider>);
if('serviceWorker' in navigator&&import.meta.env.PROD&&!Capacitor.isNativePlatform())window.addEventListener('load',()=>{navigator.serviceWorker.register('/sw.js');});
