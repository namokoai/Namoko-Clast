import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Sky } from "three/addons/objects/Sky.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function randomGenerator(seed = 1487) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function makeBox(geometry, material, parent, position, scale, options = {}) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  if (options.rotationY) mesh.rotation.y = options.rotationY;
  if (options.name) mesh.name = options.name;
  parent.add(mesh);
  return mesh;
}

function createParkedVehicle(scene, x, z, color, rotation = 0) {
  const group = new THREE.Group();
  const bodyMaterial = new THREE.MeshPhysicalMaterial({
    color, metalness: 0.28, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.22
  });
  const glassMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x263b47, metalness: 0.22, roughness: 0.16, clearcoat: 0.9
  });
  const lampMaterial = new THREE.MeshStandardMaterial({ color: 0xffe4bf, emissive: 0xe6b878, emissiveIntensity: 0.18 });
  const rearLampMaterial = new THREE.MeshStandardMaterial({ color: 0x8c3730, roughness: 0.4 });

  const body = new THREE.Mesh(new RoundedBoxGeometry(2.02, 0.78, 4.45, 5, 0.22), bodyMaterial);
  body.position.y = 0.72;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const cabin = new THREE.Mesh(new RoundedBoxGeometry(1.68, 0.76, 2.18, 5, 0.22), bodyMaterial);
  cabin.position.set(0, 1.32, -0.22);
  cabin.castShadow = true;
  group.add(cabin);

  const windscreen = new THREE.Mesh(new RoundedBoxGeometry(1.46, 0.55, 0.08, 3, 0.06), glassMaterial);
  windscreen.position.set(0, 1.35, 0.92);
  windscreen.rotation.x = -0.17;
  group.add(windscreen);
  const rearGlass = new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.48, 0.08, 3, 0.06), glassMaterial);
  rearGlass.position.set(0, 1.34, -1.34);
  rearGlass.rotation.x = 0.16;
  group.add(rearGlass);

  const wheelGeometry = new THREE.CylinderGeometry(0.34, 0.34, 0.22, 20);
  const wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x171a1b, roughness: 0.88 });
  const hubMaterial = new THREE.MeshStandardMaterial({ color: 0xb7b5ad, metalness: 0.82, roughness: 0.32 });
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(side * 0.98, 0.39, end * 1.42);
      wheel.castShadow = true;
      group.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.235, 16), hubMaterial);
      hub.rotation.z = Math.PI / 2;
      hub.position.copy(wheel.position);
      hub.position.x += side * 0.02;
      group.add(hub);
    }
  }
  for (const side of [-1, 1]) {
    const headlamp = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.16, 0.07, 3, 0.04), lampMaterial);
    headlamp.position.set(side * 0.63, 0.83, 2.23);
    group.add(headlamp);
    const tailLamp = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.14, 0.07, 3, 0.04), rearLampMaterial);
    tailLamp.position.set(side * 0.65, 0.82, -2.23);
    group.add(tailLamp);
    const mirror = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.14, 0.32, 3, 0.04), bodyMaterial);
    mirror.position.set(side * 0.94, 1.3, 0.62);
    group.add(mirror);
  }

  group.position.set(x, 0, z);
  group.rotation.y = rotation;
  group.traverse((node) => {
    if (node.isMesh) node.castShadow = true;
  });
  scene.add(group);
  return group;
}

function addStreetFurniture(scene, shared) {
  const { poleMaterial, lampMaterial } = shared;
  for (let lane = -180; lane <= 180; lane += 30) {
    for (const side of [-1, 1]) {
      const x = lane;
      const z = side * 8.8;
      const pole = makeBox(new THREE.BoxGeometry(0.16, 6, 0.16), poleMaterial, scene, [x, 3, z], [1, 1, 1]);
      const arm = makeBox(new THREE.BoxGeometry(1.2, 0.13, 0.13), poleMaterial, scene, [x + 0.48, 5.7, z], [1, 1, 1]);
      const lamp = makeBox(new THREE.BoxGeometry(0.42, 0.16, 0.3), lampMaterial, scene, [x + 0.95, 5.62, z], [1, 1, 1]);
      pole.userData.static = true;
      arm.userData.static = true;
      lamp.userData.static = true;
    }
  }
}

