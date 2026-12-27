import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

const container = document.getElementById('root');
if (!container) throw new Error('应用挂载点不存在');

createRoot(container).render(<App />);
