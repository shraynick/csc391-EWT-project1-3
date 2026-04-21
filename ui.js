(function () {
  const AO = window.AtmosphereObservatory;
  let ui;

  function energyLabel(value) {
    return value === "medium" ? "Mid" : AO.titleCase(value);
  }

  function chooseDifferent(list, current) {
    if (list.length < 2) return current;
    let next = current;
    while (next === current) {
      next = AO.pick(list);
    }
    return next;
  }

  function getObservatory() {
    return ui.world.components["environment-observatory"];
  }

  function setEnvironment(id) {
    if (!AO.ENVIRONMENTS[id] || AO.state.environmentId === id) return;

    AO.state.environmentId = id;
    const observatory = getObservatory();
    if (observatory) {
      observatory.setEnvironment(id);
    }

    AO.audio.applyProfile();
    AO.audio.playWorldSwitch();
    syncInterface();
  }

  function setModifier(id) {
    if (!AO.MODIFIERS[id] || AO.state.modifier === id) return;

    AO.state.modifier = id;
    const observatory = getObservatory();
    if (observatory) {
      observatory.setModifier();
    }

    AO.audio.applyProfile();
    AO.audio.playUiTone(id === "storm" ? "B5" : id === "eclipse" ? "F5" : "G5", "32n", 0.1);
    syncInterface();
  }

  function setAutoRotate(enabled) {
    AO.state.autoRotate = enabled;
    ui.camera.setAttribute("orbit-controls", "autoRotate", enabled);

    AO.audio.playUiTone(enabled ? "A5" : "F5", "32n", 0.1);
    syncInterface();
  }

  function setEnergy(level) {
    if (!AO.ENERGY_LEVELS[level] || AO.state.energy === level) return;

    AO.state.energy = level;
    const observatory = getObservatory();
    if (observatory) {
      observatory.setSceneState();
    }

    AO.audio.applyProfile();
    AO.audio.playUiTone(level === "high" ? "B5" : level === "low" ? "E5" : "G5", "32n", 0.1);
    syncInterface();
  }

  function setDensity(level) {
    if (!AO.DENSITY_LEVELS[level] || AO.state.density === level) return;

    AO.state.density = level;
    const observatory = getObservatory();
    if (observatory) {
      observatory.setSceneState();
    }

    AO.audio.applyProfile();
    AO.audio.playUiTone(level === "dense" ? "C6" : level === "sparse" ? "D5" : "G5", "32n", 0.1);
    syncInterface();
  }

  async function toggleLoop() {
    await AO.audio.toggleLoop();
    syncInterface();
  }

  async function triggerPulse() {
    const observatory = getObservatory();
    if (observatory) {
      observatory.triggerPulse(1.15);
    }

    try {
      await AO.audio.triggerImpact();
    } catch (error) {
      console.warn("Pulse audio unavailable.", error);
    }

    syncInterface();
  }

  function updateMixer(key, value) {
    AO.state.mixer[key] = Number(value);
    AO.audio.applyProfile();
    syncInterface();
  }

  function shuffleScene() {
    const environmentIds = Object.keys(AO.ENVIRONMENTS);
    const modifierIds = Object.keys(AO.MODIFIERS);
    const energyIds = Object.keys(AO.ENERGY_LEVELS);
    const densityIds = Object.keys(AO.DENSITY_LEVELS);
    const nextEnvironment = chooseDifferent(environmentIds, AO.state.environmentId);
    const nextModifier = chooseDifferent(modifierIds, AO.state.modifier);

    AO.state.environmentId = nextEnvironment;
    AO.state.modifier = nextModifier;
    AO.state.energy = AO.pick(energyIds);
    AO.state.density = AO.pick(densityIds);

    const observatory = getObservatory();
    if (observatory) {
      observatory.setModifier();
      observatory.setSceneState();
      observatory.setEnvironment(nextEnvironment);
    }

    AO.audio.applyProfile();
    AO.audio.playWorldSwitch();
    AO.audio.playUiTone("B5", "16n", 0.12);
    syncInterface();
  }

  function syncInterface() {
    const environment = AO.ENVIRONMENTS[AO.state.environmentId];
    const modifier = AO.MODIFIERS[AO.state.modifier];

    ui.environmentButtons.forEach((button) => {
      const active = button.dataset.environment === AO.state.environmentId;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });

    ui.modifierButtons.forEach((button) => {
      const active = button.dataset.modifier === AO.state.modifier;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });

    ui.energyButtons.forEach((button) => {
      const active = button.dataset.energy === AO.state.energy;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });

    ui.densityButtons.forEach((button) => {
      const active = button.dataset.density === AO.state.density;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });

    ui.worldName.textContent = environment.name;
    ui.ambienceName.textContent = environment.ambienceName;
    ui.modifierStatus.textContent = modifier.name;
    ui.cameraMode.textContent = AO.state.autoRotate ? "Auto Drift" : "Manual Orbit";
    ui.audioStatus.textContent = AO.state.audioEnabled ? "Looping" : "Standby";
    ui.energyStatus.textContent = energyLabel(AO.state.energy);
    ui.densityStatus.textContent = AO.titleCase(AO.state.density);

    ui.audioToggle.classList.toggle("active", AO.state.audioEnabled);
    ui.audioToggle.setAttribute("aria-pressed", AO.state.audioEnabled ? "true" : "false");
    ui.audioToggle.querySelector("strong").textContent = AO.state.audioEnabled ? "Loop On" : "Loop Off";
    ui.audioToggle.querySelector("span").textContent = environment.ambienceName;

    ui.motionToggle.classList.toggle("active", AO.state.autoRotate);
    ui.motionToggle.setAttribute("aria-pressed", AO.state.autoRotate ? "true" : "false");
    ui.motionToggle.querySelector("strong").textContent = AO.state.autoRotate ? "Drift On" : "Drift Off";
    ui.motionToggle.querySelector("span").textContent = AO.state.autoRotate ? "Auto Orbit" : "Manual Orbit";

    ui.pulseButton.setAttribute("aria-pressed", "false");
    ui.pulseButton.querySelector("strong").textContent = "Pulse";
    ui.pulseButton.querySelector("span").textContent = AO.state.audioEnabled ? "Audio + Light" : "Light + Hit";

    ui.shuffleButton.setAttribute("aria-pressed", "false");
    ui.shuffleButton.querySelector("strong").textContent = "Shuffle";
    ui.shuffleButton.querySelector("span").textContent = `${modifier.name} Sweep`;

    ui.mixerInputs.forEach((input) => {
      const value = AO.state.mixer[input.dataset.mix];
      if (Number(input.value) !== value) {
        input.value = value;
      }
    });

    Object.entries(ui.mixerValues).forEach(([key, node]) => {
      node.textContent = `${AO.state.mixer[key]}%`;
    });
  }

  function bindInterface() {
    ui.environmentButtons.forEach((button) => {
      button.addEventListener("click", () => {
        setEnvironment(button.dataset.environment);
      });
    });

    ui.modifierButtons.forEach((button) => {
      button.addEventListener("click", () => {
        setModifier(button.dataset.modifier);
      });
    });

    ui.energyButtons.forEach((button) => {
      button.addEventListener("click", () => {
        setEnergy(button.dataset.energy);
      });
    });

    ui.densityButtons.forEach((button) => {
      button.addEventListener("click", () => {
        setDensity(button.dataset.density);
      });
    });

    ui.audioToggle.addEventListener("click", () => {
      toggleLoop();
    });

    ui.motionToggle.addEventListener("click", () => {
      setAutoRotate(!AO.state.autoRotate);
    });

    ui.pulseButton.addEventListener("click", () => {
      triggerPulse();
    });

    ui.shuffleButton.addEventListener("click", () => {
      shuffleScene();
    });

    ui.mixerInputs.forEach((input) => {
      input.addEventListener("input", () => {
        updateMixer(input.dataset.mix, input.value);
      });
    });
  }

  function captureUi() {
    ui = {
      scene: document.getElementById("scene"),
      world: document.getElementById("world"),
      camera: document.getElementById("sceneCamera"),
      environmentButtons: Array.from(document.querySelectorAll("[data-environment]")),
      modifierButtons: Array.from(document.querySelectorAll("[data-modifier]")),
      energyButtons: Array.from(document.querySelectorAll("[data-energy]")),
      densityButtons: Array.from(document.querySelectorAll("[data-density]")),
      mixerInputs: Array.from(document.querySelectorAll("[data-mix]")),
      mixerValues: {
        drone: document.querySelector('[data-mix-value="drone"]'),
        texture: document.querySelector('[data-mix-value="texture"]'),
        noise: document.querySelector('[data-mix-value="noise"]'),
        impacts: document.querySelector('[data-mix-value="impacts"]'),
        space: document.querySelector('[data-mix-value="space"]')
      },
      audioToggle: document.getElementById("audioToggle"),
      motionToggle: document.getElementById("motionToggle"),
      pulseButton: document.getElementById("pulseButton"),
      shuffleButton: document.getElementById("shuffleButton"),
      worldName: document.getElementById("worldName"),
      ambienceName: document.getElementById("ambienceName"),
      modifierStatus: document.getElementById("modifierStatus"),
      cameraMode: document.getElementById("cameraMode"),
      audioStatus: document.getElementById("audioStatus"),
      energyStatus: document.getElementById("energyStatus"),
      densityStatus: document.getElementById("densityStatus")
    };
  }

  function init() {
    captureUi();
    ui.world.setAttribute("environment-observatory", "");
    bindInterface();
    syncInterface();

    const handleLoad = () => {
      ui.camera.setAttribute("orbit-controls", AO.ORBIT_DEFAULTS);
      const observatory = getObservatory();

      if (observatory) {
        observatory.setEnvironment(AO.state.environmentId, true);
        observatory.setModifier();
        observatory.setSceneState();
      }

      if (ui.camera.components["orbit-controls"]) {
        ui.camera.setAttribute("orbit-controls", "autoRotate", AO.state.autoRotate);
      }

      AO.audio.applyProfile();
      syncInterface();
    };

    if (document.readyState === "complete") {
      handleLoad();
    } else {
      window.addEventListener("load", handleLoad, { once: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
