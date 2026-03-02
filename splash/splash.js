const canvas = document.getElementById('canvas-container');

for (let i = 0; i < 5; i++) {
  const orb = document.createElement('div');
  orb.style.cssText = `
    position: absolute;
    width: ${30 + Math.random() * 40}px;
    height: ${30 + Math.random() * 40}px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(139,124,247,0.4), transparent);
    left: ${20 + Math.random() * 60}%;
    top: ${10 + Math.random() * 80}%;
    animation: float${i} ${3 + Math.random() * 4}s ease-in-out infinite;
  `;
  canvas.appendChild(orb);
}

const style = document.createElement('style');
for (let i = 0; i < 5; i++) {
  style.textContent += `
    @keyframes float${i} {
      0%, 100% { transform: translate(0, 0) scale(1); opacity: 0.5; }
      50% { transform: translate(${-20 + Math.random() * 40}px, ${-20 + Math.random() * 40}px) scale(${0.8 + Math.random() * 0.4}); opacity: 0.8; }
    }
  `;
}
document.head.appendChild(style);

window.electronAPI?.onSplashProgress?.((data) => {
  document.getElementById('progress').style.width = data.percent + '%';
  document.getElementById('status').textContent = data.status;
});
