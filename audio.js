(function () {
  const AO = (window.AtmosphereObservatory = window.AtmosphereObservatory || {});
  const engine = (AO.audioEngine = AO.audioEngine || {
    ready: false,
    pulse: 0
  });

  function mixerValue(key) {
    return AO.clamp((AO.state.mixer[key] || 0) / 100, 0, 1);
  }

  function resolvedState() {
    return AO.getResolvedState ? AO.getResolvedState() : { energy: 1, density: 1, modifier: AO.MODIFIERS.neutral };
  }

  async function ensureReady() {
    if (Tone.context.state !== "running") {
      await Tone.start();
    }

    if (!engine.ready) {
      setupEngine();
    }
  }

  function playUiTone(note, duration, velocity) {
    if (!engine.ready || Tone.context.state !== "running") return;
    engine.uiSynth.triggerAttackRelease(note || "E6", duration || "32n", undefined, velocity || 0.12);
  }

  function playWorldSwitch() {
    if (!engine.ready || Tone.context.state !== "running") return;
    const profile = AO.ENVIRONMENTS[AO.state.environmentId].audio;
    engine.uiSynth.triggerAttackRelease(AO.pick(profile.accentNotes), "16n", undefined, 0.14);
    engine.shimmer.triggerAttackRelease(
      AO.pick(profile.textureNotes || profile.accentNotes || profile.padNotes),
      "16n",
      undefined,
      0.12
    );
  }

  function setupEngine() {
    if (engine.ready) return;

    engine.master = new Tone.Volume(-8).toDestination();

    engine.reverb = new Tone.Freeverb({
      roomSize: 0.82,
      dampening: 2800,
      wet: 0.18
    }).connect(engine.master);

    engine.delay = new Tone.FeedbackDelay({
      delayTime: "8n",
      feedback: 0.24,
      wet: 0.14
    }).connect(engine.reverb);

    engine.chorus = new Tone.Chorus({
      frequency: 0.18,
      delayTime: 3.2,
      depth: 0.28,
      wet: 0.08
    }).connect(engine.reverb);
    engine.chorus.start();

    engine.noiseFilter = new Tone.Filter({
      type: "lowpass",
      frequency: 1200,
      rolloff: -24
    }).connect(engine.master);

    engine.noiseGain = new Tone.Gain(0).connect(engine.noiseFilter);
    engine.noise = new Tone.Noise("pink").connect(engine.noiseGain).start();

    engine.droneGain = new Tone.Gain(0).connect(engine.chorus);
    engine.upperGain = new Tone.Gain(0).connect(engine.delay);

    engine.drone = new Tone.Oscillator({
      type: "sine",
      frequency: 82
    }).connect(engine.droneGain).start();

    engine.upper = new Tone.Oscillator({
      type: "triangle",
      frequency: 164
    }).connect(engine.upperGain).start();

    engine.pad = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "triangle8" },
      envelope: {
        attack: 0.08,
        decay: 0.2,
        sustain: 0.18,
        release: 2.8
      },
      volume: -14
    }).connect(engine.chorus);

    engine.shimmer = new Tone.AMSynth({
      harmonicity: 3,
      envelope: {
        attack: 0.01,
        decay: 0.18,
        sustain: 0,
        release: 0.6
      },
      modulation: {
        type: "triangle"
      },
      modulationEnvelope: {
        attack: 0.01,
        decay: 0.12,
        sustain: 0,
        release: 0.3
      },
      volume: -21
    }).connect(engine.delay);

    engine.bell = new Tone.FMSynth({
      harmonicity: 2.2,
      modulationIndex: 7,
      oscillator: { type: "sine" },
      envelope: {
        attack: 0.01,
        decay: 0.6,
        sustain: 0,
        release: 1.4
      },
      modulation: { type: "triangle" },
      modulationEnvelope: {
        attack: 0.01,
        decay: 0.2,
        sustain: 0,
        release: 0.8
      },
      volume: -13
    }).connect(engine.delay);

    engine.pluck = new Tone.PluckSynth({
      attackNoise: 0.8,
      dampening: 3000,
      resonance: 0.88
    }).connect(engine.delay);

    engine.metal = new Tone.MetalSynth({
      frequency: 160,
      envelope: {
        attack: 0.001,
        decay: 0.35,
        release: 0.2
      },
      harmonicity: 5.1,
      modulationIndex: 28,
      resonance: 2000,
      octaves: 1.8,
      volume: -18
    }).connect(engine.delay);

    engine.impact = new Tone.MembraneSynth({
      pitchDecay: 0.03,
      octaves: 6,
      oscillator: { type: "sine" },
      envelope: {
        attack: 0.001,
        decay: 0.42,
        sustain: 0,
        release: 0.22
      },
      volume: -12
    }).connect(engine.master);

    engine.uiSynth = new Tone.Synth({
      oscillator: { type: "triangle" },
      envelope: {
        attack: 0.001,
        decay: 0.08,
        sustain: 0,
        release: 0.08
      },
      volume: -14
    }).connect(engine.master);

    engine.transport = Tone.getTransport();
    engine.transport.swing = 0.06;

    engine.loop = new Tone.Loop((time) => {
      if (!AO.state.audioEnabled) return;

      const profile = AO.ENVIRONMENTS[AO.state.environmentId].audio;
      const scene = resolvedState();
      const modifierAudio = scene.modifier.audio || {};
      const textureMix = mixerValue("texture") * (modifierAudio.texture || 1);
      const impactsMix = mixerValue("impacts") * (modifierAudio.impacts || 1);

      engine.pulse += 1;

      if (engine.pulse % profile.padEvery === 0) {
        engine.pad.triggerAttackRelease(
          AO.pick(profile.padNotes),
          profile.padDuration,
          time,
          profile.padVelocity * textureMix * (0.88 + scene.energy * 0.08)
        );
      }

      if (engine.pulse % profile.accentEvery === 0) {
        if (profile.accentKind === "metal") {
          engine.metal.triggerAttackRelease("16n", time, 0.26 * impactsMix);
        } else if (profile.accentKind === "pluck") {
          engine.pluck.triggerAttack(AO.pick(profile.accentNotes), time);
        } else {
          engine.bell.triggerAttackRelease(AO.pick(profile.accentNotes), "8n", time, 0.24 * impactsMix);
        }
      }

      if (engine.pulse % (profile.textureEvery || 6) === 0) {
        engine.shimmer.triggerAttackRelease(
          AO.pick(profile.textureNotes || profile.accentNotes || profile.padNotes),
          "16n",
          time,
          0.1 + (scene.energy - 1) * 0.05
        );
      }
    }, "4n").start(0);

    engine.ready = true;
  }

  function applyProfile() {
    if (!engine.ready) return;

    const profile = AO.ENVIRONMENTS[AO.state.environmentId].audio;
    const scene = resolvedState();
    const modifierAudio = scene.modifier.audio || {};
    const droneMix = mixerValue("drone") * (modifierAudio.drone || 1);
    const textureMix = mixerValue("texture") * (modifierAudio.texture || 1);
    const noiseMix = mixerValue("noise") * (modifierAudio.noise || 1);
    const impactsMix = mixerValue("impacts") * (modifierAudio.impacts || 1);
    const spaceMix = mixerValue("space") * (modifierAudio.space || 1);

    engine.transport.bpm.value = profile.bpm * (0.92 + (scene.energy - 1) * 0.45);
    engine.drone.type = profile.droneType;
    engine.upper.type = profile.upperType;
    engine.drone.frequency.value = profile.droneFreq;
    engine.upper.frequency.value = profile.droneFreq * profile.upperRatio;
    engine.noiseFilter.frequency.value = profile.filterFreq * (0.9 + scene.density * 0.1);
    engine.delay.wet.value = AO.state.audioEnabled ? AO.clamp(profile.delayWet * (0.75 + spaceMix * 0.55), 0, 0.8) : 0;
    engine.reverb.wet.value = AO.state.audioEnabled ? AO.clamp(0.08 + spaceMix * 0.38, 0, 0.75) : 0;
    engine.chorus.wet.value = AO.state.audioEnabled ? AO.clamp(0.04 + spaceMix * 0.18, 0, 0.5) : 0;
    engine.droneGain.gain.value = AO.state.audioEnabled ? profile.droneGain * droneMix * (0.84 + scene.density * 0.16) : 0;
    engine.upperGain.gain.value = AO.state.audioEnabled ? profile.upperGain * textureMix * (0.82 + scene.energy * 0.18) : 0;
    engine.noiseGain.gain.value = AO.state.audioEnabled ? profile.noiseGain * noiseMix * (0.78 + scene.density * 0.22) : 0;
    engine.pad.volume.value = -16 + textureMix * 8 + (scene.energy - 1) * 3;
    engine.shimmer.volume.value = -24 + textureMix * 10 + spaceMix * 3;
    engine.bell.volume.value = -14 + impactsMix * 5;
    engine.metal.volume.value = -20 + impactsMix * 6;
    engine.impact.volume.value = -16 + impactsMix * 8;
  }

  async function toggleLoop() {
    if (!AO.state.audioEnabled) {
      await ensureReady();
      AO.state.audioEnabled = true;
      applyProfile();
      engine.pulse = 0;

      if (engine.transport.state !== "started") {
        engine.transport.start();
      }

      playUiTone("G5", "16n", 0.16);
    } else {
      AO.state.audioEnabled = false;

      if (engine.ready) {
        applyProfile();
        if (engine.transport.state === "started") {
          engine.transport.stop();
        }
        playUiTone("D5", "32n", 0.12);
      }
    }

    return AO.state.audioEnabled;
  }

  async function triggerImpact() {
    await ensureReady();
    const profile = AO.ENVIRONMENTS[AO.state.environmentId].audio;
    const scene = resolvedState();
    const impactsMix = mixerValue("impacts") * ((scene.modifier.audio && scene.modifier.audio.impacts) || 1);

    engine.impact.triggerAttackRelease(profile.droneFreq * (1.6 + scene.energy * 0.2), "8n", undefined, 0.45 * impactsMix);
    engine.bell.triggerAttackRelease(AO.pick(profile.accentNotes), "8n", undefined, 0.2 * impactsMix);
    playUiTone("C6", "32n", 0.08);
  }

  AO.audio = {
    ensureReady,
    setupEngine,
    applyProfile,
    toggleLoop,
    playUiTone,
    playWorldSwitch,
    triggerImpact
  };
})();