function createFacadeMaterial(baseColor, style, random) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext("2d");
  const rgb = new THREE.Color(baseColor);
  const hex = (color) => `#${color.getHexString()}`;
  context.fillStyle = hex(rgb);
  context.fillRect(0, 0, 512, 512);

  if (style === "brick") {
    const mortar = "#d0c2ae";
    const brickHeight = 24;
    for (let row = 0; row < 22; row++) {
      const offset = row % 2 ? -32 : 0;
      for (let x = offset; x < 560; x += 64) {
        const variation = 0.88 + random() * 0.22;
        const brickColor = rgb.clone().multiplyScalar(variation);
        context.fillStyle = hex(brickColor);
        context.fillRect(x + 1, row * brickHeight + 1, 62, brickHeight - 2);
        context.fillStyle = "rgba(255,238,216,.08)";
        context.fillRect(x + 2, row * brickHeight + 2, 60, 2);
      }
    }
    context.strokeStyle = mortar;
    context.lineWidth = 2;
    for (let row = 0; row <= 22; row++) {
      context.beginPath(); context.moveTo(0, row * brickHeight); context.lineTo(512, row * brickHeight); context.stroke();
    }
    for (let row = 0; row < 22; row++) {
      const offset = row % 2 ? 32 : 0;
      for (let x = offset; x < 560; x += 64) {
        context.beginPath(); context.moveTo(x, row * brickHeight); context.lineTo(x, (row + 1) * brickHeight); context.stroke();
      }
    }
  } else if (style === "stone") {
    for (let row = 0; row < 8; row++) {
      const height = 64;
      let x = row % 2 ? -48 : 0;
      while (x < 560) {
        const width = 80 + Math.floor(random() * 54);
        const shade = 0.92 + random() * 0.16;
        context.fillStyle = hex(rgb.clone().multiplyScalar(shade));
        context.fillRect(x + 2, row * height + 2, width - 4, height - 4);
        x += width;
      }
    }
    context.strokeStyle = "rgba(91,78,63,.34)";
    context.lineWidth = 3;
    for (let row = 0; row <= 8; row++) {
      context.beginPath(); context.moveTo(0, row * 64); context.lineTo(512, row * 64); context.stroke();
    }
  }

  for (let i = 0; i < 9000; i++) {
    const shade = random() > 0.5 ? 255 : 20;
    context.fillStyle = `rgba(${shade},${shade},${shade},${random() * 0.035})`;
    context.fillRect(random() * 512, random() * 512, 1.5, 1.5);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.anisotropy = 4;
  return new THREE.MeshStandardMaterial({
    map: texture,
    bumpMap: texture,
    bumpScale: style === "brick" ? 0.055 : 0.025,
    roughness: 0.9,
    metalness: 0.02
  });
}

function createRoofMaterial(baseColor, random) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  context.fillStyle = baseColor;
  context.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 16; row++) {
    const offset = row % 2 ? -16 : 0;
    for (let x = offset; x < 272; x += 32) {
      const light = random() > 0.5 ? 12 : -10;
      context.fillStyle = `rgba(${light > 0 ? 255 : 0},${light > 0 ? 255 : 0},${light > 0 ? 255 : 0},.08)`;
      context.fillRect(x + 1, row * 16 + 1, 30, 14);
      context.strokeStyle = "rgba(31,35,34,.28)";
      context.lineWidth = 1;
      context.strokeRect(x + 1, row * 16 + 1, 30, 14);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: texture, bumpMap: texture, bumpScale: 0.035, roughness: 0.94 });
}

