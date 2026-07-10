/**
 * Procedural Pixel Art Texture Generator for Retro 3D FPS
 * Generates all textures on HTML5 canvases and loads them as Three.js textures
 */

import * as THREE from "three";

// Set texture parameters for nearest filtering (crisp, pixelated retro look)
function finalizeTexture(texture: THREE.CanvasTexture) {
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

// 1. Brick Wall Texture (64x64)
export function createWallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;

  // Base brick color (dark slate/brick grey)
  ctx.fillStyle = "#3a3a42";
  ctx.fillRect(0, 0, 64, 64);

  // Add noise/grain
  const imgData = ctx.getImageData(0, 0, 64, 64);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const noise = (Math.random() - 0.5) * 25;
    d[i] = Math.max(0, Math.min(255, d[i] + noise));     // R
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + noise - 2)); // G
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + noise - 4)); // B
  }
  ctx.putImageData(imgData, 0, 0);

  // Draw bricks (4 rows, alternating offsets)
  ctx.fillStyle = "#1e1e24"; // Mortar line color
  const rowHeight = 16;
  for (let r = 0; r <= 4; r++) {
    // Horizontal mortar lines
    ctx.fillRect(0, r * rowHeight - 1, 64, 2);
  }

  // Vertical mortar lines
  for (let r = 0; r < 4; r++) {
    const y = r * rowHeight;
    const isEven = r % 2 === 0;
    if (isEven) {
      // 2 bricks per row, cut at 0, 32, 64
      ctx.fillRect(31, y, 2, rowHeight);
    } else {
      // Offset bricks, cut at 16, 48
      ctx.fillRect(15, y, 2, rowHeight);
      ctx.fillRect(47, y, 2, rowHeight);
    }
  }

  // Add highlights and shadows to each brick for depth
  ctx.fillStyle = "rgba(255, 255, 255, 0.12)"; // Highlights on top and left
  for (let r = 0; r < 4; r++) {
    const y = r * rowHeight;
    const isEven = r % 2 === 0;
    if (isEven) {
      ctx.fillRect(0, y, 31, 1);
      ctx.fillRect(0, y, 1, rowHeight - 1);
      ctx.fillRect(32, y, 32, 1);
      ctx.fillRect(32, y, 1, rowHeight - 1);
    } else {
      ctx.fillRect(0, y, 15, 1);
      ctx.fillRect(0, y, 1, rowHeight - 1);
      ctx.fillRect(16, y, 31, 1);
      ctx.fillRect(16, y, 1, rowHeight - 1);
      ctx.fillRect(48, y, 16, 1);
      ctx.fillRect(48, y, 1, rowHeight - 1);
    }
  }

  // Dark shadows on bottom and right of bricks
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  for (let r = 0; r < 4; r++) {
    const y = r * rowHeight;
    const isEven = r % 2 === 0;
    if (isEven) {
      ctx.fillRect(0, y + rowHeight - 2, 31, 1);
      ctx.fillRect(30, y, 1, rowHeight - 1);
      ctx.fillRect(32, y + rowHeight - 2, 32, 1);
      ctx.fillRect(63, y, 1, rowHeight - 1);
    } else {
      ctx.fillRect(0, y + rowHeight - 2, 15, 1);
      ctx.fillRect(14, y, 1, rowHeight - 1);
      ctx.fillRect(16, y + rowHeight - 2, 31, 1);
      ctx.fillRect(46, y, 1, rowHeight - 1);
      ctx.fillRect(48, y + rowHeight - 2, 16, 1);
      ctx.fillRect(63, y, 1, rowHeight - 1);
    }
  }

  // Add occasional moss / rust stains
  ctx.fillStyle = "rgba(110, 60, 20, 0.4)"; // rusty spots
  ctx.fillRect(12, 18, 5, 4);
  ctx.fillRect(13, 22, 3, 3);
  ctx.fillRect(45, 40, 6, 8);

  const tex = new THREE.CanvasTexture(canvas);
  return finalizeTexture(tex);
}

