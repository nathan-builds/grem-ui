import './style.css';
import { drawPose, loadSheet } from './sheet';

async function boot(): Promise<void> {
  const sheet = await loadSheet('/gremlin-sheet.png', 4, 4);

  // Big idle gremlin in the hero.
  const hero = document.getElementById('hero-grem') as HTMLCanvasElement;
  const heroStart = performance.now();
  (function heroTick(now: number) {
    drawPose(hero, sheet, 'idle', (now - heroStart) / 1000);
    requestAnimationFrame(heroTick);
  })(heroStart);

  // Animated pose thumbnails in the feature cards.
  const poses = document.querySelectorAll<HTMLCanvasElement>('canvas.pose');
  const posesStart = performance.now();
  (function posesTick(now: number) {
    const t = (now - posesStart) / 1000;
    for (const c of poses) drawPose(c, sheet, c.dataset.pose ?? 'idle', t);
    requestAnimationFrame(posesTick);
  })(posesStart);
}

boot();