function createBuildingDistrict(scene, random, lowPower = false) {
  const facadeMaterials = [
    createFacadeMaterial(0xa86550, "brick", random),
    createFacadeMaterial(0xd8cbb7, "stone", random),
    createFacadeMaterial(0xcdbb9f, "plaster", random),
    createFacadeMaterial(0xb5bba5, "plaster", random),
    createFacadeMaterial(0xa9a79d, "stone", random)
  ];
  const roofMaterials = [
    createRoofMaterial("#655c50", random),
    createRoofMaterial("#75594f", random),
    createRoofMaterial("#58605e", random)
  ];
  const windowGeometry = new THREE.BoxGeometry(1, 1, 1);
  const windowFrameMaterial = new THREE.MeshStandardMaterial({ color: 0x594638, roughness: 0.78 });
  const windowMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x64777a,
    emissive: 0x252a26,
    emissiveIntensity: 0.08,
    metalness: 0.14,
    roughness: 0.24,
    clearcoat: 0.35
  });
  const maxWindows = lowPower ? 5500 : 15000;
  const windowFrameInstances = new THREE.InstancedMesh(windowGeometry, windowFrameMaterial, maxWindows);
  const windowInstances = new THREE.InstancedMesh(windowGeometry, windowMaterial, maxWindows);
  windowInstances.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  const dummy = new THREE.Object3D();
  let windowCount = 0;
  const buildingMeshes = [];
  const landmarks = [
    { title: "The Studio", description: "A space for selected creative work and experiments.", x: 21, z: 21 },
    { title: "The Archive", description: "A place for notes, ideas, and things worth keeping.", x: -21, z: 21 },
    { title: "The Exchange", description: "A starting point for questions and conversations.", x: 21, z: -21 }
  ];

  const districtMin = lowPower ? -4 : -5;
  const districtMax = lowPower ? 3 : 4;
  for (let gx = districtMin; gx <= districtMax; gx++) {
    for (let gz = districtMin; gz <= districtMax; gz++) {
      // Buildings sit in the middle of each block, not on top of the roads.
      const centerX = gx * 42 + 21 + (random() - 0.5) * 2;
      const centerZ = gz * 42 + 21 + (random() - 0.5) * 2;
      const buildingTotal = lowPower ? 1 + Math.floor(random() * 2) : 2 + Math.floor(random() * 3);
      for (let b = 0; b < buildingTotal; b++) {
        const width = 8 + random() * 8;
        const depth = 8 + random() * 7;
        const height = 8.5 + random() * (lowPower ? 10 : 16);
        const bx = centerX + (random() - 0.5) * 8;
        const bz = centerZ + (random() - 0.5) * 8;
        const facadeMaterial = facadeMaterials[Math.floor(random() * facadeMaterials.length)];
        const building = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), facadeMaterial);
        building.castShadow = true;
        building.receiveShadow = true;
        building.position.set(bx, height / 2, bz);
        building.userData.landmark = landmarks.find((point) => Math.hypot(point.x - bx, point.z - bz) < 12) || {
          title: "City district",
          description: "An interactive building in the portfolio city."
        };
        building.userData.isBuilding = true;
        scene.add(building);
        buildingMeshes.push(building);

        // Ground-floor shopfronts: recessed glazing, timber frames, signage and fabric awnings.
        // These give the street a recognizable small-town main-street silhouette.
        const frontZ = bz + depth / 2 + 0.09;
        const shopGlass = new THREE.MeshStandardMaterial({ color: 0x263b3c, metalness: 0.24, roughness: 0.22, emissive: 0x152321, emissiveIntensity: 0.12 });
        const shopTrim = new THREE.MeshStandardMaterial({ color: 0xeee0c8, roughness: 0.76 });
        const shopWood = new THREE.MeshStandardMaterial({ color: 0x765c43, roughness: 0.82 });
        const awningMaterial = new THREE.MeshStandardMaterial({
          color: [0x9b5946, 0x6f8068, 0xc2a77d, 0x8a7762][Math.floor(random() * 4)],
          roughness: 0.88
        });
        const shopCount = Math.max(1, Math.min(3, Math.floor(width / 3.2)));
        const shopWidth = (width - 0.8) / shopCount;
        for (let shop = 0; shop < shopCount; shop++) {
          const sx = bx - width / 2 + 0.4 + shopWidth * (shop + 0.5);
          const isDoor = shop === Math.floor(shopCount / 2);
          const glass = new THREE.Mesh(
            new THREE.BoxGeometry(shopWidth * (isDoor ? 0.48 : 0.78), isDoor ? 2.15 : 2.05, 0.12),
            isDoor ? shopWood : shopGlass
          );
          glass.position.set(sx, 1.25, frontZ);
          scene.add(glass);
          const header = new THREE.Mesh(new THREE.BoxGeometry(shopWidth * 0.94, 0.42, 0.2), shopTrim);
          header.position.set(sx, 2.55, frontZ + 0.05);
          scene.add(header);
          if (height > 13 && random() > 0.22) {
            const awning = new THREE.Mesh(new THREE.BoxGeometry(shopWidth * 0.98, 0.16, 1.05), awningMaterial);
            awning.position.set(sx, 3.02, frontZ + 0.48);
            awning.rotation.x = -0.08;
            scene.add(awning);
          }
        }
        const fascia = new THREE.Mesh(new THREE.BoxGeometry(width * 0.94, 0.32, 0.22), shopWood);
        fascia.position.set(bx, 3.38, frontZ + 0.04);
        scene.add(fascia);

        // Pitched tiled roofs and end gables give the blocks a lived-in small-town silhouette.
        const roofMaterial = roofMaterials[Math.floor(random() * roofMaterials.length)];
        const roofRise = clamp(depth * 0.24, 1.8, 3.4);
        const roofLength = Math.hypot(depth / 2, roofRise);
        const roofAngle = Math.atan2(roofRise, depth / 2);
        const frontRoof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.35, 0.22, roofLength), roofMaterial);
        frontRoof.castShadow = true;
        frontRoof.receiveShadow = true;
        frontRoof.position.set(bx, height + roofRise / 2, bz + depth / 4);
        frontRoof.rotation.x = roofAngle;
        scene.add(frontRoof);
        const rearRoof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.35, 0.22, roofLength), roofMaterial);
        rearRoof.castShadow = true;
        rearRoof.receiveShadow = true;
        rearRoof.position.set(bx, height + roofRise / 2, bz - depth / 4);
        rearRoof.rotation.x = -roofAngle;
        scene.add(rearRoof);
        const ridge = new THREE.Mesh(new THREE.BoxGeometry(width + 0.42, 0.28, 0.28), roofMaterial);
        ridge.position.set(bx, height + roofRise, bz);
        scene.add(ridge);

        const gableGeometry = new THREE.BufferGeometry();
        gableGeometry.setAttribute("position", new THREE.Float32BufferAttribute([
          bx - width / 2, height, bz + depth / 2 + 0.025,
          bx + width / 2, height, bz + depth / 2 + 0.025,
          bx, height + roofRise, bz + depth / 2 + 0.025,
          bx - width / 2, height, bz - depth / 2 - 0.025,
          bx, height + roofRise, bz - depth / 2 - 0.025,
          bx + width / 2, height, bz - depth / 2 - 0.025
        ], 3));
        gableGeometry.setIndex([0, 2, 1, 3, 4, 5]);
        gableGeometry.computeVertexNormals();
        const gable = new THREE.Mesh(gableGeometry, new THREE.MeshStandardMaterial({
          color: facadeMaterial.color || 0xd0c0a4,
          map: facadeMaterial.map || null,
          roughness: 0.9,
          side: THREE.DoubleSide
        }));
        scene.add(gable);

        // Stone cornices and corner pilasters catch the low afternoon sun.
        const trimMaterial = new THREE.MeshStandardMaterial({
          color: [0xe6d8c1, 0xd5c4a9, 0xb7a58c][Math.floor(random() * 3)],
          roughness: 0.84
        });
        for (const cornerX of [-1, 1]) {
          for (const cornerZ of [-1, 1]) {
            const pilaster = new THREE.Mesh(
              new THREE.BoxGeometry(0.24, height - 0.6, 0.24),
              trimMaterial
            );
            pilaster.position.set(
              bx + cornerX * (width / 2 - 0.18),
              height / 2,
              bz + cornerZ * (depth / 2 - 0.18)
            );
            pilaster.castShadow = true;
            scene.add(pilaster);
          }
        }
        const cornice = new THREE.Mesh(
          new THREE.BoxGeometry(width + 0.56, 0.28, depth + 0.56),
          trimMaterial
        );
        cornice.position.set(bx, height - 0.25, bz);
        cornice.castShadow = true;
        scene.add(cornice);

        if (height > 14 && random() > 0.48) {
          const balconyMaterial = new THREE.MeshStandardMaterial({
            color: 0x554d44, metalness: 0.42, roughness: 0.58
          });
          const balcony = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 0.82), trimMaterial);
          balcony.position.set(bx, 5.2, frontZ + 0.42);
          balcony.castShadow = true;
          scene.add(balcony);
          for (const railX of [-1.3, 0, 1.3]) {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.72, 0.07), balconyMaterial);
            post.position.set(bx + railX, 5.63, frontZ + 0.77);
            scene.add(post);
          }
          const rail = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.07, 0.07), balconyMaterial);
          rail.position.set(bx, 5.94, frontZ + 0.77);
          scene.add(rail);
        }

        if (random() > 0.62) {
          const chimney = new THREE.Mesh(
            new THREE.BoxGeometry(0.72, 1.8 + random(), 0.72),
            new THREE.MeshStandardMaterial({ color: 0x8d7463, roughness: 0.92 })
          );
          chimney.position.set(bx + width * 0.22, height + roofRise + 0.65, bz - depth * 0.18);
          scene.add(chimney);
        }

        const columnsX = clamp(Math.floor(width / 2.25), 2, 6);
        const columnsZ = clamp(Math.floor(depth / 2.25), 2, 6);
        const floors = clamp(Math.floor(height / 2.9), 3, lowPower ? 9 : 17);
        const sideOffsets = [
          { x: 0, z: depth / 2 + 0.035, rotation: 0, columns: columnsX },
          { x: 0, z: -depth / 2 - 0.035, rotation: Math.PI, columns: columnsX },
          { x: width / 2 + 0.035, z: 0, rotation: Math.PI / 2, columns: columnsZ },
          { x: -width / 2 - 0.035, z: 0, rotation: -Math.PI / 2, columns: columnsZ }
        ];
        for (const side of sideOffsets) {
          for (let floor = 1; floor <= floors; floor++) {
            for (let col = 0; col < side.columns; col++) {
              if (windowCount >= maxWindows || random() < (lowPower ? 0.22 : 0.13)) continue;
              const along = (col - (side.columns - 1) / 2) * (side.columns > 4 ? 2 : 2.3);
              dummy.position.set(
                bx + side.x + (Math.abs(side.x) > 0 ? 0 : along),
                floor * 2.45,
                bz + side.z + (Math.abs(side.z) > 0 ? 0 : along)
              );
              dummy.rotation.set(0, side.rotation, 0);
              dummy.scale.set(1.18, 1.52, 0.15);
              dummy.updateMatrix();
              windowFrameInstances.setMatrixAt(windowCount, dummy.matrix);

              dummy.position.x += side.x * 0.085;
              dummy.position.z += side.z * 0.085;
              dummy.scale.set(0.88, 1.2, 0.07);
              dummy.updateMatrix();
              windowInstances.setMatrixAt(windowCount++, dummy.matrix);
            }
          }
        }
      }
    }
  }
  windowFrameInstances.count = windowCount;
  windowInstances.count = windowCount;
  scene.add(windowFrameInstances, windowInstances);
  return buildingMeshes;
}

