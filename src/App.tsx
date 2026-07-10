/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Retro 3D First-Person Shooter Game (inspired by DOOM 1993)
 * Built with vanilla Three.js and custom procedural canvas assets.
 */

import { useState, useEffect, useRef } from "react";
import * as THREE from "three";
import { retroAudio } from "./audio";
import {
  createWallTexture,
  createFloorTexture,
  createCeilingTexture,
  createExitTexture,
  generateEnemySprites,
  generateItemSprites,
  drawShotgunToCanvas,
} from "./textures";
import { Shield, Heart, RotateCcw, Crosshair, HelpCircle, Swords, Award, Play } from "lucide-react";

// --- MAP GRID DEFINITION (15 Rows, 16 Columns) ---
// 1 = Wall (brick texture)
// 2 = Player Spawn (starts here, replaced with 0 in-game)
// 3 = Imp Enemy Spawn
// 4 = Health Pack Pickup (+25 HP)
// 5 = Armor Shard Pickup (+15 Armor)
// 6 = Exit Section (glowing exit warning sign)
const MAP_GRID = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 2, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 6, 1],
  [1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1],
  [1, 0, 1, 0, 0, 0, 1, 3, 0, 0, 0, 0, 3, 1, 0, 1],
  [1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1],
  [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1],
  [1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1],
  [1, 4, 0, 3, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1],
  [1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1],
  [1, 5, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
  [1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1],
  [1, 3, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1],
  [1, 0, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1],
  [1, 1, 0, 0, 0, 3, 0, 1, 4, 1, 5, 1, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
];

const CELL_SIZE = 4.0; // scale each block in 3D

interface EnemyState {
  id: string;
  mesh: THREE.Sprite;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  state: "idle" | "chase" | "attack" | "hurt" | "dying" | "dead";
  animFrame: number;
  animTimer: number;
  hurtTimer: number;
  attackTimer: number;
  deathFrameIndex: number;
  speed: number;
}

interface ItemState {
  id: string;
  mesh: THREE.Sprite;
  type: "health" | "armor";
  x: number;
  z: number;
  collected: boolean;
  baseY: number;
}

interface ParticleState {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  decay: number;
}

export default function App() {
  // --- REACT STATES (For HUD and Overlays) ---
  const [health, setHealth] = useState(100);
  const [armor, setArmor] = useState(50);
  const [demonsRemaining, setDemonsRemaining] = useState(0);
  const [killsCount, setKillsCount] = useState(0);
  const [totalEnemies, setTotalEnemies] = useState(0);
  const [gameState, setGameState] = useState<"splash" | "playing" | "died" | "win">("splash");
  const [isPointerLocked, setIsPointerLocked] = useState(false);

  // --- REFS FOR THREE.JS & HUD GRAPHICS ---
  const containerRef = useRef<HTMLDivElement>(null);
  const canvas3DRef = useRef<HTMLCanvasElement>(null);
  const canvasHUDRef = useRef<HTMLCanvasElement>(null);

  // Screen flashes refs for performance (updates style directly without React re-renders)
  const redOverlayRef = useRef<HTMLDivElement>(null);
  const greenOverlayRef = useRef<HTMLDivElement>(null);

  // --- GAMEPLAY ENGINE MUTABLE REFS ---
  const playerRef = useRef({
    x: 4.0,
    z: 4.0,
    y: 1.6, // Eye height
    yaw: 0.0, // horizontal angle
    speed: 6.5,
    rotSpeed: 2.2,
    radius: 0.8,
  });

  const keysRef = useRef<{ [key: string]: boolean }>({
    w: false,
    a: false,
    s: false,
    d: false,
    q: false,
    e: false,
    ArrowUp: false,
    ArrowDown: false,
    ArrowLeft: false,
    ArrowRight: false,
    " ": false,
  });

  const weaponStateRef = useRef({
    frame: 0, // 0 = ready, 1 = muzzle flash, 2 = kickback, 3 = returning
    timer: 0.0,
  });

  const enemiesRef = useRef<EnemyState[]>([]);
  const itemsRef = useRef<ItemState[]>([]);
  const particlesRef = useRef<ParticleState[]>([]);
  const wallMeshesRef = useRef<THREE.Mesh[]>([]);
  const pointLightsRef = useRef<THREE.PointLight[]>([]);

  // Flash decay opacity trackers
  const flashStatesRef = useRef({
    red: 0.0,
    green: 0.0,
  });

  // --- RE-INITIALIZE / RESPAWN FUNCTION ---
  const resetGame = () => {
    // 1. Reset player states
    setHealth(100);
    setArmor(50);
    setGameState("playing");

    // Play pickup chime as start indicator
    retroAudio.init();
    retroAudio.playItemPickup();

    // Find player spawn coordinates
    for (let row = 0; row < MAP_GRID.length; row++) {
      for (let col = 0; col < MAP_GRID[row].length; col++) {
        if (MAP_GRID[row][col] === 2) {
          playerRef.current.x = col * CELL_SIZE;
          playerRef.current.z = row * CELL_SIZE;
          playerRef.current.yaw = 0.0;
        }
      }
    }

    // 2. Clear out existing particles
    particlesRef.current.forEach((p) => {
      p.mesh.geometry.dispose();
      if (Array.isArray(p.mesh.material)) {
        p.mesh.material.forEach((m) => m.dispose());
      } else {
        p.mesh.material.dispose();
      }
    });
    particlesRef.current = [];

    // 3. Reset enemies to full health and active states
    enemiesRef.current.forEach((e) => {
      // Find initial spawning cell
      const spawnCol = Math.round(e.x / CELL_SIZE);
      const spawnRow = Math.round(e.z / CELL_SIZE);
      e.x = spawnCol * CELL_SIZE;
      e.z = spawnRow * CELL_SIZE;
      e.hp = e.maxHp;
      e.state = "idle";
      e.animFrame = 0;
      e.animTimer = 0;
      e.hurtTimer = 0;
      e.attackTimer = 0;
      e.mesh.position.set(e.x, 1.0, e.z);
      e.mesh.visible = true;
    });
    setKillsCount(0);
    setDemonsRemaining(enemiesRef.current.length);

    // 4. Reset Items to uncollected
    itemsRef.current.forEach((it) => {
      it.collected = false;
      it.mesh.visible = true;
    });

    // 5. Reset screen flashes
    flashStatesRef.current.red = 0.0;
    flashStatesRef.current.green = 0.0;
    if (redOverlayRef.current) redOverlayRef.current.style.opacity = "0";
    if (greenOverlayRef.current) greenOverlayRef.current.style.opacity = "0";

    // 6. Lock pointer if button clicked
    setTimeout(() => {
      containerRef.current?.requestPointerLock();
    }, 100);
  };

  // --- INITIATE WEB AUDIO & START PLAYING ---
  const handleStartGame = () => {
    retroAudio.init();
    resetGame();
  };

  // --- MAIN LIFE CYCLE & GAME LOOP ---
  useEffect(() => {
    if (gameState === "splash") return;

    // --- 1. SETUP THREE.JS SCENE, CAMERA, AND RENDERER ---
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x131317, 0.08); // Moody volumetric atmospheric fog

    const width = canvas3DRef.current?.clientWidth || window.innerWidth;
    const height = canvas3DRef.current?.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 100.0);
    camera.rotation.order = "YXZ"; // Standard FPS rotation order

    const renderer = new THREE.WebGLRenderer({
      canvas: canvas3DRef.current!,
      antialias: false, // Turn off antialiasing for sharp jagged retro rendering
      precision: "mediump",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1)); // Lock pixel density low
    renderer.setSize(width, height);
    renderer.setClearColor(0x131317, 1);

    // --- 2. GENERATE AND COMPILE TEXTURES ---
    const wallTexture = createWallTexture();
    const floorTexture = createFloorTexture();
    const ceilingTexture = createCeilingTexture();
    const exitTexture = createExitTexture();

    // Scale floor and ceiling tiles
    floorTexture.repeat.set(40, 40);
    ceilingTexture.repeat.set(40, 40);

    const enemySprites = generateEnemySprites();
    const itemSprites = generateItemSprites();

    // --- 3. CONSTRUCT MAZE ENVIRONMENT ---
    // Floor
    const floorGeo = new THREE.PlaneGeometry(160, 160);
    const floorMat = new THREE.MeshBasicMaterial({ map: floorTexture });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0.0;
    scene.add(floorMesh);

    // Ceiling
    const ceilingGeo = new THREE.PlaneGeometry(160, 160);
    const ceilingMat = new THREE.MeshBasicMaterial({ map: ceilingTexture });
    const ceilingMesh = new THREE.Mesh(ceilingGeo, ceilingMat);
    ceilingMesh.rotation.x = Math.PI / 2;
    ceilingMesh.position.y = 4.0;
    scene.add(ceilingMesh);

    // Walls Construction
    const wallGeo = new THREE.BoxGeometry(CELL_SIZE, 4.0, CELL_SIZE);
    const wallMat = new THREE.MeshBasicMaterial({ map: wallTexture });
    const exitMat = new THREE.MeshBasicMaterial({ map: exitTexture });

    const wallMeshes: THREE.Mesh[] = [];
    const pointsOfLights: THREE.PointLight[] = [];

    // Reset items and enemies trackers
    enemiesRef.current = [];
    itemsRef.current = [];

    let totalEnemiesCount = 0;

    for (let row = 0; row < MAP_GRID.length; row++) {
      for (let col = 0; col < MAP_GRID[row].length; col++) {
        const val = MAP_GRID[row][col];
        const wx = col * CELL_SIZE;
        const wz = row * CELL_SIZE;

        if (val === 1) {
          // Standard solid brick wall
          const m = new THREE.Mesh(wallGeo, wallMat);
          m.position.set(wx, 2.0, wz);
          scene.add(m);
          wallMeshes.push(m);
        } else if (val === 6) {
          // Glowing EXIT door segment
          const m = new THREE.Mesh(wallGeo, exitMat);
          m.position.set(wx, 2.0, wz);
          scene.add(m);
          wallMeshes.push(m); // walls collision holds exit door too
        } else if (val === 3) {
          // Spawn Imp Demon Billboard
          const impMat = new THREE.SpriteMaterial({
            map: enemySprites.walk1,
            color: 0xffffff,
          });
          const impSprite = new THREE.Sprite(impMat);
          impSprite.scale.set(3.2, 3.2, 1);
          impSprite.position.set(wx, 1.0, wz);
          scene.add(impSprite);

          enemiesRef.current.push({
            id: `imp_${row}_${col}`,
            mesh: impSprite,
            x: wx,
            z: wz,
            hp: 2, // 2 hits to die
            maxHp: 2,
            state: "idle",
            animFrame: 0,
            animTimer: 0.0,
            hurtTimer: 0.0,
            attackTimer: 0.0,
            deathFrameIndex: 0,
            speed: 1.8 + Math.random() * 0.5,
          });
          totalEnemiesCount++;
        } else if (val === 4) {
          // Spawn Health pack
          const hMat = new THREE.SpriteMaterial({ map: itemSprites.health });
          const hSprite = new THREE.Sprite(hMat);
          hSprite.scale.set(1.5, 1.5, 1);
          hSprite.position.set(wx, 0.8, wz);
          scene.add(hSprite);

          itemsRef.current.push({
            id: `health_${row}_${col}`,
            mesh: hSprite,
            type: "health",
            x: wx,
            z: wz,
            collected: false,
            baseY: 0.8,
          });
        } else if (val === 5) {
          // Spawn Armor Shard
          const aMat = new THREE.SpriteMaterial({ map: itemSprites.armor });
          const aSprite = new THREE.Sprite(aMat);
          aSprite.scale.set(1.5, 1.5, 1);
          aSprite.position.set(wx, 0.8, wz);
          scene.add(aSprite);

          itemsRef.current.push({
            id: `armor_${row}_${col}`,
            mesh: aSprite,
            type: "armor",
            x: wx,
            z: wz,
            collected: false,
            baseY: 0.8,
          });
        }

        // Spawn occasional point lights at corridors for mood
        if (val === 0 && (row + col) % 6 === 0) {
          const pl = new THREE.PointLight(0xffaa66, 1.2, 12.0);
          pl.position.set(wx, 3.0, wz);
          scene.add(pl);
          pointsOfLights.push(pl);
        }
      }
    }

    setTotalEnemies(totalEnemiesCount);
    setDemonsRemaining(totalEnemiesCount);

    wallMeshesRef.current = wallMeshes;
    pointLightsRef.current = pointsOfLights;

    // Direct lighting: moody dim cyan base ambient
    const ambientLight = new THREE.AmbientLight(0x282c3c, 1.3);
    scene.add(ambientLight);

    // --- 4. CONTROLS INTERFACES (KEYBOARD + POINTER LOCK MOUSE) ---
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === "r" && (health <= 0 || gameState === "win" || gameState === "died")) {
        resetGame();
        return;
      }
      keysRef.current[e.key] = true;
      keysRef.current[key] = true;

      // Spacebar shooting trigger
      if (e.key === " " && gameState === "playing") {
        triggerWeaponFire();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysRef.current[e.key] = false;
      keysRef.current[key] = false;
    };

    // Yaw rotation via mouse horizontal movement
    const handleMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement === containerRef.current) {
        // Look sensitivity
        playerRef.current.yaw -= e.movementX * 0.003;
      }
    };

    const handleMouseClick = () => {
      if (document.pointerLockElement !== containerRef.current) {
        containerRef.current?.requestPointerLock();
      } else if (gameState === "playing") {
        triggerWeaponFire();
      }
    };

    const handlePointerLockChange = () => {
      const isLocked = document.pointerLockElement === containerRef.current;
      setIsPointerLocked(isLocked);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("pointerlockchange", handlePointerLockChange);
    containerRef.current?.addEventListener("mousedown", handleMouseClick);

    // --- 5. SHOOTING WEAPON RAYCAST ---
    const raycaster = new THREE.Raycaster();

    const triggerWeaponFire = () => {
      if (weaponStateRef.current.frame !== 0 || health <= 0) return;

      // Begin shotgun recoil animation ( Muzzle -> Recoil -> Return -> Ready )
      weaponStateRef.current.frame = 1;
      weaponStateRef.current.timer = 0.08; // 80ms muzzle flash frame

      // Play crunchy synthesized shotgun audio
      retroAudio.playShotgun();

      // Trigger full screen brief red muzzle flash highlight
      flashStatesRef.current.red = Math.min(0.8, flashStatesRef.current.red + 0.35);

      // Perform Raycasting directly down the camera's front vector
      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);

      // Compile enemies meshes list that are currently alive
      const aliveEnemies = enemiesRef.current.filter((e) => e.state !== "dying" && e.state !== "dead");
      const targetMeshes = aliveEnemies.map((e) => e.mesh);

      // Combined targets to ensure we can't shoot through brick walls
      const combinedTargets = [...targetMeshes, ...wallMeshes];

      const intersects = raycaster.intersectObjects(combinedTargets);
      if (intersects.length > 0) {
        const closestHit = intersects[0];
        const hitDistance = closestHit.distance;
        const hitPoint = closestHit.point;

        // Check if nearest hit is indeed a demon
        const clickedEnemy = aliveEnemies.find((e) => e.mesh === closestHit.object);

        if (clickedEnemy && hitDistance < 35.0) {
          // Deal 1 damage point (demons have 2 hit points total)
          clickedEnemy.hp -= 1;
          
          // Spawn meaty red blood splatters at enemy position
          spawnSparks(hitPoint, 0xbf0a0a, 24);

          if (clickedEnemy.hp <= 0) {
            clickedEnemy.state = "dying";
            clickedEnemy.animTimer = 0.0;
            clickedEnemy.deathFrameIndex = 0;
            retroAudio.playEnemyDeath();

            setKillsCount((prev) => {
              const next = prev + 1;
              // If all demons eliminated
              return next;
            });
            setDemonsRemaining((prev) => Math.max(0, prev - 1));
          } else {
            // Flash red hurt animation
            clickedEnemy.state = "hurt";
            clickedEnemy.hurtTimer = 0.22; // stay red/hurt for 220ms
            retroAudio.playEnemyHurt();
          }
        } else {
          // Hit concrete/metal wall - spawn golden sparks
          spawnSparks(hitPoint, 0xffd23d, 12);
        }
      }
    };

    // --- 6. SHOTGUN HUD HUD-SPACE CANVAS RENDERER ---
    const fitHUDCanvas = () => {
      if (canvasHUDRef.current) {
        canvasHUDRef.current.width = canvasHUDRef.current.clientWidth;
        canvasHUDRef.current.height = canvasHUDRef.current.clientHeight;
      }
    };
    fitHUDCanvas();
    window.addEventListener("resize", fitHUDCanvas);

    // --- 7. PARTICLE SPARK SPANNER ENGINE ---
    const spawnSparks = (position: THREE.Vector3, colorHex: number, count: number) => {
      const sparkGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);

      for (let i = 0; i < count; i++) {
        const sparkMat = new THREE.MeshBasicMaterial({ color: colorHex });
        const sparkMesh = new THREE.Mesh(sparkGeo, sparkMat);
        sparkMesh.position.copy(position);
        scene.add(sparkMesh);

        // Vector flying directions
        const velocity = new THREE.Vector3(
          (Math.random() - 0.5) * 5.0,
          (Math.random() - 0.2) * 4.5 + 1.2, // slightly bias upwards
          (Math.random() - 0.5) * 5.0
        );

        particlesRef.current.push({
          mesh: sparkMesh,
          velocity,
          life: 1.0,
          decay: 2.2 + Math.random() * 2.5,
        });
      }
    };

    // --- 8. REAL-TIME FRAMETIME TICKING (60 FPS LOOPS) ---
    let lastTime = performance.now();
    let animationFrameId: number;

    const checkCollision = (tx: number, tz: number) => {
      const radius = playerRef.current.radius;
      // Probe 8 directions surrounding player bounds to prevent clipping corners
      const angles = [0, Math.PI/4, Math.PI/2, Math.PI*3/4, Math.PI, Math.PI*5/4, Math.PI*3/2, Math.PI*7/4];
      
      for (const angle of angles) {
        const px = tx + Math.cos(angle) * radius;
        const pz = tz + Math.sin(angle) * radius;

        // Convert coordinates to grid indices
        const col = Math.round(px / CELL_SIZE);
        const row = Math.round(pz / CELL_SIZE);

        if (row < 0 || row >= MAP_GRID.length || col < 0 || col >= MAP_GRID[0].length) {
          return true; // solid boundary
        }

        const gridVal = MAP_GRID[row][col];
        if (gridVal === 1) {
          return true; // wall collision!
        }
      }
      return false;
    };

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const now = performance.now();
      let dt = (now - lastTime) / 1000.0;
      lastTime = now;

      // Bound delta to prevent extreme clipping when frames drop
      if (dt > 0.1) dt = 0.1;

      const player = playerRef.current;
      const keys = keysRef.current;

      // --- DECAY SCREEN FLASH OVERLAYS ---
      if (flashStatesRef.current.red > 0) {
        flashStatesRef.current.red = Math.max(0.0, flashStatesRef.current.red - dt * 2.5);
        if (redOverlayRef.current) {
          redOverlayRef.current.style.opacity = flashStatesRef.current.red.toString();
        }
      }
      if (flashStatesRef.current.green > 0) {
        flashStatesRef.current.green = Math.max(0.0, flashStatesRef.current.green - dt * 2.5);
        if (greenOverlayRef.current) {
          greenOverlayRef.current.style.opacity = flashStatesRef.current.green.toString();
        }
      }

      // --- RENDER SCREEN WEAPON RECOIL STATES ---
      if (weaponStateRef.current.frame > 0) {
        weaponStateRef.current.timer -= dt;
        if (weaponStateRef.current.timer <= 0) {
          // Move through frames: 1 -> 2 -> 3 -> 0
          if (weaponStateRef.current.frame === 1) {
            weaponStateRef.current.frame = 2; // recoil
            weaponStateRef.current.timer = 0.14;
          } else if (weaponStateRef.current.frame === 2) {
            weaponStateRef.current.frame = 3; // return
            weaponStateRef.current.timer = 0.15;
          } else {
            weaponStateRef.current.frame = 0; // ready
          }
        }
      }

      // Draw the HUD Weapon overlay onto 2D Canvas
      if (canvasHUDRef.current) {
        const hudCtx = canvasHUDRef.current.getContext("2d");
        if (hudCtx) {
          drawShotgunToCanvas(
            hudCtx,
            canvasHUDRef.current.width,
            canvasHUDRef.current.height,
            weaponStateRef.current.frame,
            flashStatesRef.current.red
          );
        }
      }

      if (health > 0 && gameState === "playing") {
        // --- KEYBOARD CAMERA ROTATION SMOOTH (Q/E) ---
        if (keys.q || keys.ArrowLeft) {
          player.yaw += player.rotSpeed * dt;
        }
        if (keys.e || keys.ArrowRight) {
          player.yaw -= player.rotSpeed * dt;
        }

        // --- CALCULATE MOVEMENT FRONT/RIGHT VECTORS ---
        const forwardX = -Math.sin(player.yaw);
        const forwardZ = -Math.cos(player.yaw);
        const rightX = Math.cos(player.yaw);
        const rightZ = -Math.sin(player.yaw);

        let moveX = 0;
        let moveZ = 0;

        if (keys.w || keys.ArrowUp) {
          moveX += forwardX;
          moveZ += forwardZ;
        }
        if (keys.s || keys.ArrowDown) {
          moveX -= forwardX;
          moveZ -= forwardZ;
        }
        if (keys.a) {
          moveX -= rightX;
          moveZ -= rightZ;
        }
        if (keys.d) {
          moveX += rightX;
          moveZ += rightZ;
        }

        // Normalize velocity
        const len = Math.sqrt(moveX * moveX + moveZ * moveZ);
        if (len > 0) {
          moveX /= len;
          moveZ /= len;
        }

        // Proposed displacements
        const nextX = player.x + moveX * player.speed * dt;
        const nextZ = player.z + moveZ * player.speed * dt;

        // Sliding collision resolution: test X and Z independently!
        if (!checkCollision(nextX, player.z)) {
          player.x = nextX;
        }
        if (!checkCollision(player.x, nextZ)) {
          player.z = nextZ;
        }

        // Sync camera position
        camera.position.set(player.x, player.y, player.z);
        camera.rotation.set(0, player.yaw, 0, "YXZ");

        // --- TRIGGER LEVEL CLEAR EXIT SECTION ---
        const cellCol = Math.round(player.x / CELL_SIZE);
        const cellRow = Math.round(player.z / CELL_SIZE);
        if (MAP_GRID[cellRow]?.[cellCol] === 6) {
          setGameState("win");
          retroAudio.playLevelClear();
          document.exitPointerLock();
        }

        // --- TICK FLICKERING ELECTRICAL CORRIDORS LIGHTS ---
        pointsOfLights.forEach((pl) => {
          pl.intensity = 1.0 + Math.random() * 0.8; // jitter intensity
        });

        // --- TICK ITEMS FLOATING & POWERUP COLLECTION ---
        itemsRef.current.forEach((it) => {
          if (it.collected) return;

          // Bobbing float motion
          it.mesh.position.y = it.baseY + Math.sin(now * 0.005) * 0.12;
          it.mesh.quaternion.copy(camera.quaternion); // face camera (billboard)

          // Proximity grab check
          const dx = player.x - it.x;
          const dz = player.z - it.z;
          const dist = Math.sqrt(dx * dx + dz * dz);
          if (dist < 1.4) {
            it.collected = true;
            it.mesh.visible = false;
            retroAudio.playItemPickup();

            // Flash green item-pickup screen tint
            flashStatesRef.current.green = 0.45;

            if (it.type === "health") {
              setHealth((prev) => Math.min(100, prev + 25));
            } else if (it.type === "armor") {
              setArmor((prev) => Math.min(100, prev + 15));
            }
          }
        });

        // --- TICK ENEMY DEMONS AI BEHAVIORS ---
        enemiesRef.current.forEach((e) => {
          if (e.state === "dead") {
            e.mesh.quaternion.copy(camera.quaternion); // dead corpse billboards too
            return;
          }

          // Force sprite face camera (Billboard effect)
          e.mesh.quaternion.copy(camera.quaternion);

          if (e.state === "dying") {
            e.animTimer += dt;
            if (e.animTimer > 0.12) {
              e.animTimer = 0;
              e.deathFrameIndex++;
              if (e.deathFrameIndex === 1) {
                e.mesh.material.map = enemySprites.death1;
              } else if (e.deathFrameIndex === 2) {
                e.mesh.material.map = enemySprites.death2;
              } else if (e.deathFrameIndex === 3) {
                e.mesh.material.map = enemySprites.death3;
              } else {
                e.state = "dead";
                e.mesh.material.map = enemySprites.deadPool;
                // Sink slightly to floor as blood pool
                e.mesh.position.y = 0.15;
                e.mesh.scale.set(3.0, 3.0, 1.0);
              }
            }
            return;
          }

          const dx = player.x - e.x;
          const dz = player.z - e.z;
          const dist = Math.sqrt(dx * dx + dz * dz);

          // Return color to white when hurt state ends
          if (e.state === "hurt") {
            e.hurtTimer -= dt;
            e.mesh.material.color.setHex(0xff3333); // flash dark red
            e.mesh.material.map = enemySprites.hurt;
            if (e.hurtTimer <= 0) {
              e.state = "chase";
              e.mesh.material.color.setHex(0xffffff);
            }
            return;
          }

          // AI Chasing Trigger Range
          if (dist < 22.0) {
            if (e.state === "idle") {
              e.state = "chase";
            }

            if (e.state === "chase") {
              // Rotate texture frame back and forth to simulate walking
              e.animTimer += dt;
              if (e.animTimer > 0.22) {
                e.animTimer = 0.0;
                e.animFrame = e.animFrame === 0 ? 1 : 0;
                e.mesh.material.map = e.animFrame === 0 ? enemySprites.walk1 : enemySprites.walk2;
              }

              // Direct line of sight chaser vector
              const dirX = dx / dist;
              const dirZ = dz / dist;

              // Move towards player XZ
              const nextEnemyX = e.x + dirX * e.speed * dt;
              const nextEnemyZ = e.z + dirZ * e.speed * dt;

              // Check walls collision so imps don't glide through bricks
              const colCol = Math.round(nextEnemyX / CELL_SIZE);
              const colRow = Math.round(nextEnemyZ / CELL_SIZE);
              if (MAP_GRID[colRow]?.[colCol] !== 1) {
                e.x = nextEnemyX;
                e.z = nextEnemyZ;
                e.mesh.position.set(e.x, 1.0, e.z);
              }

              // Melee claw attack range check
              if (dist < 1.6) {
                e.state = "attack";
                e.attackTimer = 0.35; // lock attack animation
                e.mesh.material.map = enemySprites.attack;

                // Deal combat damage to Player!
                retroAudio.playPlayerHurt();
                flashStatesRef.current.red = 0.65; // high flash red damage overlay

                const attackDmg = 16;
                // Armor absorbs 50% damage
                setArmor((arm) => {
                  setHealth((hp) => {
                    const absorbed = arm > 0 ? Math.min(arm, Math.floor(attackDmg * 0.5)) : 0;
                    const damageToHp = attackDmg - absorbed;
                    const finalHp = Math.max(0, hp - damageToHp);

                    if (finalHp <= 0) {
                      setGameState("died");
                      document.exitPointerLock();
                    }
                    return finalHp;
                  });

                  const nextArmor = arm > 0 ? Math.max(0, arm - Math.floor(attackDmg * 0.5)) : 0;
                  return nextArmor;
                });
              }
            }

            if (e.state === "attack") {
              e.attackTimer -= dt;
              if (e.attackTimer <= 0) {
                e.state = "chase";
              }
            }
          } else {
            // Idle state
            e.state = "idle";
            e.mesh.material.map = enemySprites.walk1;
          }
        });
      } else if (health <= 0) {
        // Player died! Slow falling camera effect
        player.y = Math.max(0.4, player.y - dt * 2.5); // collapse downwards
        camera.position.set(player.x, player.y, player.z);
        camera.rotation.x = Math.min(Math.PI / 4, camera.rotation.x + dt * 1.5); // tilt camera up/down
      }

      // --- TICK EXPLOSIONS PARTICLE ENGINES ---
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.mesh.position.addScaledVector(p.velocity, dt);
        p.velocity.y -= 9.8 * dt; // gravity deceleration

        p.life -= p.decay * dt;
        if (p.life <= 0) {
          scene.remove(p.mesh);
          p.mesh.geometry.dispose();
          if (Array.isArray(p.mesh.material)) {
            p.mesh.material.forEach((m) => m.dispose());
          } else {
            p.mesh.material.dispose();
          }
          particlesRef.current.splice(i, 1);
        } else {
          // Fade mesh opacity
          if (Array.isArray(p.mesh.material)) {
            p.mesh.material.forEach((m) => {
              m.transparent = true;
              m.opacity = p.life;
            });
          } else {
            const mat = p.mesh.material as THREE.MeshBasicMaterial;
            mat.transparent = true;
            mat.opacity = p.life;
          }
        }
      }

      // Render actual 3D scene
      renderer.render(scene, camera);
    };

    animate();

    // --- 9. WINDOW RESIZE INTEGRATOR ---
    const handleResize = () => {
      if (!canvas3DRef.current) return;
      const w = canvas3DRef.current.clientWidth;
      const h = canvas3DRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    // --- 10. CLEANUP MOUNTED ASSETS ---
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("resize", fitHUDCanvas);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("pointerlockchange", handlePointerLockChange);
      containerRef.current?.removeEventListener("mousedown", handleMouseClick);

      // Dispose 3D Scene assets completely
      scene.clear();
      renderer.dispose();
      wallTexture.dispose();
      floorTexture.dispose();
      ceilingTexture.dispose();
      exitTexture.dispose();

      Object.values(enemySprites).forEach((tex) => tex.dispose());
      Object.values(itemSprites).forEach((tex) => tex.dispose());
    };
  }, [gameState]);

  const killPercentage = totalEnemies > 0 ? Math.round((killsCount / totalEnemies) * 100) : 100;

  return (
    <div
      id="retro-fps-root"
      ref={containerRef}
      className="relative w-screen h-screen overflow-hidden bg-black select-none font-retro text-white flex flex-col items-center justify-between"
    >
      {/* 3D WEBGL GAME VIEWPORT */}
      {gameState !== "splash" && (
        <canvas
          id="webgl-canvas"
          ref={canvas3DRef}
          className="absolute inset-0 w-full h-full cursor-crosshair z-0"
        />
      )}

      {/* SOLID LIQUID DAMAGE/ITEM PICKUP FULLSCREEN FLASH OVERLAYS */}
      <div
        id="red-flash-overlay"
        ref={redOverlayRef}
        className="absolute inset-0 bg-red-600 opacity-0 pointer-events-none transition-opacity duration-75 z-10"
      />
      <div
        id="green-flash-overlay"
        ref={greenOverlayRef}
        className="absolute inset-0 bg-emerald-500 opacity-0 pointer-events-none transition-opacity duration-75 z-10"
      />

      {/* DOUBLE-BARREL SHOTGUN SCREEN-SPACE HUD HUD_LAYER */}
      {gameState === "playing" && (
        <canvas
          id="hud-shotgun-canvas"
          ref={canvasHUDRef}
          className="absolute bottom-[64px] left-1/2 -translate-x-1/2 w-[320px] h-[240px] md:w-[480px] md:h-[360px] image-render-pixelated pointer-events-none z-20"
        />
      )}

      {/* RETRO CORNCROS HAIR RETICLE */}
      {gameState === "playing" && (
        <div id="aim-reticle" className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-20 opacity-60">
          <Crosshair className="w-6 h-6 text-red-500 stroke-[3]" />
        </div>
      )}

      {/* --- HUD CONTROL HELPER WARNING IF MOUSE LOOK UNLOCKED --- */}
      {gameState === "playing" && !isPointerLocked && (
        <div
          id="pointer-lock-alert"
          className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-black/80 border-2 border-red-600 text-red-500 px-6 py-4 rounded text-center text-xs md:text-sm max-w-md shadow-2xl z-40 animate-pulse"
        >
          <HelpCircle className="w-8 h-8 mx-auto mb-2 text-red-500" />
          <p className="mb-2 uppercase tracking-wider font-bold">Mouse Look Disabled</p>
          <p className="font-mono text-zinc-400 leading-relaxed text-[10px]">
            Click anywhere on the viewport to lock mouse cursor rotation! Use W/A/S/D to move, Q/E to turn, and Left Click/Space to fire.
          </p>
        </div>
      )}

      {/* ==================== SCREEN 1: SPLASH SCREEN ==================== */}
      {gameState === "splash" && (
        <div
          id="splash-screen"
          className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950 p-6 text-center z-50 overflow-y-auto"
        >
          {/* Decorative retro layout stripes */}
          <div className="absolute inset-x-0 top-0 h-4 bg-red-800" />
          <div className="absolute inset-x-0 bottom-0 h-4 bg-red-800" />

          {/* Glowing title logo */}
          <div className="relative mb-6">
            <h1 className="text-4xl md:text-6xl font-black text-red-600 tracking-wider filter drop-shadow-[0_5px_5px_rgba(0,0,0,0.8)] shadow-red-500 uppercase">
              RETRO 3D FPS
            </h1>
            <div className="text-[10px] md:text-xs text-zinc-500 mt-2 uppercase font-mono tracking-widest animate-pulse-fast">
              Powered by ThreeJS & WebGL
            </div>
          </div>

          <div className="border-2 border-zinc-800 bg-zinc-900/60 p-6 rounded max-w-xl text-left font-mono text-[11px] md:text-xs leading-relaxed text-zinc-400 mb-8 space-y-4 shadow-xl">
            <div className="flex items-center gap-2 border-b border-zinc-800 pb-2 text-red-500 font-retro font-bold">
              <Swords className="w-4 h-4" />
              <span>MISSION BRIEFING</span>
            </div>
            <p>
              Soldier, you are trapped in a high-security military storage dungeon overrun by spiky demonic imps. Your only way out is a glowing red <span className="text-red-500 font-bold">EXIT Doorway</span> deep within the concrete ruins.
            </p>
            <p>
              Equip your <span className="text-amber-500 font-bold">Double-Barrel Shotgun</span>, clear out the base, and escape alive!
            </p>

            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-zinc-800">
              <div>
                <span className="text-white font-retro font-semibold block mb-1">MOVEMENT:</span>
                <span className="text-zinc-400 block">• W/S/A/D to Move & Strafe</span>
                <span className="text-zinc-400 block">• Q/E keys to Turn smoothly</span>
                <span className="text-zinc-400 block">• Arrows are fully supported</span>
              </div>
              <div>
                <span className="text-white font-retro font-semibold block mb-1">COMBAT & ACTIONS:</span>
                <span className="text-zinc-400 block">• LEFT CLICK or SPACE to Fire</span>
                <span className="text-zinc-400 block">• Move Mouse to look around</span>
                <span className="text-zinc-400 block">• R to respawn / restart</span>
              </div>
            </div>
          </div>

          <button
            id="start-game-btn"
            onClick={handleStartGame}
            className="flex items-center gap-3 px-8 py-4 bg-red-700 hover:bg-red-600 active:bg-red-800 text-white font-retro text-sm uppercase tracking-widest border-b-4 border-red-900 hover:border-red-700 active:border-b-0 rounded cursor-pointer transform hover:scale-105 transition-all shadow-lg shadow-red-900/40"
          >
            <Play className="w-5 h-5 fill-white" />
            <span>ENTER THE MAZE</span>
          </button>
        </div>
      )}

      {/* ==================== SCREEN 2: GAME OVER SCREEN ==================== */}
      {gameState === "died" && (
        <div
          id="death-screen"
          className="absolute inset-0 flex flex-col items-center justify-center bg-red-950/90 p-6 text-center z-50"
        >
          <div className="border-4 border-red-600 bg-black/90 p-8 rounded shadow-2xl max-w-md relative animate-pulse-fast">
            <h2 className="text-3xl md:text-4xl font-extrabold text-red-600 uppercase tracking-widest mb-4">
              YOU DIED!
            </h2>
            <p className="font-mono text-xs text-zinc-400 leading-relaxed mb-6">
              The spiky demonic imps ripped your armor and depleted your health. Your vision fades to red...
            </p>

            <div className="flex justify-around bg-zinc-950 border border-zinc-800 py-3 px-4 rounded font-mono text-xs text-zinc-500 mb-6">
              <div>
                <span className="block text-zinc-500 font-bold">KILLS:</span>
                <span className="text-red-500 font-retro text-sm font-black">{killsCount}</span>
              </div>
              <div>
                <span className="block text-zinc-500 font-bold">COMPLETION:</span>
                <span className="text-red-500 font-retro text-sm font-black">{killPercentage}%</span>
              </div>
            </div>

            <button
              id="respawn-death-btn"
              onClick={resetGame}
              className="flex items-center gap-2 mx-auto px-6 py-3 bg-red-600 hover:bg-red-500 active:bg-red-700 text-white font-retro text-xs uppercase border-b-4 border-red-900 rounded cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>RESPAWN (R)</span>
            </button>
          </div>
        </div>
      )}

      {/* ==================== SCREEN 3: LEVEL CLEAR / WIN SCREEN ==================== */}
      {gameState === "win" && (
        <div
          id="victory-screen"
          className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950/95 p-6 text-center z-50"
        >
          {/* Glittering confetti overlay */}
          <div className="border-4 border-emerald-500 bg-black/90 p-8 rounded shadow-2xl max-w-md relative animate-bounce">
            <Award className="w-16 h-16 mx-auto mb-4 text-emerald-500 animate-spin" />
            <h2 className="text-3xl font-black text-emerald-500 uppercase tracking-widest mb-2">
              LEVEL CLEAR
            </h2>
            <p className="font-mono text-zinc-400 text-xs mb-6 leading-relaxed">
              Incredible work, Soldier! You successfully navigated the concrete ruins, found the Exit portal, and escaped the imp storage vaults!
            </p>

            <div className="bg-zinc-900 border border-zinc-800 p-4 rounded mb-6 font-mono text-xs">
              <div className="flex justify-between mb-2">
                <span className="text-zinc-500">DEMONS ELIMINATED:</span>
                <span className="text-emerald-500 font-bold">{killsCount} / {totalEnemies}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">TOTAL KILLS RATIO:</span>
                <span className="text-emerald-500 font-bold">{killPercentage}%</span>
              </div>
            </div>

            <button
              id="replay-win-btn"
              onClick={resetGame}
              className="flex items-center gap-2 mx-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-retro text-xs uppercase border-b-4 border-emerald-900 rounded cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>ENTER AGAIN</span>
            </button>
          </div>
        </div>
      )}

      {/* ==================== SCREEN SPACED HUD STATUS BOARD (BOTTOM BAR) ==================== */}
      {gameState === "playing" && (
        <div
          id="hud-bottom-bar"
          className="w-full h-16 md:h-20 bg-[#1c1c1f] border-t-4 border-[#2d2d34] flex items-center justify-between px-3 md:px-8 z-30 select-none shadow-[0_-8px_20px_rgba(0,0,0,0.5)] font-retro"
        >
          {/* HEALTH ELEMENT */}
          <div className="flex items-center gap-2 md:gap-4 bg-[#0a0a0c] border-2 border-zinc-800 px-3 py-1 md:py-2 rounded max-w-[120px] md:max-w-none flex-1 justify-center">
            <Heart className="w-5 h-5 text-red-600 fill-red-600 animate-pulse" />
            <div className="text-left">
              <span className="block text-[6px] md:text-[8px] text-zinc-500 uppercase leading-none font-bold">HEALTH</span>
              <span className={`text-xs md:text-sm font-black tracking-wide ${health < 30 ? "text-red-500 animate-pulse" : "text-red-600"}`}>
                {health}%
              </span>
            </div>
          </div>

          {/* ARMOR ELEMENT */}
          <div className="flex items-center gap-2 md:gap-4 bg-[#0a0a0c] border-2 border-zinc-800 px-3 py-1 md:py-2 rounded max-w-[120px] md:max-w-none flex-1 justify-center mx-2 md:mx-4">
            <Shield className="w-5 h-5 text-blue-600 fill-blue-600" />
            <div className="text-left">
              <span className="block text-[6px] md:text-[8px] text-zinc-500 uppercase leading-none font-bold">ARMOR</span>
              <span className="text-xs md:text-sm text-blue-600 font-black tracking-wide">
                {armor}%
              </span>
            </div>
          </div>

          {/* AMMO ELEMENT */}
          <div className="hidden sm:flex items-center gap-2 md:gap-4 bg-[#0a0a0c] border-2 border-zinc-800 px-3 py-1 md:py-2 rounded flex-1 justify-center mr-2 md:mr-4">
            <div className="text-center">
              <span className="block text-[6px] md:text-[8px] text-zinc-500 uppercase leading-none font-bold">AMMO</span>
              <span className="text-xs md:text-sm text-amber-500 font-black tracking-wide">
                12 / ∞
              </span>
            </div>
          </div>

          {/* DEMONS ELIMINATED STATUS */}
          <div className="flex items-center gap-2 md:gap-4 bg-[#0a0a0c] border-2 border-zinc-800 px-3 py-1 md:py-2 rounded flex-1 justify-center">
            <div className="text-right">
              <span className="block text-[6px] md:text-[8px] text-zinc-500 uppercase leading-none font-bold">DEMONS REMAINING</span>
              <span className="text-xs md:text-sm text-rose-500 font-black tracking-wide block">
                {demonsRemaining} / {totalEnemies}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
