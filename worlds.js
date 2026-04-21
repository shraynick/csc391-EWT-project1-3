(function () {
  const AO = (window.AtmosphereObservatory = window.AtmosphereObservatory || {});
  const THREE = AFRAME.THREE;
  const DEFAULT_TARGET = { x: 0, y: 1.25, z: 0 };
  const DEFAULT_STATE = {
    environmentId: "aurora",
    modifier: "neutral",
    audioEnabled: false,
    autoRotate: true,
    energy: "medium",
    density: "normal",
    mixer: {
      drone: 78,
      texture: 72,
      noise: 38,
      impacts: 68,
      space: 58
    }
  };

  AO.state = Object.assign({}, DEFAULT_STATE, AO.state || {}, {
    mixer: Object.assign({}, DEFAULT_STATE.mixer, (AO.state && AO.state.mixer) || {})
  });

  const ENERGY_LEVELS = {
    low: 0.82,
    medium: 1,
    high: 1.24
  };

  const DENSITY_LEVELS = {
    sparse: 0.78,
    normal: 1,
    dense: 1.24
  };

  const MODIFIERS = {
    neutral: {
      name: "Neutral",
      energy: 1,
      density: 1,
      ambient: 1,
      key: 1,
      rim: 1,
      fog: 1,
      scale: 1,
      float: 0.02,
      breathe: 0.008,
      backgroundTint: "#081018",
      backgroundMix: 0,
      backgroundScale: 1,
      fogTint: "#09111b",
      fogMix: 0,
      fogScale: 1,
      audio: {
        drone: 1,
        texture: 1,
        noise: 1,
        impacts: 1,
        space: 1
      }
    },
    calm: {
      name: "Calm",
      energy: 0.84,
      density: 0.92,
      ambient: 0.95,
      key: 0.9,
      rim: 0.9,
      fog: 0.94,
      scale: 0.99,
      float: 0.03,
      breathe: 0.01,
      backgroundTint: "#0b1e24",
      backgroundMix: 0.08,
      backgroundScale: 0.96,
      fogTint: "#13303a",
      fogMix: 0.12,
      fogScale: 0.96,
      audio: {
        drone: 1.05,
        texture: 0.82,
        noise: 0.68,
        impacts: 0.76,
        space: 1.08
      }
    },
    storm: {
      name: "Storm",
      energy: 1.22,
      density: 1.18,
      ambient: 0.86,
      key: 1.16,
      rim: 1.24,
      fog: 1.12,
      scale: 1.01,
      float: 0.05,
      breathe: 0.012,
      backgroundTint: "#102a3b",
      backgroundMix: 0.16,
      backgroundScale: 0.92,
      fogTint: "#1b3148",
      fogMix: 0.18,
      fogScale: 0.94,
      audio: {
        drone: 1.02,
        texture: 1.14,
        noise: 1.28,
        impacts: 1.2,
        space: 0.92
      }
    },
    eclipse: {
      name: "Eclipse",
      energy: 0.96,
      density: 1.04,
      ambient: 0.58,
      key: 0.78,
      rim: 1.44,
      fog: 1.08,
      scale: 1,
      float: 0.02,
      breathe: 0.01,
      backgroundTint: "#190d24",
      backgroundMix: 0.22,
      backgroundScale: 0.72,
      fogTint: "#251234",
      fogMix: 0.26,
      fogScale: 0.76,
      audio: {
        drone: 1.14,
        texture: 0.86,
        noise: 0.92,
        impacts: 1.04,
        space: 1.22
      }
    },
    bloom: {
      name: "Bloom",
      energy: 1.08,
      density: 1.04,
      ambient: 1.12,
      key: 1.24,
      rim: 1.34,
      fog: 0.94,
      scale: 1.03,
      float: 0.04,
      breathe: 0.014,
      backgroundTint: "#162734",
      backgroundMix: 0.12,
      backgroundScale: 1.02,
      fogTint: "#143442",
      fogMix: 0.1,
      fogScale: 0.96,
      audio: {
        drone: 0.96,
        texture: 1.24,
        noise: 0.78,
        impacts: 1.04,
        space: 1.3
      }
    },
    lowgravity: {
      name: "Low Gravity",
      energy: 0.78,
      density: 0.96,
      ambient: 1.02,
      key: 0.98,
      rim: 1.08,
      fog: 0.96,
      scale: 1.06,
      float: 0.08,
      breathe: 0.018,
      backgroundTint: "#0f1828",
      backgroundMix: 0.08,
      backgroundScale: 1,
      fogTint: "#11243a",
      fogMix: 0.1,
      fogScale: 0.98,
      audio: {
        drone: 1.08,
        texture: 0.94,
        noise: 0.74,
        impacts: 0.86,
        space: 1.14
      }
    }
  };

  const SOFT_TEXTURE = makeGlowTexture();

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function easeInOutCubic(value) {
    return value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2;
  }

  function lerpNumber(start, end, amount) {
    return start + (end - start) * amount;
  }

  function titleCase(value) {
    return value.charAt(0).toUpperCase() + value.slice(1);
  }

  function vectorFromConfig(value) {
    return new THREE.Vector3(value.x, value.y, value.z);
  }

  function vectorToString(vector) {
    return `${vector.x} ${vector.y} ${vector.z}`;
  }

  function getBlend(sceneState) {
    if (!sceneState || sceneState.transition === undefined) return 1;
    return clamp(sceneState.transition, 0, 1);
  }

  function tintColor(from, to, amount, tint, tintMix, scalar) {
    const color = new THREE.Color(from).lerp(new THREE.Color(to), amount);
    if (tintMix > 0) {
      color.lerp(new THREE.Color(tint), tintMix);
    }
    color.multiplyScalar(scalar);
    return color;
  }

  function makeGlowTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const context = canvas.getContext("2d");
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.25, "rgba(255,255,255,0.7)");
    gradient.addColorStop(0.55, "rgba(255,255,255,0.18)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  function setColorAttribute(colors, index, color) {
    const parsed = new THREE.Color(color);
    colors[index * 3] = parsed.r;
    colors[index * 3 + 1] = parsed.g;
    colors[index * 3 + 2] = parsed.b;
  }

  function createRibbon(width, height, seed, color, opacity) {
    const geometry = new THREE.PlaneGeometry(width, height, 48, 12);
    const positions = geometry.attributes.position;

    for (let index = 0; index < positions.count; index += 1) {
      const x = positions.getX(index);
      const y = positions.getY(index);
      const z = Math.sin(x * 0.55 + seed) * 0.42 + Math.cos(y * 0.9 + seed * 1.4) * 0.16;
      positions.setZ(index, z);
    }

    geometry.computeVertexNormals();

    return new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
  }

  function createDriftPoints(config) {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(config.count * 3);
    const colors = new Float32Array(config.count * 3);
    const particles = [];

    for (let index = 0; index < config.count; index += 1) {
      const x = (Math.random() - 0.5) * config.spreadX;
      const y = (Math.random() - 0.5) * config.spreadY;
      const z = (Math.random() - 0.5) * config.spreadZ;

      positions[index * 3] = x;
      positions[index * 3 + 1] = y;
      positions[index * 3 + 2] = z;
      setColorAttribute(colors, index, pick(config.palette));

      particles.push({
        x,
        y,
        z,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.7 + 0.2,
        radius: Math.random() * 0.6 + 0.15
      });
    }

    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: config.size,
      map: SOFT_TEXTURE,
      transparent: true,
      opacity: config.opacity,
      vertexColors: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const points = new THREE.Points(geometry, material);

    return {
      points,
      update(time, densityMultiplier, energyMultiplier, blend) {
        const attribute = geometry.attributes.position;
        const t = time * (0.84 + energyMultiplier * 0.32);
        const opacityBlend = clamp(blend === undefined ? 1 : blend, 0, 1);

        material.opacity = config.opacity * densityMultiplier * opacityBlend;
        material.size = config.size * (0.9 + densityMultiplier * 0.1 + (energyMultiplier - 1) * 0.16);

        for (let index = 0; index < particles.length; index += 1) {
          const particle = particles[index];
          let x = particle.x;
          let y = particle.y;
          let z = particle.z;

          if (config.motion === "snow") {
            x += Math.sin(t * particle.speed + particle.phase) * 0.14;
            y += Math.cos(t * particle.speed * 0.6 + particle.phase) * 0.42;
            z += Math.sin(t * particle.speed * 0.9 + particle.phase) * 0.18;
          } else if (config.motion === "embers") {
            x += Math.sin(t * particle.speed + particle.phase) * 0.16;
            y += Math.abs(Math.sin(t * particle.speed * 0.8 + particle.phase)) * 0.75;
            z += Math.cos(t * particle.speed * 1.1 + particle.phase) * 0.12;
          } else if (config.motion === "spores") {
            x += Math.cos(t * particle.speed + particle.phase) * particle.radius;
            y += Math.sin(t * particle.speed * 0.8 + particle.phase) * 0.25;
            z += Math.sin(t * particle.speed * 0.9 + particle.phase) * particle.radius;
          } else if (config.motion === "stars") {
            x += Math.sin(t * particle.speed * 0.15 + particle.phase) * 0.08;
            y += Math.cos(t * particle.speed * 0.12 + particle.phase) * 0.08;
            z += Math.sin(t * particle.speed * 0.11 + particle.phase) * 0.08;
          } else if (config.motion === "rain") {
            x += Math.sin(t * particle.speed * 0.55 + particle.phase) * 0.05;
            y =
              ((((particle.y + config.spreadY * 0.5) - t * (particle.speed * 2.8 + 1.25)) % config.spreadY) +
                config.spreadY) %
                config.spreadY -
              config.spreadY * 0.5;
            z += Math.cos(t * particle.speed * 0.4 + particle.phase) * 0.04;
          }

          attribute.setXYZ(index, x, y, z);
        }

        attribute.needsUpdate = true;
      }
    };
  }

  function prepareBlendMaterial(material) {
    if (!material || material.userData.__blendReady) return;
    material.userData.__blendReady = true;
    material.userData.baseOpacity = material.opacity === undefined ? 1 : material.opacity;
    material.transparent = true;
  }

  function prepareGroupForBlend(group) {
    group.traverse((object) => {
      if (!object.material) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach(prepareBlendMaterial);
    });
  }

  function setGroupBlend(group, alpha) {
    const blend = clamp(alpha, 0, 1);
    group.visible = blend > 0.002;
    group.traverse((object) => {
      if (!object.material) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => {
        material.opacity = (material.userData.baseOpacity || 1) * blend;
      });
    });
  }

  function finalizeEnvironment(group, update) {
    prepareGroupForBlend(group);
    setGroupBlend(group, 0);
    return { group, update };
  }

  function createAuroraEnvironment() {
    const group = new THREE.Group();
    const dynamic = [];

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(3.6, 3.9, 0.18, 64),
      new THREE.MeshStandardMaterial({
        color: "#112038",
        roughness: 0.14,
        metalness: 0.22,
        emissive: "#17325e",
        emissiveIntensity: 0.35
      })
    );
    group.add(base);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.7, 0.09, 22, 120),
      new THREE.MeshStandardMaterial({
        color: "#89f3ff",
        roughness: 0.12,
        metalness: 0.2,
        emissive: "#66efff",
        emissiveIntensity: 1.15
      })
    );
    ring.position.y = 0.15;
    ring.rotation.x = Math.PI / 2;
    group.add(ring);

    const moon = new THREE.Mesh(
      new THREE.CircleGeometry(1.45, 48),
      new THREE.MeshBasicMaterial({
        color: "#d8f7ff",
        transparent: true,
        opacity: 0.18
      })
    );
    moon.position.set(0, 4.6, -8.6);
    group.add(moon);

    const spireMaterial = new THREE.MeshPhysicalMaterial({
      color: "#b7f7ff",
      roughness: 0.2,
      metalness: 0.05,
      transmission: 0.55,
      transparent: true,
      opacity: 0.72,
      emissive: "#5fd8ff",
      emissiveIntensity: 0.6
    });

    for (let index = 0; index < 14; index += 1) {
      const height = Math.random() * 1.9 + 0.7;
      const radius = 1.1 + Math.random() * 1.6;
      const angle = (index / 14) * Math.PI * 2 + Math.random() * 0.2;
      const spire = new THREE.Mesh(
        new THREE.ConeGeometry(Math.random() * 0.15 + 0.08, height, 5),
        spireMaterial.clone()
      );
      spire.position.set(Math.cos(angle) * radius, height / 2, Math.sin(angle) * radius);
      spire.rotation.y = angle;
      group.add(spire);
      dynamic.push({
        type: "spire",
        mesh: spire,
        baseY: spire.position.y,
        phase: Math.random() * Math.PI * 2
      });
    }

    for (let index = 0; index < 3; index += 1) {
      const ribbon = createRibbon(
        8 + index * 0.8,
        2.2 + index * 0.2,
        index * 1.4,
        index === 0 ? "#6ef7ff" : index === 1 ? "#7a8fff" : "#b2ffcf",
        0.18 + index * 0.04
      );
      ribbon.position.set(0, 2.8 + index * 0.35, 0);
      ribbon.rotation.y = index * 1.4;
      group.add(ribbon);
      dynamic.push({
        type: "ribbon",
        mesh: ribbon,
        baseY: ribbon.position.y,
        phase: Math.random() * Math.PI * 2
      });
    }

    const snowField = createDriftPoints({
      count: 420,
      spreadX: 12,
      spreadY: 7,
      spreadZ: 12,
      size: 0.12,
      opacity: 0.56,
      palette: ["#ccfbff", "#83ecff", "#b5cfff"],
      motion: "snow"
    });
    group.add(snowField.points);
    dynamic.push({ type: "points", field: snowField });

    return finalizeEnvironment(group, (time, sceneState) => {
      const blend = getBlend(sceneState);
      ring.rotation.z = time * 0.13 * sceneState.energy;
      ring.material.emissiveIntensity = 1 + sceneState.pulse * 0.5;
      moon.material.opacity =
        (0.12 + Math.sin(time * 0.3 * sceneState.energy) * 0.04 + sceneState.pulse * 0.04) * blend;

      dynamic.forEach((item) => {
        if (item.type === "spire") {
          item.mesh.position.y = item.baseY + Math.sin(time * 0.8 * sceneState.energy + item.phase) * 0.08;
          item.mesh.material.emissiveIntensity =
            0.45 + (Math.sin(time * 1.1 * sceneState.energy + item.phase) + 1) * 0.18 + sceneState.pulse * 0.18;
        } else if (item.type === "ribbon") {
          item.mesh.rotation.y += 0.0012 * sceneState.energy;
          item.mesh.position.y = item.baseY + Math.sin(time * 0.45 * sceneState.energy + item.phase) * 0.08;
          item.mesh.material.opacity =
            (0.16 +
              (Math.sin(time * 0.7 * sceneState.energy + item.phase) + 1) * 0.05 +
              sceneState.pulse * 0.03) *
            blend;
        } else if (item.type === "points") {
          item.field.update(time, sceneState.density, sceneState.energy, blend);
        }
      });
    });
  }

  function createEmberEnvironment() {
    const group = new THREE.Group();
    const dynamic = [];

    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(3.7, 4, 0.24, 64),
      new THREE.MeshStandardMaterial({
        color: "#151111",
        roughness: 0.78,
        metalness: 0.08,
        emissive: "#220a06",
        emissiveIntensity: 0.24
      })
    );
    group.add(platform);

    const lavaRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.55, 0.11, 24, 120),
      new THREE.MeshStandardMaterial({
        color: "#ffad63",
        roughness: 0.18,
        metalness: 0.04,
        emissive: "#ff5d21",
        emissiveIntensity: 1.5
      })
    );
    lavaRing.position.y = 0.14;
    lavaRing.rotation.x = Math.PI / 2;
    group.add(lavaRing);

    const monolith = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 3.7, 0.86),
      new THREE.MeshStandardMaterial({
        color: "#0d0c12",
        roughness: 0.42,
        metalness: 0.22,
        emissive: "#1b1015",
        emissiveIntensity: 0.24
      })
    );
    monolith.position.y = 1.9;
    group.add(monolith);
    dynamic.push({ type: "monolith", mesh: monolith });

    for (let index = 0; index < 4; index += 1) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 3.15, 0.02),
        new THREE.MeshBasicMaterial({
          color: index % 2 === 0 ? "#ff8a54" : "#ffd18a",
          transparent: true,
          opacity: 0.92
        })
      );
      strip.position.set(index < 2 ? -0.18 : 0.18, 1.9, index % 2 === 0 ? 0.43 : -0.43);
      group.add(strip);
      dynamic.push({ type: "strip", mesh: strip, phase: index * 0.8 });
    }

    const sun = new THREE.Mesh(
      new THREE.CircleGeometry(1.9, 48),
      new THREE.MeshBasicMaterial({
        color: "#ffb06a",
        transparent: true,
        opacity: 0.16
      })
    );
    sun.position.set(0, 4.8, -8.8);
    group.add(sun);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(2.4, 0.04, 12, 120),
      new THREE.MeshBasicMaterial({
        color: "#ff793e",
        transparent: true,
        opacity: 0.26
      })
    );
    halo.position.copy(sun.position);
    group.add(halo);
    dynamic.push({ type: "halo", mesh: halo });

    const embers = createDriftPoints({
      count: 360,
      spreadX: 7,
      spreadY: 5.5,
      spreadZ: 7,
      size: 0.14,
      opacity: 0.66,
      palette: ["#ffce7a", "#ff8a44", "#ff5232"],
      motion: "embers"
    });
    group.add(embers.points);
    dynamic.push({ type: "points", field: embers });

    return finalizeEnvironment(group, (time, sceneState) => {
      const blend = getBlend(sceneState);
      lavaRing.material.emissiveIntensity =
        1.1 + (Math.sin(time * 1.9 * sceneState.energy) + 1) * 0.38 + sceneState.pulse * 0.34;
      sun.material.opacity =
        (0.12 + (Math.sin(time * 0.6 * sceneState.energy) + 1) * 0.03 + sceneState.pulse * 0.03) * blend;

      dynamic.forEach((item) => {
        if (item.type === "monolith") {
          item.mesh.rotation.y = Math.sin(time * 0.25 * sceneState.energy) * 0.08;
        } else if (item.type === "strip") {
          item.mesh.material.opacity =
            (0.58 +
              (Math.sin(time * 1.8 * sceneState.energy + item.phase) + 1) * 0.16 +
              sceneState.pulse * 0.08) *
            blend;
        } else if (item.type === "halo") {
          item.mesh.rotation.z = time * 0.18 * sceneState.energy;
        } else if (item.type === "points") {
          item.field.update(time, sceneState.density, sceneState.energy, blend);
        }
      });
    });
  }

  function createGardenEnvironment() {
    const group = new THREE.Group();
    const dynamic = [];

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 3.95, 0.16, 64),
      new THREE.MeshStandardMaterial({
        color: "#071621",
        roughness: 0.3,
        metalness: 0.06,
        emissive: "#0b2634",
        emissiveIntensity: 0.34
      })
    );
    group.add(base);

    const basin = new THREE.Mesh(
      new THREE.TorusGeometry(2.85, 0.08, 22, 120),
      new THREE.MeshStandardMaterial({
        color: "#60ffe1",
        roughness: 0.08,
        metalness: 0.04,
        emissive: "#50ffd1",
        emissiveIntensity: 0.9
      })
    );
    basin.position.y = 0.12;
    basin.rotation.x = Math.PI / 2;
    group.add(basin);

    const podMaterial = new THREE.MeshPhysicalMaterial({
      color: "#8df0d1",
      roughness: 0.18,
      metalness: 0.04,
      transmission: 0.32,
      transparent: true,
      opacity: 0.82,
      emissive: "#42ffd2",
      emissiveIntensity: 0.62
    });

    for (let index = 0; index < 9; index += 1) {
      const angle = (index / 9) * Math.PI * 2;
      const radius = 0.9 + (index % 3) * 0.75;
      const stemHeight = 0.8 + Math.random() * 0.85;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.07, stemHeight, 8),
        new THREE.MeshStandardMaterial({
          color: "#18353a",
          roughness: 0.7,
          metalness: 0.05,
          emissive: "#235b58",
          emissiveIntensity: 0.24
        })
      );
      stem.position.set(x, stemHeight / 2, z);
      group.add(stem);

      const pod = new THREE.Mesh(
        new THREE.SphereGeometry(0.18 + Math.random() * 0.12, 20, 20),
        podMaterial.clone()
      );
      pod.position.set(x, stemHeight + 0.1, z);
      group.add(pod);

      dynamic.push({
        type: "pod",
        mesh: pod,
        baseY: pod.position.y,
        phase: Math.random() * Math.PI * 2
      });
    }

    const canopy = new THREE.Mesh(
      new THREE.TorusGeometry(3.25, 0.06, 18, 120),
      new THREE.MeshBasicMaterial({
        color: "#7a96ff",
        transparent: true,
        opacity: 0.18
      })
    );
    canopy.position.y = 3.4;
    canopy.rotation.x = Math.PI / 2;
    group.add(canopy);
    dynamic.push({ type: "canopy", mesh: canopy });

    const spores = createDriftPoints({
      count: 380,
      spreadX: 10,
      spreadY: 6,
      spreadZ: 10,
      size: 0.12,
      opacity: 0.5,
      palette: ["#b7ffe6", "#8be5ff", "#c0b7ff"],
      motion: "spores"
    });
    group.add(spores.points);
    dynamic.push({ type: "points", field: spores });

    const fireflyMaterial = new THREE.SpriteMaterial({
      map: SOFT_TEXTURE,
      color: "#c5ffd8",
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    for (let index = 0; index < 12; index += 1) {
      const sprite = new THREE.Sprite(fireflyMaterial.clone());
      sprite.scale.setScalar(0.32 + Math.random() * 0.12);
      group.add(sprite);
      dynamic.push({
        type: "firefly",
        mesh: sprite,
        radius: 1.8 + Math.random() * 1.9,
        height: 0.8 + Math.random() * 2.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.25 + Math.random() * 0.4
      });
    }

    return finalizeEnvironment(group, (time, sceneState) => {
      const blend = getBlend(sceneState);
      dynamic.forEach((item) => {
        if (item.type === "pod") {
          item.mesh.position.y = item.baseY + Math.sin(time * 0.8 * sceneState.energy + item.phase) * 0.09;
          item.mesh.material.emissiveIntensity =
            0.42 + (Math.sin(time * 1.4 * sceneState.energy + item.phase) + 1) * 0.18 + sceneState.pulse * 0.16;
        } else if (item.type === "canopy") {
          item.mesh.rotation.z = time * 0.11 * sceneState.energy;
        } else if (item.type === "points") {
          item.field.update(time, sceneState.density, sceneState.energy, blend);
        } else if (item.type === "firefly") {
          item.mesh.position.set(
            Math.cos(time * item.speed * sceneState.energy + item.phase) * item.radius,
            item.height + Math.sin(time * item.speed * 1.7 * sceneState.energy + item.phase) * 0.2,
            Math.sin(time * item.speed * 1.2 * sceneState.energy + item.phase) * item.radius
          );
          item.mesh.material.opacity =
            (0.34 +
              (Math.sin(time * 2 * sceneState.energy + item.phase) + 1) * 0.12 +
              sceneState.pulse * 0.05) *
            blend;
        }
      });
    });
  }

  function createNebulaEnvironment() {
    const group = new THREE.Group();
    const dynamic = [];

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.65, 28, 28),
      new THREE.MeshStandardMaterial({
        color: "#171223",
        roughness: 0.36,
        metalness: 0.16,
        emissive: "#241a38",
        emissiveIntensity: 0.35
      })
    );
    core.position.y = 1.2;
    group.add(core);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(1.65, 0.06, 18, 120),
      new THREE.MeshBasicMaterial({
        color: "#7f8dff",
        transparent: true,
        opacity: 0.28
      })
    );
    halo.position.y = 1.2;
    halo.rotation.x = Math.PI / 2;
    group.add(halo);
    dynamic.push({ type: "halo", mesh: halo });

    const spiralGeometry = new THREE.BufferGeometry();
    const spiralCount = 1200;
    const positions = new Float32Array(spiralCount * 3);
    const colors = new Float32Array(spiralCount * 3);
    const spiralData = [];

    for (let index = 0; index < spiralCount; index += 1) {
      const arm = index % 4;
      const radius = Math.pow(Math.random(), 0.7) * 4.6 + 0.4;
      const angle = arm * (Math.PI * 0.5) + radius * 1.3 + Math.random() * 0.5;
      const y = (Math.random() - 0.5) * 1.1;

      positions[index * 3] = Math.cos(angle) * radius;
      positions[index * 3 + 1] = y + 1.1;
      positions[index * 3 + 2] = Math.sin(angle) * radius;
      setColorAttribute(colors, index, pick(["#7cf3ff", "#9b86ff", "#ff82d6"]));

      spiralData.push({
        radius,
        angle,
        y,
        speed: 0.08 + Math.random() * 0.18
      });
    }

    spiralGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    spiralGeometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const spiral = new THREE.Points(
      spiralGeometry,
      new THREE.PointsMaterial({
        size: 0.12,
        map: SOFT_TEXTURE,
        transparent: true,
        opacity: 0.52,
        vertexColors: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    group.add(spiral);
    dynamic.push({ type: "spiral", geometry: spiralGeometry, data: spiralData });

    for (let index = 0; index < 6; index += 1) {
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28 + Math.random() * 0.18, 0),
        new THREE.MeshStandardMaterial({
          color: index % 2 === 0 ? "#7cf3ff" : "#d48bff",
          roughness: 0.14,
          metalness: 0.24,
          emissive: index % 2 === 0 ? "#4be5ff" : "#ba63ff",
          emissiveIntensity: 0.7
        })
      );
      group.add(crystal);
      dynamic.push({
        type: "crystal",
        mesh: crystal,
        radius: 2.3 + Math.random() * 1.7,
        height: 0.6 + Math.random() * 2,
        phase: Math.random() * Math.PI * 2,
        speed: 0.2 + Math.random() * 0.25
      });
    }

    const stars = createDriftPoints({
      count: 460,
      spreadX: 16,
      spreadY: 8,
      spreadZ: 16,
      size: 0.08,
      opacity: 0.42,
      palette: ["#f8fbff", "#b0d0ff", "#aee8ff"],
      motion: "stars"
    });
    group.add(stars.points);
    dynamic.push({ type: "points", field: stars });

    return finalizeEnvironment(group, (time, sceneState) => {
      const blend = getBlend(sceneState);
      dynamic.forEach((item) => {
        if (item.type === "halo") {
          item.mesh.rotation.z = time * 0.2 * sceneState.energy;
        } else if (item.type === "spiral") {
          const attribute = item.geometry.attributes.position;

          for (let index = 0; index < item.data.length; index += 1) {
            const particle = item.data[index];
            const angle = particle.angle + time * particle.speed * sceneState.energy;
            const radius =
              particle.radius + Math.sin(time * particle.speed * sceneState.energy + index * 0.03) * 0.08;
            attribute.setXYZ(
              index,
              Math.cos(angle) * radius,
              particle.y + 1.1 + Math.sin(time * 0.4 * sceneState.energy + index * 0.02) * 0.12,
              Math.sin(angle) * radius
            );
          }

          attribute.needsUpdate = true;
        } else if (item.type === "crystal") {
          item.mesh.position.set(
            Math.cos(time * item.speed * sceneState.energy + item.phase) * item.radius,
            item.height + Math.sin(time * item.speed * 1.5 * sceneState.energy + item.phase) * 0.22,
            Math.sin(time * item.speed * sceneState.energy + item.phase) * item.radius
          );
          item.mesh.rotation.x += 0.004 * sceneState.energy;
          item.mesh.rotation.y += 0.006 * sceneState.energy;
          item.mesh.material.emissiveIntensity = 0.62 + sceneState.pulse * 0.28;
        } else if (item.type === "points") {
          item.field.update(time, sceneState.density, sceneState.energy, blend);
        }
      });
    });
  }

  function createMonsoonEnvironment() {
    const group = new THREE.Group();
    const dynamic = [];

    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(7.8, 0.18, 7.8),
      new THREE.MeshStandardMaterial({
        color: "#0a121b",
        roughness: 0.2,
        metalness: 0.28,
        emissive: "#11263c",
        emissiveIntensity: 0.28
      })
    );
    group.add(deck);

    const channelMaterial = new THREE.MeshStandardMaterial({
      color: "#7fd9ff",
      roughness: 0.08,
      metalness: 0.16,
      emissive: "#66bdf5",
      emissiveIntensity: 0.84
    });

    const channelLong = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.05, 1.15), channelMaterial.clone());
    channelLong.position.y = 0.11;
    group.add(channelLong);
    dynamic.push({ type: "channel", mesh: channelLong, phase: 0 });

    const channelCross = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 5.2), channelMaterial.clone());
    channelCross.position.y = 0.11;
    group.add(channelCross);
    dynamic.push({ type: "channel", mesh: channelCross, phase: 1.2 });

    const frameMaterial = new THREE.MeshStandardMaterial({
      color: "#182638",
      roughness: 0.44,
      metalness: 0.22,
      emissive: "#254466",
      emissiveIntensity: 0.16
    });

    [
      [-2.55, -2.55],
      [2.55, -2.55],
      [-2.55, 2.55],
      [2.55, 2.55]
    ].forEach(([x, z], index) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.55, 0.18), frameMaterial.clone());
      post.position.set(x, 1.78, z);
      group.add(post);
      dynamic.push({ type: "post", mesh: post, phase: index * 0.6 });
    });

    const latticeMaterial = new THREE.MeshStandardMaterial({
      color: "#8fd8ff",
      roughness: 0.12,
      metalness: 0.24,
      emissive: "#82c8ff",
      emissiveIntensity: 0.24
    });

    for (let index = 0; index < 5; index += 1) {
      const z = -1.9 + index * 0.95;
      const beamX = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.06, 0.12), latticeMaterial.clone());
      beamX.position.set(0, 3.42, z);
      group.add(beamX);
      dynamic.push({ type: "lattice", mesh: beamX, phase: index * 0.42, axis: "x" });
    }

    for (let index = 0; index < 5; index += 1) {
      const x = -1.9 + index * 0.95;
      const beamZ = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 5.7), latticeMaterial.clone());
      beamZ.position.set(x, 3.42, 0);
      group.add(beamZ);
      dynamic.push({ type: "lattice", mesh: beamZ, phase: index * 0.48 + 0.2, axis: "z" });
    }

    const prismMaterial = new THREE.MeshPhysicalMaterial({
      color: "#ddf7ff",
      roughness: 0.06,
      metalness: 0.04,
      transmission: 0.72,
      transparent: true,
      opacity: 0.86,
      emissive: "#89c7ff",
      emissiveIntensity: 0.36
    });

    [
      [-1.15, -1.15],
      [1.15, -1.05],
      [-1.05, 1.15],
      [1.2, 1.1]
    ].forEach(([x, z], index) => {
      const cable = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 1.05 + index * 0.12, 8),
        new THREE.MeshBasicMaterial({
          color: "#8cb7d5",
          transparent: true,
          opacity: 0.36
        })
      );
      cable.position.set(x, 2.92, z);
      group.add(cable);

      const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.22 + index * 0.03, 0), prismMaterial.clone());
      prism.position.set(x, 2.25 - index * 0.08, z);
      prism.scale.set(0.9, 1.6, 0.9);
      group.add(prism);
      dynamic.push({
        type: "prism",
        mesh: prism,
        baseX: x,
        baseY: prism.position.y,
        baseZ: z,
        phase: index * 0.72
      });
    });

    for (let index = 0; index < 2; index += 1) {
      const curtain = createRibbon(4.2 + index * 1.1, 3.4, index * 0.9 + 0.4, "#8fdaff", 0.08 + index * 0.03);
      curtain.position.set(index === 0 ? -1.4 : 1.45, 1.92, index === 0 ? 1.1 : -1.05);
      curtain.rotation.y = index === 0 ? 0.34 : -0.36;
      curtain.rotation.x = 0.08;
      group.add(curtain);
      dynamic.push({
        type: "curtain",
        mesh: curtain,
        baseY: curtain.position.y,
        phase: index * 1.1
      });
    }

    const rainField = createDriftPoints({
      count: 560,
      spreadX: 8.8,
      spreadY: 7.8,
      spreadZ: 8.8,
      size: 0.07,
      opacity: 0.34,
      palette: ["#effaff", "#9ad8ff", "#9cb9ff"],
      motion: "rain"
    });
    rainField.points.position.y = 1.9;
    group.add(rainField.points);
    dynamic.push({ type: "points", field: rainField });

    const mistField = createDriftPoints({
      count: 220,
      spreadX: 8,
      spreadY: 2.6,
      spreadZ: 8,
      size: 0.1,
      opacity: 0.18,
      palette: ["#dff7ff", "#9ed4ff", "#b9cbff"],
      motion: "snow"
    });
    mistField.points.position.y = 0.55;
    group.add(mistField.points);
    dynamic.push({ type: "mist", field: mistField });

    return finalizeEnvironment(group, (time, sceneState) => {
      const blend = getBlend(sceneState);

      dynamic.forEach((item) => {
        if (item.type === "channel") {
          item.mesh.material.emissiveIntensity =
            0.74 + (Math.sin(time * 1.4 * sceneState.energy + item.phase) + 1) * 0.14 + sceneState.pulse * 0.28;
        } else if (item.type === "post") {
          item.mesh.material.emissiveIntensity =
            0.12 + (Math.sin(time * 0.7 * sceneState.energy + item.phase) + 1) * 0.05 + sceneState.pulse * 0.06;
        } else if (item.type === "lattice") {
          item.mesh.material.emissiveIntensity =
            0.18 + (Math.sin(time * 1.6 * sceneState.energy + item.phase) + 1) * 0.11 + sceneState.pulse * 0.12;
          item.mesh.position.y = 3.42 + Math.sin(time * 0.55 * sceneState.energy + item.phase) * 0.04;
        } else if (item.type === "prism") {
          item.mesh.position.set(
            item.baseX + Math.sin(time * 0.72 * sceneState.energy + item.phase) * 0.1,
            item.baseY + Math.cos(time * 0.9 * sceneState.energy + item.phase) * 0.08,
            item.baseZ + Math.sin(time * 0.65 * sceneState.energy + item.phase) * 0.06
          );
          item.mesh.rotation.y += 0.01 * sceneState.energy;
          item.mesh.rotation.x = Math.sin(time * 0.8 * sceneState.energy + item.phase) * 0.18;
          item.mesh.material.emissiveIntensity = 0.28 + sceneState.pulse * 0.42;
        } else if (item.type === "curtain") {
          item.mesh.position.y = item.baseY + Math.sin(time * 0.42 * sceneState.energy + item.phase) * 0.09;
          item.mesh.material.opacity =
            (0.07 + (Math.sin(time * 0.9 * sceneState.energy + item.phase) + 1) * 0.03 + sceneState.pulse * 0.03) *
            blend;
        } else if (item.type === "points") {
          item.field.update(time, sceneState.density, sceneState.energy, blend);
        } else if (item.type === "mist") {
          item.field.update(time * 0.58, sceneState.density * 0.86, sceneState.energy * 0.82, blend);
        }
      });
    });
  }

  function createDesertEnvironment() {
    const group = new THREE.Group();
    const dynamic = [];

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(3.9, 4.15, 0.18, 64),
      new THREE.MeshStandardMaterial({
        color: "#25160f",
        roughness: 0.74,
        metalness: 0.04,
        emissive: "#422414",
        emissiveIntensity: 0.22
      })
    );
    group.add(base);

    const saltPlate = new THREE.Mesh(
      new THREE.CircleGeometry(2.85, 40),
      new THREE.MeshStandardMaterial({
        color: "#3a2316",
        roughness: 0.12,
        metalness: 0.08,
        emissive: "#5a3120",
        emissiveIntensity: 0.24
      })
    );
    saltPlate.rotation.x = -Math.PI / 2;
    saltPlate.position.y = 0.1;
    group.add(saltPlate);
    dynamic.push({ type: "salt", mesh: saltPlate, phase: 0.2 });

    const sun = new THREE.Mesh(
      new THREE.CircleGeometry(2.2, 48),
      new THREE.MeshBasicMaterial({
        color: "#ffd18f",
        transparent: true,
        opacity: 0.18
      })
    );
    sun.position.set(0, 4.9, -8.8);
    group.add(sun);

    for (let index = 0; index < 3; index += 1) {
      const dune = createRibbon(9.2 + index * 1.3, 1.8 + index * 0.35, index * 1.2, "#ffd4a0", 0.06 + index * 0.03);
      dune.position.set(index === 0 ? -0.8 : 0.75, 0.55 + index * 0.28, -1.6 - index * 1.15);
      dune.rotation.x = -0.18;
      dune.rotation.y = index === 1 ? 0.55 : 1.15 + index * 0.22;
      group.add(dune);
      dynamic.push({
        type: "dune",
        mesh: dune,
        baseY: dune.position.y,
        phase: Math.random() * Math.PI * 2
      });
    }

    const finMaterial = new THREE.MeshStandardMaterial({
      color: "#26170f",
      roughness: 0.24,
      metalness: 0.24,
      emissive: "#ff9d50",
      emissiveIntensity: 0.2
    });

    for (let index = 0; index < 5; index += 1) {
      const height = 2.4 + index * 0.18;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, height, 1.55 - index * 0.12), finMaterial.clone());
      fin.position.set(-2.2 + index * 1.05, height / 2, -0.8 + Math.sin(index * 0.8) * 0.28);
      fin.rotation.z = 0.12 + index * 0.03;
      fin.rotation.y = -0.34 + index * 0.12;
      group.add(fin);
      dynamic.push({
        type: "fin",
        mesh: fin,
        baseRotY: fin.rotation.y,
        baseRotZ: fin.rotation.z,
        phase: index * 0.48
      });
    }

    const stoneMaterial = new THREE.MeshStandardMaterial({
      color: "#5f3a24",
      roughness: 0.5,
      metalness: 0.06,
      emissive: "#7a4b28",
      emissiveIntensity: 0.14
    });

    for (let index = 0; index < 7; index += 1) {
      const height = 0.65 + Math.random() * 1.25;
      const angle = Math.PI * 0.2 + (index / 7) * Math.PI * 1.3;
      const radius = 1.5 + Math.random() * 1.45;
      const stone = new THREE.Mesh(
        new THREE.BoxGeometry(0.26 + Math.random() * 0.1, height, 0.46 + Math.random() * 0.24),
        stoneMaterial.clone()
      );
      stone.position.set(Math.cos(angle) * radius, height / 2, Math.sin(angle) * radius);
      stone.rotation.y = angle * 0.8;
      stone.rotation.z = (Math.random() - 0.5) * 0.18;
      group.add(stone);
      dynamic.push({ type: "stone", mesh: stone, phase: index * 0.44 });
    }

    const mirage = createRibbon(8.4, 2.8, 2.4, "#ffe7c4", 0.08);
    mirage.position.set(0.2, 1.2, -0.4);
    mirage.rotation.y = 0.18;
    mirage.rotation.x = 0.12;
    group.add(mirage);
    dynamic.push({ type: "mirage", mesh: mirage, baseY: mirage.position.y, phase: 0.6 });

    for (let index = 0; index < 3; index += 1) {
      const beacon = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 1.1 + index * 0.2, 0.08),
        new THREE.MeshBasicMaterial({
          color: index === 0 ? "#ffc16f" : "#ff9955",
          transparent: true,
          opacity: 0.34
        })
      );
      beacon.position.set(1.15 + index * 0.55, beacon.geometry.parameters.height / 2, 1.1 - index * 0.4);
      group.add(beacon);
      dynamic.push({ type: "beacon", mesh: beacon, phase: index * 0.75 });
    }

    const dust = createDriftPoints({
      count: 340,
      spreadX: 12,
      spreadY: 5.8,
      spreadZ: 12,
      size: 0.1,
      opacity: 0.34,
      palette: ["#ffdfb0", "#ffbc76", "#f8a24e"],
      motion: "embers"
    });
    group.add(dust.points);
    dynamic.push({ type: "points", field: dust });

    const heat = createDriftPoints({
      count: 160,
      spreadX: 7,
      spreadY: 2.6,
      spreadZ: 7,
      size: 0.16,
      opacity: 0.14,
      palette: ["#fff1d1", "#ffd7a0", "#ffb464"],
      motion: "snow"
    });
    heat.points.position.y = 0.6;
    group.add(heat.points);
    dynamic.push({ type: "heat", field: heat });

    return finalizeEnvironment(group, (time, sceneState) => {
      const blend = getBlend(sceneState);
      sun.material.opacity =
        (0.12 + (Math.sin(time * 0.42 * sceneState.energy) + 1) * 0.03 + sceneState.pulse * 0.02) * blend;

      dynamic.forEach((item) => {
        if (item.type === "salt") {
          item.mesh.material.emissiveIntensity =
            0.14 + (Math.sin(time * 0.85 * sceneState.energy + item.phase) + 1) * 0.04 + sceneState.pulse * 0.08;
        } else if (item.type === "dune") {
          item.mesh.position.y = item.baseY + Math.sin(time * 0.18 * sceneState.energy + item.phase) * 0.06;
          item.mesh.rotation.z = Math.sin(time * 0.22 * sceneState.energy + item.phase) * 0.04;
          item.mesh.material.opacity =
            (0.05 + (Math.sin(time * 0.35 * sceneState.energy + item.phase) + 1) * 0.025) * blend;
        } else if (item.type === "fin") {
          item.mesh.rotation.y = item.baseRotY + Math.sin(time * 0.45 * sceneState.energy + item.phase) * 0.08;
          item.mesh.rotation.z = item.baseRotZ + Math.cos(time * 0.32 * sceneState.energy + item.phase) * 0.04;
          item.mesh.material.emissiveIntensity =
            0.16 + (Math.sin(time * 1.1 * sceneState.energy + item.phase) + 1) * 0.08 + sceneState.pulse * 0.1;
        } else if (item.type === "stone") {
          item.mesh.material.emissiveIntensity =
            0.14 + (Math.sin(time * 1.2 * sceneState.energy + item.phase) + 1) * 0.07 + sceneState.pulse * 0.08;
        } else if (item.type === "mirage") {
          item.mesh.position.y = item.baseY + Math.sin(time * 0.28 * sceneState.energy + item.phase) * 0.08;
          item.mesh.material.opacity =
            (0.05 + (Math.sin(time * 0.52 * sceneState.energy + item.phase) + 1) * 0.03 + sceneState.pulse * 0.02) *
            blend;
        } else if (item.type === "beacon") {
          item.mesh.material.opacity =
            (0.22 + (Math.sin(time * 1.5 * sceneState.energy + item.phase) + 1) * 0.08 + sceneState.pulse * 0.08) *
            blend;
        } else if (item.type === "points") {
          item.field.update(time, sceneState.density, sceneState.energy, blend);
        } else if (item.type === "heat") {
          item.field.update(time * 0.8, sceneState.density * 0.92, sceneState.energy * 0.9, blend);
        }
      });
    });
  }

  function createUnderseaEnvironment() {
    const group = new THREE.Group();
    const dynamic = [];

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 4.05, 0.18, 64),
      new THREE.MeshStandardMaterial({
        color: "#07111a",
        roughness: 0.24,
        metalness: 0.1,
        emissive: "#0d2a3a",
        emissiveIntensity: 0.28
      })
    );
    group.add(base);

    const trench = new THREE.Mesh(
      new THREE.CylinderGeometry(2.25, 2.7, 0.12, 48),
      new THREE.MeshStandardMaterial({
        color: "#0d1b28",
        roughness: 0.18,
        metalness: 0.08,
        emissive: "#123143",
        emissiveIntensity: 0.16
      })
    );
    trench.position.y = 0.08;
    group.add(trench);

    const pearl = new THREE.Mesh(
      new THREE.SphereGeometry(0.58, 28, 28),
      new THREE.MeshPhysicalMaterial({
        color: "#cdf8ff",
        roughness: 0.04,
        metalness: 0.04,
        transmission: 0.62,
        transparent: true,
        opacity: 0.84,
        emissive: "#5cc7e8",
        emissiveIntensity: 0.28
      })
    );
    pearl.position.y = 1.12;
    group.add(pearl);
    dynamic.push({ type: "pearl", mesh: pearl, baseY: pearl.position.y, phase: 0.4 });

    const buttressMaterial = new THREE.MeshStandardMaterial({
      color: "#173140",
      roughness: 0.52,
      metalness: 0.08,
      emissive: "#24556a",
      emissiveIntensity: 0.14
    });

    for (let index = 0; index < 6; index += 1) {
      const angle = (index / 6) * Math.PI * 2 + 0.22;
      const height = 2.35 + Math.random() * 0.65;
      const buttress = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, height, 0.85 + Math.random() * 0.28),
        buttressMaterial.clone()
      );
      buttress.position.set(Math.cos(angle) * 2.18, height / 2, Math.sin(angle) * 2.18);
      buttress.rotation.y = angle + Math.PI / 2;
      buttress.rotation.z = (index % 2 === 0 ? -1 : 1) * 0.26;
      group.add(buttress);
      dynamic.push({
        type: "buttress",
        mesh: buttress,
        baseRotZ: buttress.rotation.z,
        phase: index * 0.52
      });
    }

    const shelfMaterial = new THREE.MeshStandardMaterial({
      color: "#113042",
      roughness: 0.36,
      metalness: 0.08,
      emissive: "#225268",
      emissiveIntensity: 0.1
    });

    [
      [-1.8, 0.52, -1.2, 1.1, 0.2],
      [1.65, 0.42, -0.6, -0.9, 0.16],
      [-0.55, 0.36, 1.65, 0.55, -0.18]
    ].forEach(([x, y, z, ry, rz], index) => {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.1, 0.62), shelfMaterial.clone());
      shelf.position.set(x, y, z);
      shelf.rotation.y = ry;
      shelf.rotation.z = rz;
      group.add(shelf);
      dynamic.push({ type: "shelf", mesh: shelf, phase: index * 0.7 });
    });

    for (let index = 0; index < 3; index += 1) {
      const caustic = createRibbon(6.5 + index * 0.8, 2.4 + index * 0.25, index * 1.2 + 0.8, "#9fe4ff", 0.08 + index * 0.03);
      caustic.position.set(0, 3.15 + index * 0.36, 0);
      caustic.rotation.x = -Math.PI / 2 + 0.06;
      caustic.rotation.y = index * 0.7;
      group.add(caustic);
      dynamic.push({
        type: "caustic",
        mesh: caustic,
        baseY: caustic.position.y,
        phase: index * 0.64
      });
    }

    const bubbles = createDriftPoints({
      count: 360,
      spreadX: 9,
      spreadY: 8.6,
      spreadZ: 9,
      size: 0.1,
      opacity: 0.42,
      palette: ["#dffcff", "#9ddcff", "#a5b6ff"],
      motion: "spores"
    });
    bubbles.points.position.y = 1.45;
    group.add(bubbles.points);
    dynamic.push({ type: "points", field: bubbles });

    const jellyMaterial = new THREE.SpriteMaterial({
      map: SOFT_TEXTURE,
      color: "#aef5ff",
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    for (let index = 0; index < 7; index += 1) {
      const sprite = new THREE.Sprite(jellyMaterial.clone());
      sprite.scale.setScalar(0.42 + Math.random() * 0.18);
      group.add(sprite);
      dynamic.push({
        type: "jelly",
        mesh: sprite,
        radius: 1.15 + Math.random() * 2.2,
        height: 0.9 + Math.random() * 2.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.18 + Math.random() * 0.26
      });
    }

    return finalizeEnvironment(group, (time, sceneState) => {
      const blend = getBlend(sceneState);

      dynamic.forEach((item) => {
        if (item.type === "pearl") {
          item.mesh.position.y = item.baseY + Math.sin(time * 0.72 * sceneState.energy + item.phase) * 0.1;
          item.mesh.rotation.y += 0.004 * sceneState.energy;
          item.mesh.material.emissiveIntensity = 0.24 + sceneState.pulse * 0.28;
        } else if (item.type === "buttress") {
          item.mesh.rotation.z = item.baseRotZ + Math.sin(time * 0.34 * sceneState.energy + item.phase) * 0.05;
          item.mesh.material.emissiveIntensity =
            0.1 + (Math.sin(time * 0.82 * sceneState.energy + item.phase) + 1) * 0.05 + sceneState.pulse * 0.05;
        } else if (item.type === "shelf") {
          item.mesh.material.emissiveIntensity =
            0.06 + (Math.sin(time * 0.55 * sceneState.energy + item.phase) + 1) * 0.03 + sceneState.pulse * 0.04;
        } else if (item.type === "caustic") {
          item.mesh.position.y = item.baseY + Math.sin(time * 0.22 * sceneState.energy + item.phase) * 0.08;
          item.mesh.rotation.z = Math.sin(time * 0.18 * sceneState.energy + item.phase) * 0.12;
          item.mesh.material.opacity =
            (0.08 + (Math.sin(time * 0.45 * sceneState.energy + item.phase) + 1) * 0.04 + sceneState.pulse * 0.03) *
            blend;
        } else if (item.type === "points") {
          item.field.update(time * 0.88, sceneState.density, sceneState.energy * 0.86, blend);
        } else if (item.type === "jelly") {
          item.mesh.position.set(
            Math.cos(time * item.speed * sceneState.energy + item.phase) * item.radius,
            item.height + Math.sin(time * item.speed * 1.5 * sceneState.energy + item.phase) * 0.18,
            Math.sin(time * item.speed * 1.2 * sceneState.energy + item.phase) * item.radius
          );
          item.mesh.material.opacity =
            (0.24 + (Math.sin(time * 1.4 * sceneState.energy + item.phase) + 1) * 0.1 + sceneState.pulse * 0.04) *
            blend;
        }
      });
    });
  }

  function createSolarEnvironment() {
    const group = new THREE.Group();
    const dynamic = [];

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.45, 0.18, 64),
      new THREE.MeshStandardMaterial({
        color: "#160d0b",
        roughness: 0.24,
        metalness: 0.2,
        emissive: "#31140b",
        emissiveIntensity: 0.24
      })
    );
    group.add(base);

    const midTier = new THREE.Mesh(
      new THREE.CylinderGeometry(2.85, 3.1, 0.24, 48),
      new THREE.MeshStandardMaterial({
        color: "#24120d",
        roughness: 0.16,
        metalness: 0.18,
        emissive: "#582514",
        emissiveIntensity: 0.2
      })
    );
    midTier.position.y = 0.18;
    group.add(midTier);

    const upperTier = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.8, 0.16, 32),
      new THREE.MeshStandardMaterial({
        color: "#32170f",
        roughness: 0.12,
        metalness: 0.18,
        emissive: "#7e3618",
        emissiveIntensity: 0.24
      })
    );
    upperTier.position.y = 0.38;
    group.add(upperTier);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 28, 28),
      new THREE.MeshStandardMaterial({
        color: "#ffd392",
        roughness: 0.06,
        metalness: 0.08,
        emissive: "#ffad52",
        emissiveIntensity: 1.2
      })
    );
    core.position.y = 1.2;
    group.add(core);
    dynamic.push({ type: "core", mesh: core, baseY: core.position.y, phase: 0.4 });

    const lensMaterial = new THREE.MeshBasicMaterial({
      color: "#ffdca0",
      transparent: true,
      opacity: 0.2
    });

    for (let index = 0; index < 3; index += 1) {
      const lens = new THREE.Mesh(
        new THREE.TorusGeometry(1 + index * 0.62, 0.04 + index * 0.006, 14, 120),
        lensMaterial.clone()
      );
      lens.position.y = 1.18 + index * 0.46;
      lens.rotation.x = Math.PI / 2 - 0.26 + index * 0.12;
      lens.rotation.y = index * 0.74;
      group.add(lens);
      dynamic.push({
        type: "lens",
        mesh: lens,
        baseY: lens.position.y,
        direction: index % 2 === 0 ? 1 : -1,
        phase: index * 0.7
      });
    }

    const mirrorMaterial = new THREE.MeshPhysicalMaterial({
      color: "#ffe4b1",
      roughness: 0.06,
      metalness: 0.1,
      transmission: 0.78,
      transparent: true,
      opacity: 0.8,
      emissive: "#ffbf64",
      emissiveIntensity: 0.18
    });

    for (let index = 0; index < 6; index += 1) {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.06, 0.48), mirrorMaterial.clone());
      group.add(mirror);
      dynamic.push({
        type: "mirror",
        mesh: mirror,
        radius: 1.9 + (index % 3) * 0.44,
        height: 1.35 + (index % 2) * 0.62,
        phase: index * (Math.PI / 3),
        speed: 0.18 + (index % 3) * 0.04
      });
    }

    for (let index = 0; index < 4; index += 1) {
      const blade = createRibbon(4.8 + index * 0.5, 1.4, index * 1.3 + 0.5, "#ffd8a0", 0.08 + index * 0.02);
      blade.position.set(0, 1.55 + index * 0.24, 0);
      blade.rotation.y = index * (Math.PI / 2) * 0.5;
      blade.rotation.x = index % 2 === 0 ? 0.12 : -0.12;
      group.add(blade);
      dynamic.push({
        type: "blade",
        mesh: blade,
        baseY: blade.position.y,
        phase: index * 0.9
      });
    }

    const sun = new THREE.Mesh(
      new THREE.CircleGeometry(2.05, 48),
      new THREE.MeshBasicMaterial({
        color: "#ffd89e",
        transparent: true,
        opacity: 0.16
      })
    );
    sun.position.set(0, 5.1, -9.1);
    group.add(sun);

    const flares = createDriftPoints({
      count: 360,
      spreadX: 10,
      spreadY: 7,
      spreadZ: 10,
      size: 0.11,
      opacity: 0.44,
      palette: ["#fff2c3", "#ffb96d", "#ff8d52"],
      motion: "embers"
    });
    group.add(flares.points);
    dynamic.push({ type: "points", field: flares });

    const sparks = createDriftPoints({
      count: 180,
      spreadX: 12,
      spreadY: 8,
      spreadZ: 12,
      size: 0.07,
      opacity: 0.22,
      palette: ["#fff9dc", "#ffd9a1", "#ffc26a"],
      motion: "stars"
    });
    group.add(sparks.points);
    dynamic.push({ type: "sparks", field: sparks });

    return finalizeEnvironment(group, (time, sceneState) => {
      const blend = getBlend(sceneState);
      sun.material.opacity =
        (0.12 + (Math.sin(time * 0.5 * sceneState.energy) + 1) * 0.03 + sceneState.pulse * 0.02) * blend;

      dynamic.forEach((item) => {
        if (item.type === "core") {
          const scale = 1 + Math.sin(time * 1.2 * sceneState.energy + item.phase) * 0.05 + sceneState.pulse * 0.04;
          item.mesh.position.y = item.baseY + Math.sin(time * 0.75 * sceneState.energy + item.phase) * 0.07;
          item.mesh.scale.setScalar(scale);
          item.mesh.material.emissiveIntensity = 0.94 + sceneState.pulse * 0.48;
        } else if (item.type === "lens") {
          item.mesh.position.y = item.baseY + Math.sin(time * 0.4 * sceneState.energy + item.phase) * 0.05;
          item.mesh.rotation.z += 0.0034 * sceneState.energy * item.direction;
          item.mesh.material.opacity = (0.14 + sceneState.pulse * 0.08) * blend;
        } else if (item.type === "mirror") {
          item.mesh.position.set(
            Math.cos(time * item.speed * sceneState.energy + item.phase) * item.radius,
            item.height + Math.sin(time * item.speed * 1.3 * sceneState.energy + item.phase) * 0.14,
            Math.sin(time * item.speed * sceneState.energy + item.phase) * item.radius
          );
          item.mesh.lookAt(0, 1.4, 0);
          item.mesh.rotation.z += 0.24;
          item.mesh.material.emissiveIntensity =
            0.12 + (Math.sin(time * 1.35 * sceneState.energy + item.phase) + 1) * 0.06 + sceneState.pulse * 0.12;
        } else if (item.type === "blade") {
          item.mesh.position.y = item.baseY + Math.sin(time * 0.52 * sceneState.energy + item.phase) * 0.06;
          item.mesh.material.opacity =
            (0.07 + (Math.sin(time * 0.86 * sceneState.energy + item.phase) + 1) * 0.03 + sceneState.pulse * 0.04) *
            blend;
        } else if (item.type === "points") {
          item.field.update(time, sceneState.density, sceneState.energy, blend);
        } else if (item.type === "sparks") {
          item.field.update(time * 0.72, sceneState.density * 0.88, sceneState.energy * 0.9, blend);
        }
      });
    });
  }

  const ENVIRONMENTS = {
    aurora: {
      name: "Aurora Basin",
      ambienceName: "Glacial Choir",
      description: "Frozen spires, curtain light, and suspended snow.",
      cameraTarget: { x: 0, y: 1.4, z: 0 },
      audio: {
        droneFreq: 82,
        upperRatio: 2,
        droneType: "sine",
        upperType: "triangle",
        droneGain: 0.025,
        upperGain: 0.01,
        noiseGain: 0.003,
        filterFreq: 950,
        delayWet: 0.12,
        bpm: 54,
        padNotes: ["D4", "A4", "E5", "F#5"],
        accentNotes: ["A5", "D6", "E6"],
        textureNotes: ["E5", "A5", "D6"],
        padDuration: "2n",
        padVelocity: 0.16,
        padEvery: 2,
        accentEvery: 4,
        textureEvery: 6,
        accentKind: "bell"
      },
      atmosphere: {
        background: "#081220",
        fog: "#0c1730",
        fogDensity: 0.036,
        ambientColor: "#7d9ce4",
        ambientIntensity: 0.64,
        keyColor: "#b1edff",
        keyIntensity: 1.12,
        keyPosition: { x: 5.5, y: 8, z: 3.5 },
        rimColor: "#7cf3ff",
        rimIntensity: 1.15,
        rimPosition: { x: -5.5, y: 3.2, z: -5.8 }
      },
      builder: createAuroraEnvironment
    },
    ember: {
      name: "Ember Monolith",
      ambienceName: "Magma Relay",
      description: "Volcanic geometry, ash drift, and severe heat halos.",
      cameraTarget: { x: 0, y: 1.55, z: 0 },
      audio: {
        droneFreq: 48,
        upperRatio: 1.5,
        droneType: "triangle",
        upperType: "square",
        droneGain: 0.028,
        upperGain: 0.008,
        noiseGain: 0.006,
        filterFreq: 420,
        delayWet: 0.09,
        bpm: 68,
        padNotes: ["C3", "G3", "Bb3", "D4"],
        accentNotes: ["C5", "G4"],
        textureNotes: ["G4", "Bb4", "D5"],
        padDuration: "4n",
        padVelocity: 0.14,
        padEvery: 2,
        accentEvery: 2,
        textureEvery: 4,
        accentKind: "metal"
      },
      atmosphere: {
        background: "#170c0b",
        fog: "#24100b",
        fogDensity: 0.044,
        ambientColor: "#8f5a4d",
        ambientIntensity: 0.54,
        keyColor: "#ffb36c",
        keyIntensity: 1.18,
        keyPosition: { x: 4.5, y: 6.8, z: 5.5 },
        rimColor: "#ff6b39",
        rimIntensity: 1.35,
        rimPosition: { x: -4, y: 2.5, z: -6 }
      },
      builder: createEmberEnvironment
    },
    garden: {
      name: "Biolume Garden",
      ambienceName: "Photosynthetic Drift",
      description: "Living pods, spores, fireflies, and soft bioelectric glow.",
      cameraTarget: { x: 0, y: 1.45, z: 0 },
      audio: {
        droneFreq: 96,
        upperRatio: 1.25,
        droneType: "sine",
        upperType: "sawtooth",
        droneGain: 0.02,
        upperGain: 0.006,
        noiseGain: 0.0025,
        filterFreq: 1320,
        delayWet: 0.17,
        bpm: 74,
        padNotes: ["F4", "A4", "C5", "E5"],
        accentNotes: ["G5", "C6", "A5"],
        textureNotes: ["E5", "G5", "A5"],
        padDuration: "2n",
        padVelocity: 0.15,
        padEvery: 2,
        accentEvery: 3,
        textureEvery: 5,
        accentKind: "pluck"
      },
      atmosphere: {
        background: "#051117",
        fog: "#0b1c26",
        fogDensity: 0.04,
        ambientColor: "#66b3aa",
        ambientIntensity: 0.58,
        keyColor: "#b4ffe7",
        keyIntensity: 1.04,
        keyPosition: { x: 3.8, y: 7.2, z: 5.4 },
        rimColor: "#7d8cff",
        rimIntensity: 1.08,
        rimPosition: { x: -5.5, y: 2.8, z: -5.4 }
      },
      builder: createGardenEnvironment
    },
    nebula: {
      name: "Nebula Archive",
      ambienceName: "Memory Spiral",
      description: "Spiral light, crystal orbit, and archival void.",
      cameraTarget: { x: 0, y: 1.25, z: 0 },
      audio: {
        droneFreq: 66,
        upperRatio: 2.5,
        droneType: "sine",
        upperType: "triangle",
        droneGain: 0.022,
        upperGain: 0.008,
        noiseGain: 0.0016,
        filterFreq: 1180,
        delayWet: 0.2,
        bpm: 52,
        padNotes: ["E4", "B4", "D5", "G5"],
        accentNotes: ["B5", "D6", "G6"],
        textureNotes: ["G5", "B5", "D6"],
        padDuration: "2n",
        padVelocity: 0.18,
        padEvery: 2,
        accentEvery: 4,
        textureEvery: 5,
        accentKind: "bell"
      },
      atmosphere: {
        background: "#080814",
        fog: "#101025",
        fogDensity: 0.03,
        ambientColor: "#8791d6",
        ambientIntensity: 0.56,
        keyColor: "#bcd5ff",
        keyIntensity: 1.02,
        keyPosition: { x: 5.8, y: 6.5, z: 4.8 },
        rimColor: "#d274ff",
        rimIntensity: 1.18,
        rimPosition: { x: -4.8, y: 3.1, z: -5.8 }
      },
      builder: createNebulaEnvironment
    },
    monsoon: {
      name: "Monsoon Atrium",
      ambienceName: "Rain Lattice",
      description: "Suspended conductor grid, runoff channels, and hanging prisms.",
      cameraTarget: { x: 0, y: 2.1, z: 0 },
      audio: {
        droneFreq: 58,
        upperRatio: 1.75,
        droneType: "triangle",
        upperType: "sine",
        droneGain: 0.02,
        upperGain: 0.006,
        noiseGain: 0.0048,
        filterFreq: 820,
        delayWet: 0.17,
        bpm: 66,
        padNotes: ["D4", "F4", "A4", "C5"],
        accentNotes: ["A5", "C6", "D6"],
        textureNotes: ["F5", "A5", "C6"],
        padDuration: "2n",
        padVelocity: 0.15,
        padEvery: 2,
        accentEvery: 3,
        textureEvery: 4,
        accentKind: "bell"
      },
      atmosphere: {
        background: "#06111b",
        fog: "#102032",
        fogDensity: 0.047,
        ambientColor: "#6f8dab",
        ambientIntensity: 0.58,
        keyColor: "#d5eeff",
        keyIntensity: 1.12,
        keyPosition: { x: 4.6, y: 8.1, z: 4.9 },
        rimColor: "#7cb8ff",
        rimIntensity: 1.28,
        rimPosition: { x: -5.2, y: 2.9, z: -5.1 }
      },
      builder: createMonsoonEnvironment
    },
    desert: {
      name: "Desert Array",
      ambienceName: "Silt Harmonic",
      description: "Tilted reflector fins, dune shadows, and mirage shimmer.",
      cameraTarget: { x: 0.25, y: 1.08, z: -0.35 },
      audio: {
        droneFreq: 52,
        upperRatio: 1.4,
        droneType: "triangle",
        upperType: "square",
        droneGain: 0.024,
        upperGain: 0.007,
        noiseGain: 0.0036,
        filterFreq: 560,
        delayWet: 0.06,
        bpm: 58,
        padNotes: ["D3", "A3", "C4", "F4"],
        accentNotes: ["D5", "F5", "A5"],
        textureNotes: ["A4", "C5", "F5"],
        padDuration: "2n",
        padVelocity: 0.14,
        padEvery: 2,
        accentEvery: 3,
        textureEvery: 5,
        accentKind: "pluck"
      },
      atmosphere: {
        background: "#170f0b",
        fog: "#321a10",
        fogDensity: 0.04,
        ambientColor: "#9e7654",
        ambientIntensity: 0.52,
        keyColor: "#ffd59a",
        keyIntensity: 1.14,
        keyPosition: { x: 5.8, y: 7.2, z: 3.8 },
        rimColor: "#ff9950",
        rimIntensity: 1.1,
        rimPosition: { x: -5.4, y: 2.2, z: -4.8 }
      },
      builder: createDesertEnvironment
    },
    undersea: {
      name: "Undersea Vault",
      ambienceName: "Pressure Choir",
      description: "Tilted buttresses, drifting jellies, and caustic sheets.",
      cameraTarget: { x: 0, y: 1.45, z: 0 },
      audio: {
        droneFreq: 74,
        upperRatio: 2.1,
        droneType: "sine",
        upperType: "triangle",
        droneGain: 0.018,
        upperGain: 0.007,
        noiseGain: 0.0022,
        filterFreq: 1340,
        delayWet: 0.21,
        bpm: 54,
        padNotes: ["C4", "Eb4", "G4", "Bb4"],
        accentNotes: ["G5", "Bb5", "C6"],
        textureNotes: ["Eb5", "G5", "Bb5"],
        padDuration: "2n",
        padVelocity: 0.16,
        padEvery: 2,
        accentEvery: 4,
        textureEvery: 4,
        accentKind: "bell"
      },
      atmosphere: {
        background: "#04121a",
        fog: "#0a2a36",
        fogDensity: 0.048,
        ambientColor: "#4f95ab",
        ambientIntensity: 0.56,
        keyColor: "#c7f7ff",
        keyIntensity: 1,
        keyPosition: { x: 3.4, y: 7.8, z: 5.6 },
        rimColor: "#6fd4ff",
        rimIntensity: 1.12,
        rimPosition: { x: -5.6, y: 3.1, z: -5.2 }
      },
      builder: createUnderseaEnvironment
    },
    solar: {
      name: "Solar Cathedral",
      ambienceName: "Helio Processional",
      description: "Stepped altar, orbiting mirrors, and a radiant lens engine.",
      cameraTarget: { x: 0, y: 1.58, z: 0 },
      audio: {
        droneFreq: 60,
        upperRatio: 2.45,
        droneType: "sawtooth",
        upperType: "triangle",
        droneGain: 0.024,
        upperGain: 0.009,
        noiseGain: 0.003,
        filterFreq: 1040,
        delayWet: 0.17,
        bpm: 76,
        padNotes: ["E3", "B3", "D4", "G4"],
        accentNotes: ["B5", "D6", "E6"],
        textureNotes: ["G5", "B5", "D6"],
        padDuration: "2n",
        padVelocity: 0.16,
        padEvery: 2,
        accentEvery: 3,
        textureEvery: 4,
        accentKind: "metal"
      },
      atmosphere: {
        background: "#150907",
        fog: "#2d120d",
        fogDensity: 0.038,
        ambientColor: "#b07a54",
        ambientIntensity: 0.58,
        keyColor: "#ffe7b3",
        keyIntensity: 1.22,
        keyPosition: { x: 5.1, y: 7.6, z: 4.6 },
        rimColor: "#ffb062",
        rimIntensity: 1.24,
        rimPosition: { x: -5.1, y: 3.2, z: -5.2 }
      },
      builder: createSolarEnvironment
    }
  };

  AFRAME.registerComponent("environment-observatory", {
    init() {
      this.root = new THREE.Group();
      this.root.position.set(0, 0, 0);
      this.instances = {};
      this.activeId = null;
      this.active = null;
      this.transition = null;
      this.currentProfile = null;
      this.cameraEl = document.getElementById("sceneCamera");
      this.sceneEl = this.el.sceneEl;
      this.ambientLight = document.getElementById("ambientLight");
      this.keyLight = document.getElementById("keyLight");
      this.rimLight = document.getElementById("rimLight");
      this.currentTarget = vectorFromConfig(DEFAULT_TARGET);
      this.fromTarget = vectorFromConfig(DEFAULT_TARGET);
      this.toTarget = vectorFromConfig(DEFAULT_TARGET);
      this.tempTarget = new THREE.Vector3();
      this.pulse = 0;
      this.el.setObject3D("observatory", this.root);
      this.setEnvironment(AO.state.environmentId, true);
    },

    getInstance(id) {
      if (!this.instances[id]) {
        const instance = ENVIRONMENTS[id].builder();
        this.instances[id] = instance;
        this.root.add(instance.group);
      }
      return this.instances[id];
    },

    setEnvironment(id, immediate) {
      if (!ENVIRONMENTS[id]) return;

      if (this.transition) {
        const stableId = this.transition.toId;
        Object.entries(this.instances).forEach(([key, instance]) => {
          setGroupBlend(instance.group, key === stableId ? 1 : 0);
        });
        this.activeId = stableId;
        this.active = this.instances[stableId];
        this.currentTarget.copy(this.toTarget);
        this.transition = null;
      }

      const nextInstance = this.getInstance(id);
      const nextTarget = vectorFromConfig(ENVIRONMENTS[id].cameraTarget || DEFAULT_TARGET);

      if (!this.active || immediate) {
        Object.entries(this.instances).forEach(([key, instance]) => {
          setGroupBlend(instance.group, key === id ? 1 : 0);
        });
        this.activeId = id;
        this.active = nextInstance;
        this.currentProfile = ENVIRONMENTS[id].atmosphere;
        this.currentTarget.copy(nextTarget);
        this.fromTarget.copy(nextTarget);
        this.toTarget.copy(nextTarget);
        this.triggerPulse(immediate ? 0.28 : 0.65);
        return;
      }

      if (id === this.activeId) return;

      const previousId = this.activeId;
      const previousProfile = ENVIRONMENTS[previousId].atmosphere;
      const nextProfile = ENVIRONMENTS[id].atmosphere;

      this.transition = {
        fromId: previousId,
        toId: id,
        fromProfile: previousProfile,
        toProfile: nextProfile,
        progress: 0,
        duration: 1.2
      };

      this.fromTarget.copy(this.currentTarget);
      this.toTarget.copy(nextTarget);
      setGroupBlend(this.getInstance(previousId).group, 1);
      setGroupBlend(nextInstance.group, 0);
      this.activeId = id;
      this.active = nextInstance;
      this.currentProfile = nextProfile;
      this.triggerPulse(0.88);
    },

    setModifier() {
      this.triggerPulse(0.48);
    },

    setSceneState() {
      this.triggerPulse(0.34);
    },

    triggerPulse(strength) {
      this.pulse = Math.max(this.pulse, strength);
    },

    applyCameraTarget(target) {
      if (!this.cameraEl) return;
      const orbitComponent = this.cameraEl.components["orbit-controls"];

      if (orbitComponent && orbitComponent.controls) {
        orbitComponent.controls.target.copy(target);
        orbitComponent.controls.update();
      } else {
        this.cameraEl.setAttribute("orbit-controls", "target", vectorToString(target));
      }
    },

    applyAtmosphereBlend(fromProfile, toProfile, amount, resolvedState) {
      const modifier = resolvedState.modifier;
      const background = tintColor(
        fromProfile.background,
        toProfile.background,
        amount,
        modifier.backgroundTint,
        modifier.backgroundMix,
        modifier.backgroundScale
      );
      const fog = tintColor(
        fromProfile.fog,
        toProfile.fog,
        amount,
        modifier.fogTint,
        modifier.fogMix,
        modifier.fogScale
      );

      this.sceneEl.setAttribute("background", `color: #${background.getHexString()}`);
      this.sceneEl.setAttribute(
        "fog",
        `type: exponential; color: #${fog.getHexString()}; density: ${lerpNumber(
          fromProfile.fogDensity,
          toProfile.fogDensity,
          amount
        ) * modifier.fog * (0.92 + (resolvedState.density - 1) * 0.16)}`
      );

      const pulseBoost = this.pulse;
      const ambientColor = tintColor(
        fromProfile.ambientColor,
        toProfile.ambientColor,
        amount,
        modifier.fogTint,
        modifier.fogMix * 0.25,
        1
      );
      const keyColor = tintColor(
        fromProfile.keyColor,
        toProfile.keyColor,
        amount,
        modifier.backgroundTint,
        modifier.backgroundMix * 0.18,
        1
      );
      const rimColor = tintColor(
        fromProfile.rimColor,
        toProfile.rimColor,
        amount,
        modifier.backgroundTint,
        modifier.backgroundMix * 0.24,
        1
      );

      if (this.ambientLight) {
        this.ambientLight.setAttribute(
          "light",
          `type: ambient; color: #${ambientColor.getHexString()}; intensity: ${lerpNumber(
            fromProfile.ambientIntensity,
            toProfile.ambientIntensity,
            amount
          ) * modifier.ambient * (0.86 + resolvedState.energy * 0.18) + pulseBoost * 0.12}`
        );
      }

      if (this.keyLight) {
        const keyPosition = new THREE.Vector3().lerpVectors(
          vectorFromConfig(fromProfile.keyPosition),
          vectorFromConfig(toProfile.keyPosition),
          amount
        );
        this.keyLight.setAttribute(
          "light",
          `type: directional; color: #${keyColor.getHexString()}; intensity: ${lerpNumber(
            fromProfile.keyIntensity,
            toProfile.keyIntensity,
            amount
          ) * modifier.key * (0.9 + resolvedState.energy * 0.2) + pulseBoost * 0.22}`
        );
        this.keyLight.object3D.position.copy(keyPosition);
      }

      if (this.rimLight) {
        const rimPosition = new THREE.Vector3().lerpVectors(
          vectorFromConfig(fromProfile.rimPosition),
          vectorFromConfig(toProfile.rimPosition),
          amount
        );
        this.rimLight.setAttribute(
          "light",
          `type: point; color: #${rimColor.getHexString()}; intensity: ${lerpNumber(
            fromProfile.rimIntensity,
            toProfile.rimIntensity,
            amount
          ) * modifier.rim * (0.82 + resolvedState.density * 0.18) + pulseBoost * 0.28}; distance: 20`
        );
        this.rimLight.object3D.position.copy(rimPosition);
      }
    },

    tick(time, timeDelta) {
      const seconds = time * 0.001;
      const resolvedState = AO.getResolvedState();
      const modifier = resolvedState.modifier;
      const delta = (timeDelta || 16) * 0.001;
      this.pulse = Math.max(0, this.pulse - delta * 1.75);

      this.root.position.y = Math.sin(seconds * 0.55) * modifier.float;
      this.root.scale.setScalar(modifier.scale + Math.sin(seconds * 0.34) * modifier.breathe);

      if (this.transition) {
        this.transition.progress = clamp(this.transition.progress + delta / this.transition.duration, 0, 1);
        const eased = easeInOutCubic(this.transition.progress);
        const fromInstance = this.getInstance(this.transition.fromId);
        const toInstance = this.getInstance(this.transition.toId);

        setGroupBlend(fromInstance.group, 1 - eased);
        setGroupBlend(toInstance.group, eased);
        this.tempTarget.lerpVectors(this.fromTarget, this.toTarget, eased);
        this.applyCameraTarget(this.tempTarget);
        this.applyAtmosphereBlend(this.transition.fromProfile, this.transition.toProfile, eased, resolvedState);

        if (fromInstance.update) {
          fromInstance.update(seconds, Object.assign({}, resolvedState, { pulse: this.pulse, transition: 1 - eased }));
        }

        if (toInstance.update) {
          toInstance.update(seconds, Object.assign({}, resolvedState, { pulse: this.pulse, transition: eased }));
        }

        if (this.transition.progress >= 1) {
          const finishedFrom = this.getInstance(this.transition.fromId);
          setGroupBlend(finishedFrom.group, 0);
          this.currentTarget.copy(this.toTarget);
          this.transition = null;
        }
      } else if (this.active && this.currentProfile) {
        this.applyCameraTarget(this.currentTarget);
        this.applyAtmosphereBlend(this.currentProfile, this.currentProfile, 1, resolvedState);
        this.active.update(
          seconds,
          Object.assign({}, resolvedState, {
            pulse: this.pulse,
            transition: 1
          })
        );
      }
    }
  });

  AO.THREE = THREE;
  AO.DEFAULT_TARGET = DEFAULT_TARGET;
  AO.ENERGY_LEVELS = ENERGY_LEVELS;
  AO.DENSITY_LEVELS = DENSITY_LEVELS;
  AO.MODIFIERS = MODIFIERS;
  AO.ENVIRONMENTS = ENVIRONMENTS;
  AO.ORBIT_DEFAULTS =
    "target: 0 1.25 0; minDistance: 4; maxDistance: 22; initialPosition: 8 4.8 8; enableDamping: true; rotateSpeed: 0.8; autoRotate: true; autoRotateSpeed: 0.45";
  AO.pick = pick;
  AO.clamp = clamp;
  AO.titleCase = titleCase;
  AO.vectorToString = vectorToString;
  AO.getResolvedState = function getResolvedState() {
    const modifier = MODIFIERS[AO.state.modifier] || MODIFIERS.neutral;
    return {
      energy: (ENERGY_LEVELS[AO.state.energy] || 1) * modifier.energy,
      density: (DENSITY_LEVELS[AO.state.density] || 1) * modifier.density,
      modifier
    };
  };
})();