function createRoadNetwork(scene) {
  const asphalt = new THREE.MeshStandardMaterial({ color: 0x4a4841, roughness: 0.96, metalness: 0.02 });
  const sidewalk = new THREE.MeshStandardMaterial({ color: 0xb0a797, roughness: 0.92 });
  const lanePaint = new THREE.MeshStandardMaterial({ color: 0xe5d6b8, roughness: 0.84 });
  // A subtle procedural asphalt grain keeps the road from reading as a flat vector strip.
  const asphaltCanvas = document.createElement("canvas");
  asphaltCanvas.width = asphaltCanvas.height = 512;
  const asphaltContext = asphaltCanvas.getContext("2d");
  asphaltContext.fillStyle = "#4a4841";
  asphaltContext.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 16000; i++) {
    const shade = 55 + Math.floor(Math.random() * 45);
    asphaltContext.fillStyle = `rgba(${shade},${shade},${shade - 4},${Math.random() * 0.12})`;
    const size = Math.random() * 2 + 0.4;
    asphaltContext.fillRect(Math.random() * 256, Math.random() * 256, size, size);
  }
  const asphaltTexture = new THREE.CanvasTexture(asphaltCanvas);
  asphaltTexture.wrapS = asphaltTexture.wrapT = THREE.RepeatWrapping;
  asphaltTexture.repeat.set(8, 2);
  asphaltTexture.colorSpace = THREE.SRGBColorSpace;
  asphalt.map = asphaltTexture;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(460, 460), new THREE.MeshStandardMaterial({
    color: 0xb8ad9b, roughness: 1
  }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.18;
  ground.receiveShadow = true;
  scene.add(ground);

  // Instancing keeps hundreds of lane dashes to just two draw calls.
  const lineCount = 11;
  const dashCount = 37;
  const dashX = new THREE.InstancedMesh(new THREE.BoxGeometry(4.8, 0.025, 0.12), lanePaint, lineCount * dashCount);
  const dashZ = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.025, 4.8), lanePaint, lineCount * dashCount);
  dashX.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  dashZ.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  const marker = new THREE.Object3D();
  let indexX = 0;
  let indexZ = 0;

  for (let lane = -210; lane <= 210; lane += 42) {
    const roadX = new THREE.Mesh(new THREE.PlaneGeometry(460, 13), asphalt);
    roadX.rotation.x = -Math.PI / 2;
    roadX.position.set(0, -0.08, lane);
    roadX.receiveShadow = true;
    scene.add(roadX);

    const roadZ = new THREE.Mesh(new THREE.PlaneGeometry(13, 460), asphalt);
    roadZ.rotation.x = -Math.PI / 2;
    roadZ.position.set(lane, -0.075, 0);
    roadZ.receiveShadow = true;
    scene.add(roadZ);

    for (const side of [-1, 1]) {
      const pavementX = new THREE.Mesh(new THREE.PlaneGeometry(460, 2.2), sidewalk);
      pavementX.rotation.x = -Math.PI / 2;
      pavementX.position.set(0, -0.01, lane + side * 7.75);
      pavementX.receiveShadow = true;
      scene.add(pavementX);

      const pavementZ = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 460), sidewalk);
      pavementZ.rotation.x = -Math.PI / 2;
      pavementZ.position.set(lane + side * 7.75, -0.005, 0);
      pavementZ.receiveShadow = true;
      scene.add(pavementZ);
    }

    for (let dash = -216; dash <= 216; dash += 12) {
      marker.position.set(dash, -0.035, lane);
      marker.rotation.set(0, 0, 0);
      marker.updateMatrix();
      dashX.setMatrixAt(indexX++, marker.matrix);

      marker.position.set(lane, -0.03, dash);
      marker.rotation.set(0, 0, 0);
      marker.updateMatrix();
      dashZ.setMatrixAt(indexZ++, marker.matrix);
    }
  }

  dashX.count = indexX;
  dashZ.count = indexZ;
  scene.add(dashX, dashZ);

  // Raised curb edges and a pedestrian crossing at the central main-street junction.
  const curbMaterial = new THREE.MeshStandardMaterial({ color: 0xd0c4b0, roughness: 0.9 });
  for (const lane of [-210, -168, -126, -84, -42, 0, 42, 84, 126, 168, 210]) {
    for (const side of [-1, 1]) {
      const curbX = new THREE.Mesh(new THREE.BoxGeometry(460, 0.22, 0.22), curbMaterial);
      curbX.position.set(0, 0.02, lane + side * 6.62);
      scene.add(curbX);
      const curbZ = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 460), curbMaterial);
      curbZ.position.set(lane + side * 6.62, 0.02, 0);
      scene.add(curbZ);
    }
  }
  const crossingMaterial = new THREE.MeshStandardMaterial({ color: 0xf0e8d8, roughness: 0.9 });
  for (let stripe = 0; stripe < 9; stripe++) {
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.035, 4.2), crossingMaterial);
    mark.position.set(-5.1 + stripe * 1.28, -0.025, 8.4);
    scene.add(mark);
  }
}
function addStreetTrees(scene, random, lowPower = false) {
  const count = lowPower ? 28 : 56;
  const trunkGeometry = new THREE.CylinderGeometry(0.16, 0.24, 2.8, 6);
  const crownGeometry = new THREE.SphereGeometry(1, 12, 9);
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x76614c, roughness: 0.94 });
  const crownMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
  const trunks = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, count);
  const crowns = new THREE.InstancedMesh(crownGeometry, crownMaterial, count * 3);
  const marker = new THREE.Object3D();
  let placed = 0;
  for (let lane = -168; lane <= 168 && placed < count; lane += 42) {
    for (const side of [-1, 1]) {
      for (let along = -168; along <= 168 && placed < count; along += 84) {
        const treeX = along + (random() - 0.5) * 4;
        const treeZ = lane + side * 10;
        marker.position.set(treeX, 1.4, treeZ);
        marker.scale.set(1, 1, 1);
        marker.rotation.set(0, random() * Math.PI * 2, 0);
        marker.updateMatrix();
        trunks.setMatrixAt(placed, marker.matrix);

        for (let lobe = 0; lobe < 3; lobe++) {
          const size = 1.55 + random() * 0.55;
          marker.position.set(
            treeX + (random() - 0.5) * 1.7,
            3.25 + random() * 0.85,
            treeZ + (random() - 0.5) * 1.7
          );
          marker.scale.set(size, size * (0.82 + random() * 0.36), size);
          marker.rotation.set(random() * 0.2, random() * Math.PI * 2, random() * 0.2);
          marker.updateMatrix();
          crowns.setMatrixAt(placed * 3 + lobe, marker.matrix);
          crowns.setColorAt(placed * 3 + lobe, new THREE.Color([0x718368, 0x879477, 0x667b62][Math.floor(random() * 3)]));
        }
        placed++;
      }
    }
  }
  trunks.count = placed;
  crowns.count = placed * 3;
  trunks.castShadow = true;
  crowns.castShadow = true;
  scene.add(trunks, crowns);
}

