import type { Pin } from '../types';

const PIN_CONFIG = {
  past: { color: '#f43f5e', emoji: '\uD83D\uDCCD' },
  upcoming: { color: '#f59e0b', emoji: '\u2605' },
  dream: { color: '#a78bfa', emoji: '\u2728' },
  idea: { color: '#22c55e', emoji: '\uD83D\uDCA1' },
  custom: { color: '#e6edf3', emoji: '\u2B50' },
} as const;

export function createPinElement(pin: Pin, onClick: (pin: Pin) => void): HTMLElement {
  const config = PIN_CONFIG[pin.type];
  const displayEmoji = pin.emoji || config.emoji;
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
      ">${displayEmoji}</div>
      <div style="
        margin-top: 2px; font-size: 10px; color: white;
        text-shadow: 0 1px 3px rgba(0,0,0,0.8);
        white-space: nowrap; font-family: sans-serif;
      ">${pin.name}</div>
    </div>
  `;
  el.style.pointerEvents = 'auto';
  el.style.cursor = 'pointer';
  el.onclick = (e) => {
    e.stopPropagation();
    onClick(pin);
  };
  // Touch support for mobile
  el.ontouchend = (e) => {
    e.stopPropagation();
    e.preventDefault();
    onClick(pin);
  };
  el.onmouseenter = () => { el.style.transform = 'scale(1.3)'; };
  el.onmouseleave = () => { el.style.transform = 'scale(1)'; };
  return el;
}

export function createPlaceholderElement(): HTMLElement {
  const el = document.createElement('div');
  el.innerHTML = `
    <div style="
      display: flex; flex-direction: column; align-items: center;
      animation: bounce 1s ease-in-out infinite;
    ">
      <div style="
        font-size: 32px;
        filter: drop-shadow(0 0 8px rgba(255, 255, 255, 0.5));
      ">📍</div>
      <div style="
        margin-top: 2px; font-size: 10px; color: #e6edf3;
        text-shadow: 0 1px 4px rgba(0,0,0,0.9);
        white-space: nowrap; font-family: sans-serif;
        font-weight: 500;
      ">New pin</div>
    </div>
    <style>
      @keyframes bounce {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-6px); }
      }
    </style>
  `;
  return el;
}

export function createPopupElement(pin: Pin, onClose?: () => void): HTMLElement {
  const el = document.createElement('div');
  el.innerHTML = `
    <div style="
      position: relative;
      transform: translateY(-100%);
      margin-bottom: -20px;
      width: 280px;
      background: rgba(22, 32, 50, 0.95);
      backdrop-filter: blur(12px);
      border-radius: 12px;
      padding: 12px;
      border: 1px solid rgba(88, 166, 255, 0.3);
      box-shadow: 0 8px 32px rgba(0,0,0,0.5);
      pointer-events: auto;
      font-family: 'Inter', system-ui, sans-serif;
    ">
      <button class="popup-close" style="
        position: absolute;
        top: 8px;
        right: 10px;
        background: none;
        border: none;
        color: #8b949e;
        font-size: 18px;
        cursor: pointer;
        padding: 0;
        line-height: 1;
      ">×</button>
      ${pin.image_url ? `<img src="${pin.image_url}" style="
        width: 100%;
        aspect-ratio: 1;
        object-fit: cover;
        border-radius: 8px;
        margin-bottom: 10px;
      " />` : ''}
      <div style="font-family: Georgia, serif; font-size: 16px; color: #e6edf3;">${pin.name}</div>
      ${pin.description ? `<div style="font-family: 'Inter', system-ui, sans-serif; font-size: 12px; color: #8b949e; margin-top: 4px;">${pin.description}</div>` : ''}
      ${pin.tags.length > 0 ? `<div style="display: flex; gap: 4px; margin-top: 8px; flex-wrap: wrap;">
        ${pin.tags.map(tag => `<span style="font-family: 'Inter', system-ui, sans-serif; font-size: 10px; padding: 2px 6px; background: #040d21; color: #8b949e; border-radius: 4px;">${tag}</span>`).join('')}
      </div>` : ''}
    </div>
  `;
  
  const closeBtn = el.querySelector('.popup-close');
  if (closeBtn && onClose) {
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      onClose();
    });
  }
  
  return el;
}