// 2. Rusty Metal Floor (64x64)
export function createFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;

  // Base metal gray-brown
  ctx.fillStyle = "#4a3c31";
  ctx.fillRect(0, 0, 64, 64);

  // Add heavy noise
  const imgData = ctx.getImageData(0, 0, 64, 64);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const noise = (Math.random() - 0.5) * 35;
    d[i] = Math.max(0, Math.min(255, d[i] + noise + 10)); // red/rust
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + noise));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + noise - 10));
  }
  ctx.putImageData(imgData, 0, 0);

  // Steel plate grid borders
  ctx.fillStyle = "#1e1712";
  ctx.fillRect(0, 0, 64, 2);
  ctx.fillRect(0, 0, 2, 64);
  ctx.fillRect(0, 62, 64, 2);
  ctx.fillRect(62, 0, 2, 64);

  // Centered cross seams (panel look)
  ctx.fillRect(31, 0, 2, 64);
  ctx.fillRect(0, 31, 64, 2);

  // Rivets in plate corners
  ctx.fillStyle = "#7a6e61"; // highlighted metal dots
  const rivetPoints = [
    [5, 5], [26, 5], [5, 26], [26, 26],
    [37, 5], [58, 5], [37, 26], [58, 26],
    [5, 37], [26, 37], [5, 58], [26, 58],
    [37, 37], [58, 37], [37, 58], [58, 58]
  ];
  rivetPoints.forEach(([rx, ry]) => {
    ctx.fillRect(rx, ry, 2, 2);
    // Shadow under rivet
    ctx.fillStyle = "#110c08";
    ctx.fillRect(rx, ry + 2, 2, 1);
    ctx.fillStyle = "#7a6e61";
  });

  // Diagonal treads/stripes for retro military sci-fi hazard feel
  ctx.strokeStyle = "rgba(0, 0, 0, 0.25)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let offset = -64; offset < 64; offset += 16) {
    ctx.moveTo(offset, 0);
    ctx.lineTo(offset + 64, 64);
  }
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  return finalizeTexture(tex);
}

// 3. Tech Ceiling (64x64)
export function createCeilingTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;

  // Base dark tech gray
  ctx.fillStyle = "#22252a";
  ctx.fillRect(0, 0, 64, 64);

  // Add noise
  const imgData = ctx.getImageData(0, 0, 64, 64);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const noise = (Math.random() - 0.5) * 15;
    d[i] = Math.max(0, Math.min(255, d[i] + noise));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + noise + 2));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + noise + 6)); // slightly blue tint
  }
  ctx.putImageData(imgData, 0, 0);

  // Neon stripes (electrical conduits/lights)
  ctx.fillStyle = "#131518"; // Panel grooves
  ctx.fillRect(0, 16, 64, 2);
  ctx.fillRect(0, 48, 64, 2);
  ctx.fillRect(16, 0, 2, 64);
  ctx.fillRect(48, 0, 2, 64);

  // Center glowing ventilation or light fixture
  ctx.fillStyle = "#1a1e24";
  ctx.fillRect(20, 20, 24, 24);
  ctx.fillStyle = "#0c1015";
  ctx.fillRect(22, 22, 20, 20);

  // Glowing blue neon light core
  ctx.fillStyle = "#4be0ff";
  ctx.shadowColor = "#00b2ff";
  ctx.shadowBlur = 4;
  ctx.fillRect(28, 28, 8, 8);
  ctx.shadowBlur = 0; // reset

  // Glowing red diagnostic LED
  ctx.fillStyle = "#ff3b3b";
  ctx.fillRect(8, 8, 3, 3);
  ctx.fillStyle = "#2ecc71"; // green LED
  ctx.fillRect(54, 8, 3, 3);

  const tex = new THREE.CanvasTexture(canvas);
  return finalizeTexture(tex);
}

