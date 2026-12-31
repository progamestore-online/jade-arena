import { useEffect, useState } from 'react';
import { GameShell, GameTopbar, GameAuth } from '@progamestore/games';
import arenaMarkup from './arena.html?raw';
import './arena.css';

export default function App() {
  const [error, setError] = useState(false);
  useEffect(() => {
    void import('./client.js').catch(() => setError(true));
  }, []);
  return (
    <GameShell topbar={<GameTopbar title="Jade Arena" actions={<GameAuth />} rules={<><p>Choose a hero and lead a five-on-five practice match against bots. Push three lanes, defeat enemy towers and destroy the crystal core.</p><p>Move with the joystick or WASD. Hold Attack or Space to target a nearby enemy. Use the three skill buttons or keys 1–3, and spend earned gold on upgrades. Online multiplayer is not available yet.</p></>} />}>
      <div className="arena-wrap" dangerouslySetInnerHTML={{ __html: arenaMarkup }} />
      {error && <div role="alert" style={{position:'absolute',inset:0,display:'grid',placeItems:'center',background:'#101c20',color:'white',zIndex:20}}>3D graphics could not start. Please reopen the game on a WebGL-capable browser.</div>}
    </GameShell>
  );
}
