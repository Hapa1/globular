import type { Pin } from '../types';

const PIN_CONFIG = {
  past: { color: '#f43f5e', emoji: '\u2764' },
  upcoming: { color: '#f59e0b', emoji: '\u2605' },
  dream: { color: '#a78bfa', emoji: '\u2728' },
} as const;

export function createPinElement(pin: Pin, onClick: (pin: Pin) => void): HTMLElement {
  const config = PIN_CONFIG[pin.type];
  const el = document.createElement('div');
  el.innerHTML = `
    <div style="
      display: flex; flex-direction: column; align-items: center;
      cursor: pointer; transition: transform 200ms;
    ">
      <div style="
        width: 28px; height: 28px; border-radius: 50%;
        background: ${config.color}; display: flex;
        align-items: center; justify-content: center;
        box-shadow: 0 0 12px ${config.color}80;
        font-size: 14px;
      ">${config.emoji}</div>
      <div style="
        margin-top: 2px; font-size: 10px; color: white;
        text-shadow: 0 1px 3px rgba(0,0,0,0.8);
        white-space: nowrap; font-family: sans-serif;
      ">${pin.name}</div>
    </div>
  `;
  el.style.pointerEvents = 'auto';
  el.style.cursor = 'pointer';
  el.onclick = () => onClick(pin);
  el.onmouseenter = () => { el.style.transform = 'scale(1.3)'; };
  el.onmouseleave = () => { el.style.transform = 'scale(1)'; };
  return el;
}

export function createPlaceholderElement(): HTMLElement {
  const el = document.createElement('div');
  el.innerHTML = `
    <div style="
      display: flex; flex-direction: column; align-items: center;
      animation: pulse 1.5s ease-in-out infinite;
    ">
      <div style="
        width: 32px; height: 32px; border-radius: 50%;
        background: transparent; display: flex;
        align-items: center; justify-content: center;
        border: 2px dashed #f5f0ff80;
        box-shadow: 0 0 16px rgba(244, 63, 94, 0.3);
        font-size: 16px;
      ">+</div>
      <div style="
        margin-top: 2px; font-size: 9px; color: #a09bb0;
        text-shadow: 0 1px 3px rgba(0,0,0,0.8);
        white-space: nowrap; font-family: sans-serif;
      ">New pin</div>
    </div>
    <style>
      @keyframes pulse {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.6; transform: scale(1.1); }
      }
    </style>
  `;
  return el;
}