// 4. Glowing Red Exit Wall Section (64x64)
export function createExitTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;

  // Base metal gray
  ctx.fillStyle = "#2c2c35";
  ctx.fillRect(0, 0, 64, 64);

  // Add noise
  const imgData = ctx.getImageData(0, 0, 64, 64);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const noise = (Math.random() - 0.5) * 20;
    d[i] = Math.max(0, Math.min(255, d[i] + noise));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + noise));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + noise));
  }
  ctx.putImageData(imgData, 0, 0);

  // Hazard border (yellow and black hazard lines on top and bottom)
  for (let x = 0; x < 64; x += 8) {
    ctx.fillStyle = "#ffd800";
    ctx.fillRect(x, 0, 4, 6);
    ctx.fillRect(x + 4, 0, 4, 6);
    ctx.fillStyle = "#111111";
    ctx.fillRect(x + 4, 0, 4, 6);

    ctx.fillStyle = "#ffd800";
    ctx.fillRect(x, 58, 4, 6);
    ctx.fillRect(x + 4, 58, 4, 6);
    ctx.fillStyle = "#111111";
    ctx.fillRect(x + 4, 58, 4, 6);
  }

  // Giant glowing "EXIT" text & arrow
  ctx.fillStyle = "#111111";
  ctx.fillRect(8, 14, 48, 36);

  // Red neon glow background for exit sign
  ctx.fillStyle = "#660000";
  ctx.fillRect(10, 16, 44, 32);

  // Text: EXIT (drawn pixelated)
  ctx.fillStyle = "#ff1111"; // glowing red
  
  // "E"
  ctx.fillRect(14, 22, 5, 2);
  ctx.fillRect(14, 24, 2, 6);
  ctx.fillRect(14, 26, 4, 2);
  ctx.fillRect(14, 30, 5, 2);

  // "X"
  ctx.fillRect(21, 22, 2, 2);
  ctx.fillRect(25, 22, 2, 2);
  ctx.fillRect(22, 24, 3, 2);
  ctx.fillRect(22, 26, 3, 2);
  ctx.fillRect(21, 28, 2, 4);
  ctx.fillRect(25, 28, 2, 4);

  // "I"
  ctx.fillRect(29, 22, 4, 2);
  ctx.fillRect(30, 24, 2, 6);
  ctx.fillRect(29, 30, 4, 2);

  // "T"
  ctx.fillRect(35, 22, 6, 2);
  ctx.fillRect(37, 24, 2, 8);

  // Red Arrow pointing right (glowing)
  ctx.fillRect(44, 27, 4, 2);
  ctx.fillRect(46, 25, 2, 2);
  ctx.fillRect(46, 29, 2, 2);
  ctx.fillRect(47, 26, 1, 4);

  // Pulsing animation can be done inside material, but visually this static is highly retro
  const tex = new THREE.CanvasTexture(canvas);
  return finalizeTexture(tex);
}

// 5. Enemy Billboard Sprites (Walking, Attacking, Hurt, Dying)
// To support smooth 2.5D rendering, we will export a spritesheet or generate a list of textures.
// Let's generate a Canvas with multiple frame sub-sections, or create separate CanvasTextures for simplicity!
// Separate textures are MUCH easier to bind to sprite materials dynamically.

export interface EnemySprites {
  walk1: THREE.CanvasTexture;
  walk2: THREE.CanvasTexture;
  attack: THREE.CanvasTexture;
  hurt: THREE.CanvasTexture;
  death1: THREE.CanvasTexture;
  death2: THREE.CanvasTexture;
  death3: THREE.CanvasTexture;
  deadPool: THREE.CanvasTexture;
}

function createImpBase(ctx: CanvasRenderingContext2D, size: number) {
  // Clear with transparent background
  ctx.clearRect(0, 0, size, size);
}