export function createCity(canvas, callbacks = {}) {
  const random = randomGenerator();
  const coarsePointer = window.matchMedia?.("(pointer: coarse)")?.matches || window.innerWidth <= 760;
  const lowPower = coarsePointer
    || (navigator.deviceMemory && navigator.deviceMemory <= 6)
    || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 6);
  // Keep the render crisp on phones while protecting thermal headroom.
  const basePixelRatio = Math.min(window.devicePixelRatio || 1, lowPower ? 1.3 : 1.85);
  let currentPixelRatio = basePixelRatio;
  let disposed = false;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowPower, alpha: false, powerPreference: "high-performance" });
  } catch (error) {
    console.warn("WebGL unavailable; using fallback.", error);
    canvas.hidden = true; callbacks.onFallback?.();
    return { setView() {}, move() {}, dispose() {} };
  }
  renderer.setPixelRatio(currentPixelRatio);
  renderer.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9aadb4);
  scene.fog = new THREE.FogExp2(0xa9b7b7, 0.00145);
  const camera = new THREE.PerspectiveCamera(47, 1, 0.1, 700);
  camera.position.set(0, 5.2, 26);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 4, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.minDistance = 8;
  controls.maxDistance = 205;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minPolarAngle = 0.08;
  controls.rotateSpeed = 0.52;
  controls.zoomSpeed = 0.8;
  controls.panSpeed = 0.6;
  controls.screenSpacePanning = false;

  // A fixed late-afternoon sky and sun create natural warm highlights and cool fill.
  const sky = new Sky();
  sky.scale.setScalar(450000);
  sky.material.uniforms.turbidity.value = 7.2;
  sky.material.uniforms.rayleigh.value = 1.6;
  sky.material.uniforms.mieCoefficient.value = 0.004;
  sky.material.uniforms.mieDirectionalG.value = 0.82;
  const sunElevation = 19;
  const sunAzimuth = 218;
  const phi = THREE.MathUtils.degToRad(90 - sunElevation);
  const theta = THREE.MathUtils.degToRad(sunAzimuth);
  const sunDirection = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
  sky.material.uniforms.sunPosition.value.copy(sunDirection);
  scene.add(sky);

  scene.add(new THREE.HemisphereLight(0xeaf1f4, 0x746456, 1.12));
  const sun = new THREE.DirectionalLight(0xffe3c0, 2.35);
  sun.position.copy(sunDirection).multiplyScalar(145);
  sun.castShadow = true;
  sun.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
  sun.shadow.camera.left = -105;
  sun.shadow.camera.right = 105;
  sun.shadow.camera.top = 105;
  sun.shadow.camera.bottom = -105;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 260;
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.00012;
  sun.shadow.radius = 4;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0xc7d9ec, 0.52);
  fill.position.set(70, 42, -95);
  scene.add(fill);

  const shared = {
    poleMaterial: new THREE.MeshStandardMaterial({ color: 0x5a554b, metalness: 0.3, roughness: 0.65 }),
    lampMaterial: new THREE.MeshStandardMaterial({ color: 0xffe4bd, emissive: 0xf0b86e, emissiveIntensity: 1.25 })
  };
  createRoadNetwork(scene);
  const buildings = createBuildingDistrict(scene, random, lowPower);
  addStreetFurniture(scene, shared);
  addStreetTrees(scene, random, lowPower);

  // A few parked cars add scale to the street without turning the city into an animation.
  const parkedCars = [
    [-10.2, -15.8, 0xe5dfd2],
    [10.2, -7.2, 0x677a70],
    [-10.2, 8.2, 0xb36f56],
    [10.2, 17.1, 0x424a4a]
  ];
  parkedCars.forEach(([x, z, color], index) => createParkedVehicle(
    scene, x, z, color, index % 2 ? Math.PI : 0
  ));

  // No moving traffic or walking cycles; only the camera responds to visitors.

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pointerStart = null;
  const onPointerDown = (event) => { pointerStart = { x: event.clientX, y: event.clientY }; };
  const onPointerUp = (event) => {
    if (!pointerStart) return;
    const moved = Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 6;
    pointerStart = null;
    if (moved) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(buildings, false)[0];
    if (hit?.object?.userData?.landmark) callbacks.onLandmark?.(hit.object.userData.landmark);
    pointerStart = null;
  };
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointerup", onPointerUp);

  const resizeObserver = new ResizeObserver(() => {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  });
  resizeObserver.observe(canvas);

  let transition = null;
  let scrollProgress = 0;
  let manualCamera = false;
  const viewPresets = {
    street: { position: new THREE.Vector3(0, 5.2, 26), target: new THREE.Vector3(0, 2.1, -2) },
    aerial: { position: new THREE.Vector3(0, 96, 68), target: new THREE.Vector3(0, 0, 0) },
    reset: { position: new THREE.Vector3(0, 5.2, 26), target: new THREE.Vector3(0, 2.1, -2) }
  };
  const scrollWaypoints = [
    { position: new THREE.Vector3(0, 5.2, 26), target: new THREE.Vector3(0, 2.1, -2) },
    { position: new THREE.Vector3(-23, 10, 18), target: new THREE.Vector3(0, 5, -5) },
    { position: new THREE.Vector3(22, 22, 12), target: new THREE.Vector3(0, 5, -5) },
    { position: new THREE.Vector3(0, 96, 68), target: new THREE.Vector3(0, 0, 0) }
  ];

  function setScrollProgress(progress) {
    scrollProgress = clamp(Number(progress) || 0, 0, 1);
    manualCamera = false;
    transition = null;
  }

  const onControlsStart = () => { manualCamera = true; };
  controls.addEventListener("start", onControlsStart);

  function setView(name) {
    const preset = viewPresets[name];
    if (!preset) return;
    manualCamera = true;
    transition = {
      startPosition: camera.position.clone(),
      startTarget: controls.target.clone(),
      position: preset.position.clone(),
      target: preset.target.clone(),
      progress: 0
    };
  }

  function constrainCamera() {
    camera.position.x = clamp(camera.position.x, -215, 215);
    camera.position.z = clamp(camera.position.z, -215, 215);
    camera.position.y = clamp(camera.position.y, 2.2, 160);
    controls.target.x = clamp(controls.target.x, -215, 215);
    controls.target.z = clamp(controls.target.z, -215, 215);
    controls.target.y = clamp(controls.target.y, 0, 125);
  }

  function move(direction, distance = 2.1) {
    const forward = camera.getWorldDirection(new THREE.Vector3());
    forward.y = 0;
    if (forward.lengthSq() < 0.001) forward.set(0, 0, -1);
    forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    const offset = new THREE.Vector3();
    if (direction === "forward") offset.copy(forward);
    else if (direction === "back") offset.copy(forward).negate();
    else if (direction === "left") offset.copy(right).negate();
    else if (direction === "right") offset.copy(right);
    else if (direction === "rise") offset.set(0, 1, 0);
    else if (direction === "descend") offset.set(0, -1, 0);
    else return;
    offset.multiplyScalar(distance);
    camera.position.add(offset);
    controls.target.add(offset);
    constrainCamera();
  }

  const pressedKeys = new Set();
  const keyDirections = new Map([
    ["w", "forward"], ["arrowup", "forward"],
    ["s", "back"], ["arrowdown", "back"],
    ["a", "left"], ["arrowleft", "left"],
    ["d", "right"], ["arrowright", "right"],
    ["r", "rise"], ["f", "descend"]
  ]);
  const onKeyDown = (event) => {
    const direction = keyDirections.get(event.key.toLowerCase());
    if (!direction) return;
    const active = document.activeElement;
    if (active && (["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(active.tagName) || active.isContentEditable)) return;
    pressedKeys.add(direction);
    event.preventDefault();
  };
  const onKeyUp = (event) => {
    const direction = keyDirections.get(event.key.toLowerCase());
    if (direction) pressedKeys.delete(direction);
  };
  const onWindowBlur = () => pressedKeys.clear();
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onWindowBlur);

  let lastFrame = performance.now();
  let sampleTime = 0;
  let sampleFrames = 0;
  let elapsed = 0;
  let animationId = 0;

  function animate(now) {
    if (disposed) return;
    const delta = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    sampleTime += delta;
    sampleFrames++;

    if (!manualCamera) {
      const pathPosition = scrollProgress * (scrollWaypoints.length - 1);
      const segment = Math.min(scrollWaypoints.length - 2, Math.floor(pathPosition));
      const rawT = pathPosition - segment;
      const t = rawT * rawT * (3 - 2 * rawT);
      const from = scrollWaypoints[segment];
      const to = scrollWaypoints[segment + 1];
      camera.position.lerpVectors(from.position, to.position, t);
      controls.target.lerpVectors(from.target, to.target, t);
    }

    if (transition) {
      transition.progress = Math.min(1, transition.progress + delta * 1.45);
      const t = 1 - Math.pow(1 - transition.progress, 3);
      camera.position.lerpVectors(transition.startPosition, transition.position, t);
      controls.target.lerpVectors(transition.startTarget, transition.target, t);
      if (transition.progress >= 1) {
        camera.position.copy(transition.position);
        controls.target.copy(transition.target);
        transition = null;
      }
    }

    if (pressedKeys.size) {
      const forward = camera.getWorldDirection(new THREE.Vector3());
      forward.y = 0;
      if (forward.lengthSq() < 0.001) forward.set(0, 0, -1);
      forward.normalize();
      const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
      const direction = new THREE.Vector3();
      if (pressedKeys.has("forward")) direction.add(forward);
      if (pressedKeys.has("back")) direction.sub(forward);
      if (pressedKeys.has("right")) direction.add(right);
      if (pressedKeys.has("left")) direction.sub(right);
      if (pressedKeys.has("rise")) direction.y += 1;
      if (pressedKeys.has("descend")) direction.y -= 1;
      if (direction.lengthSq() > 0) {
        direction.normalize().multiplyScalar(delta * 15);
        camera.position.add(direction);
        controls.target.add(direction);
        constrainCamera();
      }
    }
    controls.update();
    constrainCamera();
    renderer.render(scene, camera);

    if (sampleTime >= 5) {
      const average = sampleTime / Math.max(sampleFrames, 1);
      const desired = average > 0.05
        ? Math.max(lowPower ? 1.0 : 1.25, currentPixelRatio - 0.08)
        : average < 0.024
          ? Math.min(basePixelRatio, currentPixelRatio + 0.025)
          : currentPixelRatio;
      if (Math.abs(desired - currentPixelRatio) > 0.02) {
        currentPixelRatio = desired;
        renderer.setPixelRatio(currentPixelRatio);
        renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      }
      sampleTime = 0;
      sampleFrames = 0;
    }
    animationId = requestAnimationFrame(animate);
  }

  const onVisibilityChange = () => {
    if (document.hidden) {
      cancelAnimationFrame(animationId);
    } else if (!disposed) {
      lastFrame = performance.now();
      animationId = requestAnimationFrame(animate);
    }
  };
  document.addEventListener("visibilitychange", onVisibilityChange);

  const contextLost = (event) => {
    event.preventDefault();
    canvas.hidden = true;
    callbacks.onFallback?.();
  };
  canvas.addEventListener("webglcontextlost", contextLost, false);
  renderer.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, false);
  callbacks.onReady?.();
  animationId = requestAnimationFrame(animate);

  return {
    setView,
    setScrollProgress,
    move,
    dispose() {
      disposed = true;
      cancelAnimationFrame(animationId);
      resizeObserver.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("webglcontextlost", contextLost);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      controls.removeEventListener("start", onControlsStart);
      controls.dispose();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onWindowBlur);
      scene.traverse((object) => {
        object.geometry?.dispose?.();
        if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose?.());
        else object.material?.dispose?.();
      });
      renderer.dispose();
    }
  };
}
