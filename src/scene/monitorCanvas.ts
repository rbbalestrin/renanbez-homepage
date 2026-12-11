import * as THREE from 'three';
import { INTERACTIONS, type InteractionId } from './interactions';

const WIDTH = 1024;
const HEIGHT = 440; // ~2.33:1 matching the curved 45" monitor_screen geometry

interface ScreenDynamicState {
  coffeeRefills: number;
  pokemonClicks: number;
}

const NIGHT_SKY = '#263361';
const DEEP_NAVY = '#0f162e';
const CAMPFIRE = '#f6c56b';

function drawPixelFrame(
  ctx: CanvasRenderingContext2D,
  title: string,
  badge: string,
) {
  // Deep twilight-indigo screen background matching craftz.dog palette
  const bg = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  bg.addColorStop(0, '#0d1329');
  bg.addColorStop(0.55, '#172042');
  bg.addColorStop(1, '#101833');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Warm subtle campfire glow wash in the bottom-right
  const glow = ctx.createRadialGradient(WIDTH * 0.85, HEIGHT * 0.8, 10, WIDTH * 0.85, HEIGHT * 0.8, 380);
  glow.addColorStop(0, 'rgba(246, 197, 107, 0.16)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Subtle pixel grid scanlines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
  for (let y = 0; y < HEIGHT; y += 6) {
    ctx.fillRect(0, y, WIDTH, 2);
  }

  // Stepped pixel-art outer border (craftz.dog .pixel-box style)
  const p = 6;
  ctx.fillStyle = CAMPFIRE;
  ctx.fillRect(24 + p, 20, WIDTH - 48 - 2 * p, p); // top
  ctx.fillRect(24 + p, HEIGHT - 20 - p, WIDTH - 48 - 2 * p, p); // bottom
  ctx.fillRect(24, 20 + p, p, HEIGHT - 40 - 2 * p); // left
  ctx.fillRect(WIDTH - 24 - p, 20 + p, p, HEIGHT - 40 - 2 * p); // right

  // Inner night-sky divider under title bar
  ctx.fillStyle = NIGHT_SKY;
  ctx.fillRect(30, 82, WIDTH - 60, 6);

  // Title bar text + blinking block cursor
  ctx.font = '700 28px "DotGothic16", ui-monospace, Menlo, monospace';
  ctx.fillStyle = CAMPFIRE;
  ctx.fillText(title, 52, 64);
  const titleWidth = ctx.measureText(title).width;
  ctx.fillRect(58 + titleWidth, 40, 14, 26);

  // Right status chip
  ctx.fillStyle = NIGHT_SKY;
  ctx.fillRect(WIDTH - 246, 36, 194, 34);
  ctx.font = '700 18px "DotGothic16", ui-monospace, Menlo, monospace';
  ctx.fillStyle = CAMPFIRE;
  ctx.textAlign = 'center';
  ctx.fillText(badge, WIDTH - 149, 59);
  ctx.textAlign = 'left';
}

function drawFooter(ctx: CanvasRenderingContext2D, text: string) {
  ctx.font = '700 20px "DotGothic16", ui-monospace, Menlo, monospace';
  ctx.fillStyle = CAMPFIRE;
  ctx.fillText(`▶ ${text}`, 52, HEIGHT - 44);
}

function paintScreen(
  ctx: CanvasRenderingContext2D,
  id: InteractionId,
  state: ScreenDynamicState,
) {
  const target = INTERACTIONS[id];

  switch (id) {
    case 'works': {
      drawPixelFrame(ctx, target.panelTitle, 'WORKS');
      ctx.font = '800 50px "Nunito", system-ui, sans-serif';
      ctx.fillStyle = '#fafaf9';
      ctx.fillText('Works & Projects', 52, 152);

      const cards: readonly (readonly [string, string, string])[] = [
        ['Apta', 'Product & ERP', 'Now'],
        ['renanbez.com', '3D Voxel Diorama', '2026'],
        ['Pokemon Sprite', 'Album Art Toy', 'Side'],
        ['Falconia', 'Web Experiment', 'Lab'],
      ];
      cards.forEach(([title, sub, tag], i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const x = 52 + col * 468;
        const y = 186 + row * 82;
        ctx.fillStyle = 'rgba(38, 51, 97, 0.42)';
        ctx.fillRect(x, y, 444, 68);
        ctx.strokeStyle = NIGHT_SKY;
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, 444, 68);

        ctx.font = '700 24px "Nunito", system-ui, sans-serif';
        ctx.fillStyle = '#fafaf9';
        ctx.fillText(title, x + 18, y + 32);
        ctx.font = '400 18px "Nunito", system-ui, sans-serif';
        ctx.fillStyle = '#d6d3d1';
        ctx.fillText(sub, x + 18, y + 56);

        ctx.fillStyle = DEEP_NAVY;
        ctx.fillRect(x + 356, y + 18, 72, 30);
        ctx.font = '700 16px "DotGothic16", ui-monospace, monospace';
        ctx.fillStyle = CAMPFIRE;
        ctx.textAlign = 'center';
        ctx.fillText(tag, x + 392, y + 39);
        ctx.textAlign = 'left';
      });
      drawFooter(ctx, 'CLICK MONITOR OR KEYBOARD TO OPEN ~/works');
      break;
    }

    case 'about': {
      drawPixelFrame(ctx, target.panelTitle, 'ABOUT');
      ctx.font = '800 52px "Nunito", system-ui, sans-serif';
      ctx.fillStyle = '#fafaf9';
      ctx.fillText('Renan Bez', 52, 154);

      ctx.font = '400 24px "Nunito", system-ui, sans-serif';
      ctx.fillStyle = '#d6d3d1';
      ctx.fillText('Developer from Brazil · Coding since 2016 · vim & arch, btw', 52, 194);

      const rows: readonly (readonly [string, string])[] = [
        ['Robotics', '2x National Robotics Champion'],
        ['Degree', 'Computer Science (8/8)'],
        ['Pokemon', 'Pokemon Champions GM2 → Champion'],
        ['I ♥', 'Books, Cinema, Retro Tech, Homelab, Coffee'],
      ];
      rows.forEach(([k, v], i) => {
        const y = 244 + i * 34;
        ctx.font = '700 20px "DotGothic16", ui-monospace, monospace';
        ctx.fillStyle = CAMPFIRE;
        ctx.fillText(k, 52, y);
        ctx.font = '400 21px "Nunito", system-ui, sans-serif';
        ctx.fillStyle = '#f5f5f4';
        ctx.fillText(v, 196, y);
      });
      drawFooter(ctx, 'CLICK MACBOOK TO OPEN ~/about');
      break;
    }

    case 'books': {
      drawPixelFrame(ctx, target.panelTitle, 'READING LOG');
      ctx.font = '800 48px "Nunito", system-ui, sans-serif';
      ctx.fillStyle = '#fafaf9';
      ctx.fillText('Books', 52, 148);

      ctx.fillStyle = 'rgba(38, 51, 97, 0.45)';
      ctx.fillRect(52, 174, 596, 172);
      ctx.strokeStyle = CAMPFIRE;
      ctx.lineWidth = 3;
      ctx.strokeRect(52, 174, 596, 172);

      ctx.font = '700 18px "DotGothic16", ui-monospace, monospace';
      ctx.fillStyle = CAMPFIRE;
      ctx.fillText('ON THE DESK RIGHT NOW', 76, 208);
      ctx.font = '800 34px "Nunito", system-ui, sans-serif';
      ctx.fillStyle = '#fafaf9';
      ctx.fillText('Four Thousand Weeks', 76, 254);
      ctx.font = '400 22px "Nunito", system-ui, sans-serif';
      ctx.fillStyle = '#d6d3d1';
      ctx.fillText('Oliver Burkeman · Time Management for Mortals', 76, 290);
      ctx.fillStyle = '#a8a29e';
      ctx.fillText('Notes & reviews inside ~/books', 76, 324);

      const spines = ['#f6c56b', '#d97706', '#dc2626', '#3b82f6', '#22c55e', '#a855f7'];
      spines.forEach((c, i) => {
        const bx = 686 + i * 44;
        const bh = 136 + ((i * 21) % 34);
        ctx.fillStyle = c;
        ctx.fillRect(bx, 346 - bh, 34, bh);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.fillRect(bx + 6, 346 - bh + 18, 22, 6);
      });
      drawFooter(ctx, 'CLICK BOOKSHELF OR DESK BOOK TO OPEN ~/books');
      break;
    }

    case 'uses': {
      drawPixelFrame(ctx, target.panelTitle, 'SETUP');
      ctx.font = '800 48px "Nunito", system-ui, sans-serif';
      ctx.fillStyle = '#fafaf9';
      ctx.fillText('Desk, Audio & Homelab', 52, 150);

      const gear: readonly (readonly [string, string])[] = [
        ['Display', '45" Curved Ultrawide (Tower of Babel)'],
        ['Input', 'Split Mechanical Keeb + Wireless White Mouse'],
        ['Audio', 'Dual Audiophile Over-Ear Cans on Stands'],
        ['Homelab', '3U Mini Rack running self-hosted services'],
        ['Retro', 'Nintendo 3DS · DS Lite · Neovim & Arch Linux'],
      ];
      gear.forEach(([k, v], i) => {
        const y = 202 + i * 34;
        ctx.font = '700 20px "DotGothic16", ui-monospace, monospace';
        ctx.fillStyle = CAMPFIRE;
        ctx.fillText(k, 52, y);
        ctx.font = '400 21px "Nunito", system-ui, sans-serif';
        ctx.fillStyle = '#f5f5f4';
        ctx.fillText(v, 190, y);
      });
      drawFooter(ctx, 'CLICK HEADPHONES OR HOMELAB TO OPEN ~/uses');
      break;
    }

    case 'substack': {
      drawPixelFrame(ctx, target.panelTitle, 'EXTERNAL ↗');
      ctx.fillStyle = '#ff6719';
      ctx.fillRect(52, 118, 84, 84);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(70, 136, 48, 8);
      ctx.fillRect(70, 152, 48, 8);
      ctx.beginPath();
      ctx.moveTo(70, 168);
      ctx.lineTo(118, 168);
      ctx.lineTo(118, 192);
      ctx.lineTo(94, 179);
      ctx.lineTo(70, 192);
      ctx.closePath();
      ctx.fill();

      ctx.font = '800 50px "Nunito", system-ui, sans-serif';
      ctx.fillStyle = '#fafaf9';
      ctx.fillText('Substack', 162, 158);
      ctx.font = '700 24px "DotGothic16", ui-monospace, monospace';
      ctx.fillStyle = CAMPFIRE;
      ctx.fillText('renanbez.substack.com ↗', 162, 196);

      ctx.font = '400 24px "Nunito", system-ui, sans-serif';
      ctx.fillStyle = '#e7e5e4';
      ctx.fillText('Essays and notes about engineering, books, games & craft.', 52, 264);
      drawFooter(ctx, 'CLICK YELLOW NOTEBOOK TO VISIT SUBSTACK ↗');
      break;
    }

    case 'letterboxd': {
      drawPixelFrame(ctx, target.panelTitle, 'EXTERNAL ↗');
      const lDots = ['#ff8000', '#00e054', '#40bcf4'];
      lDots.forEach((c, idx) => {
        ctx.beginPath();
        ctx.arc(78 + idx * 36, 152, 21, 0, Math.PI * 2);
        ctx.fillStyle = c;
        ctx.fill();
      });

      ctx.font = '800 50px "Nunito", system-ui, sans-serif';
      ctx.fillStyle = '#fafaf9';
      ctx.fillText('Letterboxd', 202, 158);
      ctx.font = '700 23px "DotGothic16", ui-monospace, monospace';
      ctx.fillStyle = CAMPFIRE;
      ctx.fillText('letterboxd.com/rbbalestrin ↗', 202, 194);

      const films: readonly (readonly [string, string])[] = [
        ['DUNE', '#d97706'],
        ['ORBIT', '#0284c7'],
        ['RELAY', '#dc2626'],
        ['PINES', '#15803d'],
        ['NOIR', '#475569'],
        ['TIDE', '#0d9488'],
      ];
      films.forEach(([film, color], i) => {
        const x = 52 + i * 154;
        ctx.fillStyle = 'rgba(38, 51, 97, 0.45)';
        ctx.fillRect(x, 224, 138, 120);
        ctx.strokeStyle = NIGHT_SKY;
        ctx.lineWidth = 3;
        ctx.strokeRect(x, 224, 138, 120);
        ctx.fillStyle = color;
        ctx.fillRect(x + 12, 236, 114, 62);
        ctx.font = '700 20px "DotGothic16", ui-monospace, monospace';
        ctx.fillStyle = '#fafaf9';
        ctx.textAlign = 'center';
        ctx.fillText(film, x + 69, 328);
        ctx.textAlign = 'left';
      });
      drawFooter(ctx, 'CLICK POSTERS TO VISIT LETTERBOXD ↗');
      break;
    }

    case 'pokemon': {
      drawPixelFrame(ctx, target.panelTitle, 'EASTER EGG ★');
      ctx.font = '800 48px "Nunito", system-ui, sans-serif';
      ctx.fillStyle = '#fafaf9';
      ctx.fillText('Pokemon Champions', 52, 152);

      ctx.fillStyle = NIGHT_SKY;
      ctx.fillRect(52, 178, 368, 54);
      ctx.strokeStyle = CAMPFIRE;
      ctx.lineWidth = 3;
      ctx.strokeRect(52, 178, 368, 54);
      ctx.font = '700 28px "DotGothic16", ui-monospace, monospace';
      ctx.fillStyle = CAMPFIRE;
      ctx.fillText('PEAK: GM2  →  CHAMPION', 74, 214);

      ctx.font = '400 24px "Nunito", system-ui, sans-serif';
      ctx.fillStyle = '#e7e5e4';
      const msg =
        state.pokemonClicks > 0
          ? `Gengar used Shadow Ball! Porygon used Tri Attack! (×${state.pokemonClicks})`
          : 'Desk squad: Porygon + Gengar. Click either plush to cheer!';
      ctx.fillText(msg, 52, 286);
      drawFooter(ctx, 'ROAD TO POKEMON CHAMPION');
      break;
    }

    case 'coffee': {
      drawPixelFrame(ctx, target.panelTitle, 'EASTER EGG');
      ctx.font = '800 48px "Nunito", system-ui, sans-serif';
      ctx.fillStyle = '#fafaf9';
      ctx.fillText('Coffee Addicted', 52, 152);

      ctx.font = '400 25px "Nunito", system-ui, sans-serif';
      ctx.fillStyle = '#e7e5e4';
      const cups = state.coffeeRefills;
      ctx.fillText(
        cups === 0
          ? 'Fresh pour steaming on the right wing.'
          : `Refills poured this session: ${cups} cup${cups > 1 ? 's' : ''}`,
        52,
        204,
      );

      ctx.font = '700 20px "DotGothic16", ui-monospace, monospace';
      ctx.fillStyle = CAMPFIRE;
      ctx.fillText('CAFFEINE LEVEL', 52, 262);
      ctx.fillStyle = NIGHT_SKY;
      ctx.fillRect(52, 278, 540, 36);
      const fillRatio = Math.min(1, 0.35 + cups * 0.16);
      ctx.fillStyle = CAMPFIRE;
      ctx.fillRect(58, 284, Math.max(40, 528 * fillRatio), 24);
      ctx.fillStyle = '#fafaf9';
      ctx.fillText(`${Math.round(fillRatio * 100)}%`, 612, 304);
      drawFooter(ctx, 'CLICK MUG FOR A FRESH POUR');
      break;
    }
  }
}

export class MonitorPreviewBank {
  private cache = new Map<string, THREE.CanvasTexture>();

  getTexture(id: InteractionId, state: ScreenDynamicState): THREE.CanvasTexture {
    const dynamicKey =
      id === 'coffee'
        ? `coffee:${state.coffeeRefills}`
        : id === 'pokemon'
          ? `pokemon:${state.pokemonClicks}`
          : id;

    const existing = this.cache.get(dynamicKey);
    if (existing) return existing;

    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      paintScreen(ctx, id, state);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.flipY = false;
    texture.anisotropy = 8;
    texture.needsUpdate = true;

    if (id === 'coffee' || id === 'pokemon') {
      for (const [k, tex] of this.cache.entries()) {
        if (k.startsWith(`${id}:`)) {
          tex.dispose();
          this.cache.delete(k);
        }
      }
    }

    this.cache.set(dynamicKey, texture);
    return texture;
  }

  dispose() {
    for (const tex of this.cache.values()) {
      tex.dispose();
    }
    this.cache.clear();
  }
}
