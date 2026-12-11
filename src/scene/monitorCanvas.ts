import * as THREE from 'three';
import { INTERACTIONS, type InteractionId } from './interactions';

const WIDTH = 1024;
const HEIGHT = 440; // ~2.33:1 matching the curved 45" monitor_screen geometry

interface ScreenDynamicState {
  coffeeRefills: number;
  pokemonClicks: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawBaseFrame(
  ctx: CanvasRenderingContext2D,
  accent: string,
  command: string,
  badge: string,
) {
  // Deep obsidian background with subtle directional tint
  const bg = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  bg.addColorStop(0, '#070b18');
  bg.addColorStop(0.55, '#0b1224');
  bg.addColorStop(1, '#10142a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Accent radial wash on the right
  const glow = ctx.createRadialGradient(WIDTH * 0.82, HEIGHT * 0.45, 20, WIDTH * 0.82, HEIGHT * 0.45, 360);
  glow.addColorStop(0, `${accent}33`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Subtle CRT scanlines for crisp retro-terminal texture
  ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
  for (let y = 0; y < HEIGHT; y += 6) {
    ctx.fillRect(0, y, WIDTH, 2);
  }

  // Outer terminal window chrome
  drawRoundedRect(ctx, 24, 22, WIDTH - 48, HEIGHT - 44, 14);
  ctx.strokeStyle = `${accent}66`;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top titlebar
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.fillRect(26, 24, WIDTH - 52, 46);

  // Traffic dots
  const dots = ['#ef4444', '#f59e0b', '#22c55e'];
  dots.forEach((color, idx) => {
    ctx.beginPath();
    ctx.arc(52 + idx * 22, 47, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  });

  // Command prompt in titlebar
  ctx.font = '600 21px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(`renan@arch:~$ ${command}`, 132, 54);

  // Right status pill
  drawRoundedRect(ctx, WIDTH - 236, 33, 194, 28, 6);
  ctx.fillStyle = `${accent}26`;
  ctx.fill();
  ctx.strokeStyle = `${accent}88`;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.font = '700 16px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = accent;
  ctx.textAlign = 'center';
  ctx.fillText(badge, WIDTH - 139, 53);
  ctx.textAlign = 'left';
}

function drawFooterHint(ctx: CanvasRenderingContext2D, accent: string, text: string) {
  ctx.font = '600 20px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = accent;
  ctx.fillText(`▸ ${text}`, 58, HEIGHT - 48);
}

function paintScreen(
  ctx: CanvasRenderingContext2D,
  id: InteractionId,
  state: ScreenDynamicState,
) {
  const target = INTERACTIONS[id];
  const { accent, command } = target;

  switch (id) {
    case 'works': {
      drawBaseFrame(ctx, accent, command, 'INTERNAL /WORKS');
      ctx.font = '800 54px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText('SELECTED WORKS', 58, 146);

      ctx.font = '500 24px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('Products, interfaces, 3D craft & side quests.', 58, 186);

      const items: readonly (readonly [string, string, string])[] = [
        ['01', 'Apta', 'Agency & ERP craft'],
        ['02', 'renanbez.com', '3D Voxel Diorama · Waku + R3F'],
        ['03', 'Pokemon Album Sprite', 'Sprite tool & generator'],
        ['04', 'Falconia', 'Interactive web experiment'],
      ];
      items.forEach(([num, title, desc], i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const x = 58 + col * 460;
        const y = 216 + row * 70;
        drawRoundedRect(ctx, x, y, 434, 56, 8);
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(148,163,184,0.22)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.font = '700 18px "JetBrains Mono", ui-monospace, Menlo, monospace';
        ctx.fillStyle = accent;
        ctx.fillText(num, x + 16, y + 34);
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(title, x + 54, y + 26);
        ctx.font = '400 15px "JetBrains Mono", ui-monospace, Menlo, monospace';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(desc, x + 54, y + 46);
      });
      drawFooterHint(ctx, accent, 'CLICK MONITOR OR KEYBOARD TO OPEN /WORKS');
      break;
    }

    case 'about': {
      drawBaseFrame(ctx, accent, command, 'INTERNAL /ABOUT');
      ctx.font = '800 54px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText('RENAN BEZ', 58, 146);

      ctx.font = '500 24px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('Just a guy looking to code, play Pokemon, live & learn.', 58, 186);

      const stats: readonly (readonly [string, string])[] = [
        ['ORIGIN', 'Brazil · Coding since 2016'],
        ['ROBOTICS', '2× National Robotics Champion'],
        ['DEGREE', 'Computer Science (8/8)'],
        ['DAILY', 'vim & arch, btw · coffee addicted'],
      ];
      stats.forEach(([k, v], i) => {
        const y = 232 + i * 34;
        ctx.font = '700 20px "JetBrains Mono", ui-monospace, Menlo, monospace';
        ctx.fillStyle = accent;
        ctx.fillText(k.padEnd(10, ' '), 58, y);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(v, 200, y);
      });
      drawFooterHint(ctx, accent, 'CLICK MACBOOK TO OPEN /ABOUT');
      break;
    }

    case 'books': {
      drawBaseFrame(ctx, accent, command, 'INTERNAL /BOOKS');
      ctx.font = '800 54px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#fef3c7';
      ctx.fillText('READING LOG', 58, 146);

      // Highlighted current book card
      drawRoundedRect(ctx, 58, 174, 590, 174, 12);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = '700 18px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('CURRENTLY ON THE DESK', 82, 208);
      ctx.font = '800 34px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#fffbeb';
      ctx.fillText('Four Thousand Weeks', 82, 254);
      ctx.font = '500 21px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#fde68a';
      ctx.fillText('Oliver Burkeman · Time Management for Mortals', 82, 290);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 18px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillText('Notes, ratings & book reviews inside /books', 82, 326);

      // Mini book spines graphic on right
      const spines = ['#d97706', '#dc2626', '#2563eb', '#16a34a', '#9333ea', '#eab308'];
      spines.forEach((c, i) => {
        const bx = 686 + i * 44;
        const bh = 136 + ((i * 19) % 34);
        drawRoundedRect(ctx, bx, 348 - bh, 34, bh, 4);
        ctx.fillStyle = c;
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(bx + 6, 348 - bh + 18, 22, 6);
      });
      drawFooterHint(ctx, accent, 'CLICK BOOKSHELF OR BOOK TO OPEN /BOOKS');
      break;
    }

    case 'uses': {
      drawBaseFrame(ctx, accent, command, 'INTERNAL /USES');
      ctx.font = '800 54px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#ecfeff';
      ctx.fillText('DESK, AUDIO & LAB', 58, 146);

      const gear: readonly (readonly [string, string])[] = [
        ['DISPLAY', '45" Curved Ultrawide OLED'],
        ['INPUT', 'Split Mechanical Keeb (Top-Left Knob) + Wireless Mouse'],
        ['AUDIO', 'Audiophile Over-Ear Cans on Dual Desk Stands'],
        ['LAB', '3U Mini Homelab Rack · Self-Hosted Services'],
        ['RETRO', 'Nintendo 3DS & DS Lite · Arch Linux + Neovim'],
      ];
      gear.forEach(([k, v], i) => {
        const y = 200 + i * 34;
        ctx.font = '700 19px "JetBrains Mono", ui-monospace, Menlo, monospace';
        ctx.fillStyle = accent;
        ctx.fillText(k.padEnd(9, ' '), 58, y);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(v, 184, y);
      });
      drawFooterHint(ctx, accent, 'CLICK HEADPHONES OR HOMELAB TO OPEN /USES');
      break;
    }

    case 'substack': {
      drawBaseFrame(ctx, accent, command, 'EXTERNAL ↗');
      // Substack orange icon block
      drawRoundedRect(ctx, 58, 108, 86, 86, 14);
      ctx.fillStyle = '#ff6719';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(78, 128, 46, 8);
      ctx.fillRect(78, 144, 46, 8);
      ctx.beginPath();
      ctx.moveTo(78, 160);
      ctx.lineTo(124, 160);
      ctx.lineTo(124, 184);
      ctx.lineTo(101, 171);
      ctx.lineTo(78, 184);
      ctx.closePath();
      ctx.fill();

      ctx.font = '800 52px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#fff7ed';
      ctx.fillText('SUBSTACK', 170, 150);
      ctx.font = '600 26px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#fb923c';
      ctx.fillText('renanbez.substack.com ↗', 170, 188);

      ctx.font = '500 24px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('Long-form writing about engineering, books, games & craft.', 58, 260);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('Opens in a new browser tab.', 58, 298);
      drawFooterHint(ctx, accent, 'CLICK YELLOW NOTEBOOK TO READ ON SUBSTACK ↗');
      break;
    }

    case 'letterboxd': {
      drawBaseFrame(ctx, accent, command, 'EXTERNAL ↗');
      // Letterboxd 3 circles
      const lDots = ['#ff8000', '#00e054', '#40bcf4'];
      lDots.forEach((c, idx) => {
        ctx.beginPath();
        ctx.arc(84 + idx * 36, 146, 22, 0, Math.PI * 2);
        ctx.fillStyle = c;
        ctx.fill();
      });

      ctx.font = '800 52px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#f0fdf4';
      ctx.fillText('LETTERBOXD', 208, 154);
      ctx.font = '600 25px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#4ade80';
      ctx.fillText('letterboxd.com/rbbalestrin ↗', 208, 190);

      // 6 poster tiles
      const films: readonly (readonly [string, string])[] = [
        ['DUNE', '#d97706'],
        ['ORBIT', '#0284c7'],
        ['RELAY', '#dc2626'],
        ['PINES', '#15803d'],
        ['NOIR', '#475569'],
        ['TIDE', '#0d9488'],
      ];
      films.forEach(([film, color], i) => {
        const x = 58 + i * 152;
        drawRoundedRect(ctx, x, 224, 136, 118, 8);
        ctx.fillStyle = `${color}33`;
        ctx.fill();
        ctx.strokeStyle = `${color}aa`;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.fillRect(x + 14, 240, 108, 56);
        ctx.font = '700 20px "JetBrains Mono", ui-monospace, Menlo, monospace';
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.fillText(film, x + 68, 326);
        ctx.textAlign = 'left';
      });
      drawFooterHint(ctx, accent, 'CLICK POSTERS TO OPEN LETTERBOXD ↗');
      break;
    }

    case 'pokemon': {
      drawBaseFrame(ctx, accent, command, 'EASTER EGG ★');
      ctx.font = '800 50px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#ffe4e6';
      ctx.fillText('POKEMON CHAMPIONS', 58, 146);

      // Rank pill
      drawRoundedRect(ctx, 58, 174, 340, 62, 10);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
      ctx.fill();
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = '800 30px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#fda4af';
      ctx.fillText('PEAK: GM2  →  CHAMP', 80, 215);

      ctx.font = '600 24px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText('Desk squad: Porygon (L-corner) + Gengar (Bookcase)', 58, 282);
      ctx.fillStyle = '#c4b5fd';
      const msg =
        state.pokemonClicks > 0
          ? `Gengar used Shadow Ball! Porygon used Tri Attack! (×${state.pokemonClicks})`
          : 'Click Porygon or Gengar to wake the duo up.';
      ctx.fillText(msg, 58, 322);
      drawFooterHint(ctx, accent, 'EASTER EGG · ROAD TO POKEMON CHAMPION');
      break;
    }

    case 'coffee': {
      drawBaseFrame(ctx, accent, command, 'EASTER EGG ☕');
      ctx.font = '800 54px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#ffedd5';
      ctx.fillText('COFFEE ADDICTED', 58, 148);

      ctx.font = '600 26px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#fdba74';
      const cups = state.coffeeRefills;
      ctx.fillText(
        cups === 0
          ? 'Fresh dark roast steaming on the right wing.'
          : `Refills poured this session: ${cups} cup${cups > 1 ? 's' : ''}`,
        58,
        204,
      );

      // Caffeine meter
      ctx.font = '700 20px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('CAFFEINE LEVEL', 58, 266);
      drawRoundedRect(ctx, 58, 282, 540, 36, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fill();
      const fillRatio = Math.min(1, 0.35 + cups * 0.16);
      drawRoundedRect(ctx, 62, 286, Math.max(40, 532 * fillRatio), 28, 6);
      ctx.fillStyle = '#f97316';
      ctx.fill();
      ctx.fillStyle = '#fff7ed';
      ctx.fillText(`${Math.round(fillRatio * 100)}%`, 616, 308);

      drawFooterHint(ctx, accent, 'CLICK MUG FOR A FRESH POUR & STEAM BURST');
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

    // Clean older dynamic entries for coffee/pokemon so memory stays bounded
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
