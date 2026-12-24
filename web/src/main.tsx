
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
// 🔊 E172.6（主公军令 2026-12-23）：全站背景音乐根层音频单例 + 全局迷你静音开关（App 兄弟位，全生命周期只挂一次）
import AmbientAudioRoot from './components/AmbientAudioRoot.tsx'

createRoot(document.getElementById('root')!).render(
  // StrictMode temporarily disabled for green channel testing
  <>
    <App />
    <AmbientAudioRoot />
  </>
)