export function generateEnemySprites(): EnemySprites {
  const size = 64;

  const makeTexture = (drawFn: (ctx: CanvasRenderingContext2D) => void) => {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    createImpBase(ctx, size);
    drawFn(ctx);
    const tex = new THREE.CanvasTexture(canvas);
    return finalizeTexture(tex);
  };

  // Imp drawing helper
  const drawImpBody = (ctx: CanvasRenderingContext2D, dx: number, dy: number, scale: number = 1, hurt: boolean = false) => {
    ctx.save();
    ctx.translate(32 + dx, 32 + dy);
    ctx.scale(scale, scale);

    const mainColor = hurt ? "#ff3333" : "#7d5032"; // Brown spiky body
    const darkColor = hurt ? "#990000" : "#50301a";
    const highlightColor = hurt ? "#ff9999" : "#a1704e";
    const spikeColor = "#ffd27d"; // Yellow bone spikes

    // Spikes (background layer)
    ctx.fillStyle = spikeColor;
    ctx.fillRect(-12, -22, 3, 5); // left shoulder spike
    ctx.fillRect(9, -22, 3, 5);  // right shoulder spike
    ctx.fillRect(-4, -26, 2, 4);  // top head spike
    ctx.fillRect(2, -26, 2, 4);

    // Torso / Shoulders
    ctx.fillStyle = darkColor;
    ctx.fillRect(-12, -10, 24, 16);
    ctx.fillStyle = mainColor;
    ctx.fillRect(-10, -8, 20, 14);

    // Muscle Highlights
    ctx.fillStyle = highlightColor;
    ctx.fillRect(-6, -6, 5, 4);
    ctx.fillRect(1, -6, 5, 4);

    // Head
    ctx.fillStyle = darkColor;
    ctx.fillRect(-8, -20, 16, 11);
    ctx.fillStyle = mainColor;
    ctx.fillRect(-7, -19, 14, 9);

    // Glowing Red Eyes (Classic Imp!)
    ctx.fillStyle = "#ff0000";
    ctx.shadowColor = "#ff0000";
    ctx.shadowBlur = hurt ? 4 : 2;
    ctx.fillRect(-4, -15, 2, 2);
    ctx.fillRect(2, -15, 2, 2);
    ctx.shadowBlur = 0;

    // Snarl (white fangs)
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-3, -11, 1, 2);
    ctx.fillRect(2, -11, 1, 2);
    ctx.fillStyle = "#3a1a1a"; // dark mouth opening
    ctx.fillRect(-2, -11, 4, 1);

    ctx.restore();
  };

  // FRAME 1: Walk 1 (Left Leg Forward)
  const walk1 = makeTexture((ctx) => {
    drawImpBody(ctx, 0, -2);
    // Arms
    ctx.fillStyle = "#7d5032";
    ctx.fillRect(8, 22, 6, 12);  // Right arm down
    ctx.fillRect(10, 32, 4, 4);   // Right claw
    ctx.fillRect(-14, 16, 6, 10); // Left arm bent up
    ctx.fillRect(-16, 14, 4, 4);

    // Legs
    ctx.fillStyle = "#50301a";
    ctx.fillRect(-8, 38, 4, 12);  // Left leg standing
    ctx.fillRect(-10, 48, 6, 4);
    ctx.fillRect(3, 38, 5, 8);    // Right leg lifted
    ctx.fillRect(2, 44, 6, 4);
  });

  // FRAME 2: Walk 2 (Right Leg Forward)
  const walk2 = makeTexture((ctx) => {
    drawImpBody(ctx, 0, -2);
    // Arms
    ctx.fillStyle = "#7d5032";
    ctx.fillRect(-14, 22, 6, 12); // Left arm down
    ctx.fillRect(-14, 32, 4, 4);
    ctx.fillRect(8, 16, 6, 10);   // Right arm bent up
    ctx.fillRect(12, 14, 4, 4);

    // Legs
    ctx.fillStyle = "#50301a";
    ctx.fillRect(4, 38, 4, 12);   // Right leg standing
    ctx.fillRect(2, 48, 6, 4);
    ctx.fillRect(-8, 38, 5, 8);   // Left leg lifted
    ctx.fillRect(-8, 44, 6, 4);
  });

  // FRAME 3: Attack (Both arms extended, claws clawing forward, glowing fire in hands)
  const attack = makeTexture((ctx) => {
    drawImpBody(ctx, 0, -2);
    
    // Extended Claws (Leaning forward)
    ctx.fillStyle = "#7d5032";
    ctx.fillRect(-18, 18, 10, 6);  // Extended left arm
    ctx.fillRect(8, 18, 10, 6);   // Extended right arm
    
    ctx.fillStyle = "#ffd27d";     // Claws
    ctx.fillRect(-21, 18, 3, 2);
    ctx.fillRect(18, 18, 3, 2);

    // Glowing yellow/orange fireball readying in hands
    ctx.fillStyle = "#ffd800";
    ctx.fillRect(-22, 21, 4, 4);
    ctx.fillRect(18, 21, 4, 4);
    ctx.fillStyle = "#ff6600";
    ctx.fillRect(-21, 22, 2, 2);
    ctx.fillRect(19, 22, 2, 2);

    // Legs spread wide
    ctx.fillStyle = "#50301a";
    ctx.fillRect(-10, 38, 5, 12);
    ctx.fillRect(-12, 48, 6, 4);
    ctx.fillRect(5, 38, 5, 12);
    ctx.fillRect(6, 48, 6, 4);
  });

  // FRAME 4: Hurt (Flashing red, head knocked back)
  const hurt = makeTexture((ctx) => {
    drawImpBody(ctx, -2, -5, 1.05, true); // scale slightly up, offset back, hurt=true

    // Flushed arms thrown backward
    ctx.fillStyle = "#ff3333";
    ctx.fillRect(-16, 12, 6, 10);
    ctx.fillRect(10, 12, 6, 10);

    // Splattered orange fire sparks or bleeding blood
    ctx.fillStyle = "#ffcc00";
    ctx.fillRect(8, 14, 3, 3);
    ctx.fillRect(-12, 22, 2, 2);
    ctx.fillStyle = "#ff0000";
    ctx.fillRect(16, 10, 3, 3);
    ctx.fillRect(-18, 28, 2, 2);

    // Crouched legs
    ctx.fillStyle = "#990000";
    ctx.fillRect(-9, 36, 5, 10);
    ctx.fillRect(4, 36, 5, 10);
  });

  // DEATH FRAME 1: Crumpling, screaming
  const death1 = makeTexture((ctx) => {
    // Sinking head and torso
    ctx.fillStyle = "#50301a";
    ctx.fillRect(18, 26, 10, 12); // collapsed torso
    ctx.fillStyle = "#7d5032";
    ctx.fillRect(20, 28, 8, 10);

    // Scream face
    ctx.fillStyle = "#50301a";
    ctx.fillRect(21, 15, 12, 10); // Head lower
    ctx.fillStyle = "#3a1a1a";    // Wide open dark red mouth
    ctx.fillRect(23, 19, 8, 4);
    ctx.fillStyle = "#ff0000";    // Eyes fading
    ctx.fillRect(24, 16, 1, 1);
    ctx.fillRect(29, 16, 1, 1);

    // Blood splatters exploding out
    ctx.fillStyle = "#990000";
    ctx.fillRect(12, 10, 4, 4);
    ctx.fillRect(38, 12, 3, 5);
    ctx.fillRect(25, 6, 2, 2);
    ctx.fillStyle = "#ff3333";
    ctx.fillRect(15, 8, 2, 2);
    ctx.fillRect(35, 11, 2, 2);
  });

  // DEATH FRAME 2: Falling down on knees, melting details
  const death2 = makeTexture((ctx) => {
    // Lower flat pile of bones/flesh
    ctx.fillStyle = "#50301a";
    ctx.fillRect(12, 35, 40, 15);
    ctx.fillStyle = "#7d5032";
    ctx.fillRect(15, 37, 34, 11);

    // Bones sticking out
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(22, 32, 2, 4); // ribs
    ctx.fillRect(26, 30, 2, 6);
    ctx.fillRect(38, 33, 2, 3);

    // Exploding red blood
    ctx.fillStyle = "#aa0000";
    ctx.fillRect(8, 42, 48, 8);
    ctx.fillStyle = "#ff0000";
    ctx.fillRect(18, 38, 6, 3);
    ctx.fillRect(34, 40, 8, 2);
  });

  // DEATH FRAME 3: Flattened carcass with bone pieces
  const death3 = makeTexture((ctx) => {
    // Flat puddle with remnants
    ctx.fillStyle = "#3d1f11";
    ctx.fillRect(8, 46, 48, 10);
    ctx.fillStyle = "#7d5032";
    ctx.fillRect(14, 48, 36, 6);

    // Ribs/Skull bones
    ctx.fillStyle = "#eeeeee";
    ctx.fillRect(18, 45, 3, 3); // bone chunk
    ctx.fillRect(40, 46, 2, 3);

    // Large dark blood puddle base
    ctx.fillStyle = "#770000";
    ctx.fillRect(4, 52, 56, 8);
    ctx.fillStyle = "#aa0000";
    ctx.fillRect(10, 54, 44, 4);
  });

  // DEADPOOL: Pure static pool of red blood on the floor
  const deadPool = makeTexture((ctx) => {
    // Horizontal perspective blood pool
    ctx.fillStyle = "rgba(0, 0, 0, 0)"; // keep rest transparent
    
    // Concentric pools of blood
    ctx.fillStyle = "#550000"; // dark blood rim
    ctx.beginPath();
    ctx.ellipse(32, 45, 24, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#990000"; // main red
    ctx.beginPath();
    ctx.ellipse(32, 45, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ff1111"; // bright fresh blood glint
    ctx.beginPath();
    ctx.ellipse(28, 44, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Splatters
    ctx.fillStyle = "#aa0000";
    ctx.fillRect(12, 36, 3, 2);
    ctx.fillRect(48, 48, 2, 2);
    ctx.fillRect(22, 55, 4, 1);
  });

  return {
    walk1,
    walk2,
    attack,
    hurt,
    death1,
    death2,
    death3,
    deadPool,
  };
}

// 6. Collectible Items (Health Pack & Armor Shard)
export interface ItemSprites {
  health: THREE.CanvasTexture;
  armor: THREE.CanvasTexture;
}

export function generateItemSprites(): ItemSprites {
  const size = 32;

  const makeItemTexture = (drawFn: (ctx: CanvasRenderingContext2D) => void) => {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, size, size);
    drawFn(ctx);
    const tex = new THREE.CanvasTexture(canvas);
    return finalizeTexture(tex);
  };

  // Health Pack: Retro medical kit (grey/white metal box with glowing red cross)
  const health = makeItemTexture((ctx) => {
    // Box body (isometric/front style)
    ctx.fillStyle = "#44444c"; // Shadow base
    ctx.fillRect(4, 10, 24, 16);
    ctx.fillStyle = "#dddddd"; // Metal front
    ctx.fillRect(4, 8, 24, 16);

    // Metallic panel lines
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(4, 8, 24, 1);
    ctx.fillRect(4, 8, 1, 16);
    ctx.fillStyle = "#888888";
    ctx.fillRect(4, 23, 24, 1);
    ctx.fillRect(27, 8, 1, 16);

    // Glowing Red Cross in the center
    ctx.fillStyle = "#ff0000";
    ctx.shadowColor = "#ff0000";
    ctx.shadowBlur = 3;
    ctx.fillRect(14, 12, 4, 8); // vertical bar
    ctx.fillRect(12, 14, 8, 4); // horizontal bar
    ctx.shadowBlur = 0;

    // Corner handle latches
    ctx.fillStyle = "#55555c";
    ctx.fillRect(2, 13, 2, 4);
    ctx.fillRect(28, 13, 2, 4);
  });

  // Armor Shard: Glowing blue metallic helmet/shield
  const armor = makeItemTexture((ctx) => {
    // Blue neon glowing shield/vest
    ctx.fillStyle = "#0c3a50"; // dark core
    ctx.beginPath();
    ctx.moveTo(16, 4);
    ctx.lineTo(28, 8);
    ctx.lineTo(24, 24);
    ctx.lineTo(16, 28);
    ctx.lineTo(8, 24);
    ctx.lineTo(4, 8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#00b4d8"; // bright blue outer shell
    ctx.beginPath();
    ctx.moveTo(16, 6);
    ctx.lineTo(26, 9);
    ctx.lineTo(22, 22);
    ctx.lineTo(16, 26);
    ctx.lineTo(10, 22);
    ctx.lineTo(6, 9);
    ctx.closePath();
    ctx.fill();

    // High contrast tech core light
    ctx.fillStyle = "#90e0ef"; // white-blue neon core
    ctx.shadowColor = "#00f0ff";
    ctx.shadowBlur = 4;
    ctx.fillRect(14, 12, 4, 8);
    ctx.fillRect(12, 14, 8, 2);
    ctx.shadowBlur = 0;

    // Highlights
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(10, 10, 2, 2);
    ctx.fillRect(20, 10, 2, 2);
  });

  return { health, armor };
}

// 7. Render dynamic 2D Pixel Shotgun Frame onto a custom canvas for HUD
export function drawShotgunToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frame: number, // 0 = idle, 1 = muzzle flash, 2 = kickback/pump, 3 = reloading/return
  flashPulse: number // opacity of background/hud flash
) {
  ctx.clearRect(0, 0, width, height);

  // We want to draw at a low internal resolution (say 128x128 or 160x160) and let CSS stretch it.
  // Actually, we can draw directly on the canvas using pixel coordinates based on its current width/height.
  const scale = Math.max(1, Math.floor(height / 140)); // pixel-art scaling factor
  const cx = Math.floor(width / 2);
  const cy = height;

  ctx.imageSmoothingEnabled = false;

  const gunColor = "#2d2d34";
  const darkGunColor = "#1a1a20";
  const lightGunColor = "#505058";
  const woodColor = "#6d3a1f";
  const handColor = "#446e38"; // Green Doomguy gloves!
  const skinColor = "#cc9070";

  // Coordinates are relative to bottom center (cx, cy)
  const drawPixel = (rx: number, ry: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(cx + rx * scale, cy + ry * scale, w * scale, h * scale);
  };

  // OFFSET variables for animations
  let gunYOffset = 0;
  let gunXOffset = 0;

  if (frame === 1) {
    // Muzzle Flash frame: slight shake, lightened gun
    gunYOffset = -2;
    gunXOffset = (Math.random() - 0.5) * 3;
  } else if (frame === 2) {
    // Kickback/Recoil frame: Gun is lowered significantly and tilted right
    gunYOffset = 18;
    gunXOffset = 4;
  } else if (frame === 3) {
    // Returning frame: halfway back, shifting
    gunYOffset = 8;
    gunXOffset = 2;
  }

  const ox = Math.floor(gunXOffset);
  const oy = Math.floor(gunYOffset);

  // --- DRAW MUZZLE FLASH ON TOP OF BARREL ---
  if (frame === 1) {
    // Giant pixelated orange/yellow muzzle blast
    // Center glow
    drawPixel(ox - 10, oy - 62, 20, 16, "#ffd800");
    drawPixel(ox - 5, oy - 70, 10, 10, "#ffffff");
    // Outer orange fire spikes
    drawPixel(ox - 16, oy - 55, 32, 6, "#ff6600");
    drawPixel(ox - 20, oy - 50, 40, 4, "#ff3300");

    // Side fire flares
    drawPixel(ox - 14, oy - 60, 4, 8, "#ffd800");
    drawPixel(ox + 10, oy - 60, 4, 8, "#ffd800");
    drawPixel(ox - 24, oy - 52, 6, 3, "#ff3300");
    drawPixel(ox + 18, oy - 52, 6, 3, "#ff3300");
  }

  // --- DRAW SHOTGUN BARRELS ---
  // Double-barrels (vertical tubes in the center)
  // Left Barrel
  drawPixel(ox - 5, oy - 48, 5, 40, darkGunColor);
  drawPixel(ox - 4, oy - 48, 3, 40, gunColor);
  drawPixel(ox - 3, oy - 48, 1, 40, lightGunColor); // metal gleam
  
  // Right Barrel
  drawPixel(ox, oy - 48, 5, 40, darkGunColor);
  drawPixel(ox + 1, oy - 48, 3, 40, gunColor);
  drawPixel(ox + 2, oy - 48, 1, 40, lightGunColor); // metal gleam

  // Barrel Tips (muzzle holes)
  drawPixel(ox - 5, oy - 50, 5, 2, "#111111");
  drawPixel(ox, oy - 50, 5, 2, "#111111");
  if (frame === 1) {
    // Red-hot barrel tip glow inside holes
    drawPixel(ox - 4, oy - 49, 3, 1, "#ff3300");
    drawPixel(ox + 1, oy - 49, 3, 1, "#ff3300");
  }

  // Barrel Under-rib / Sights
  drawPixel(ox - 1, oy - 44, 2, 36, darkGunColor);
  drawPixel(ox - 1, oy - 46, 2, 2, "#ffd27d"); // small gold bead front sight

  // --- WEAPON RECEIVER & FOREND (Wood/Black steel) ---
  // Forend pump grip (under-barrel wood grip)
  drawPixel(ox - 8, oy - 22, 16, 14, woodColor);
  drawPixel(ox - 8, oy - 18, 16, 3, "#4d220e"); // dark shadow stripes
  drawPixel(ox - 6, oy - 22, 12, 1, "#9e5c38"); // highlight ridge

  // Receiver/Action (main steel frame at the bottom)
  drawPixel(ox - 9, oy - 10, 18, 15, darkGunColor);
  drawPixel(ox - 7, oy - 10, 14, 15, gunColor);
  drawPixel(ox - 5, oy - 8, 10, 12, lightGunColor);

  // --- GREEN GLOVED HANDS (Left and Right) ---
  // Left Hand holding the pump from below-left
  drawPixel(ox - 18, oy - 14, 8, 10, handColor);       // green glove back
  drawPixel(ox - 15, oy - 16, 5, 4, skinColor);        // exposed skin/knuckles
  drawPixel(ox - 17, oy - 12, 7, 2, "#243f1f");       // shadow armor pads
  drawPixel(ox - 14, oy - 14, 4, 2, "#5fa84c");       // armor highlights

  // Right Hand gripping the stock/receiver from below-right
  drawPixel(ox + 9, oy - 16, 9, 12, handColor);        // green glove
  drawPixel(ox + 8, oy - 12, 4, 4, skinColor);         // finger knuckles
  drawPixel(ox + 11, oy - 14, 6, 2, "#243f1f");
  drawPixel(ox + 10, oy - 16, 6, 1, "#5fa84c");

  // Arm extensions going out of viewport bounds
  // Left Arm
  ctx.fillStyle = handColor;
  ctx.fillRect(cx + (ox - 24) * scale, cy + (oy - 6) * scale, 8 * scale, 40 * scale);
  ctx.fillStyle = "#243f1f";
  ctx.fillRect(cx + (ox - 26) * scale, cy + (oy - 2) * scale, 3 * scale, 40 * scale);

  // Right Arm
  ctx.fillStyle = handColor;
  ctx.fillRect(cx + (ox + 16) * scale, cy + (oy - 8) * scale, 10 * scale, 40 * scale);
  ctx.fillStyle = "#243f1f";
  ctx.fillRect(cx + (ox + 23) * scale, cy + (oy - 4) * scale, 3 * scale, 40 * scale);
}
