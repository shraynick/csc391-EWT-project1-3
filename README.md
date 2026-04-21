# Atmosphere Observatory

Interactive A-Frame observatory for switching between procedural worlds, layering scene-wide modifiers, and shaping the ambience with Tone.js.

## Overview

This project is a viewable instrument, not a game loop.

The scene is controlled entirely from the side panel:

- switch between procedural worlds
- apply cross-world modifiers like `Storm`, `Eclipse`, or `Low Gravity`
- change `Energy` and `Density`
- mix the audio layers independently
- trigger pulses and shuffled scene states for presentation

## Current Feature Set

- 8 worlds:
  - `Aurora Basin`
  - `Ember Monolith`
  - `Biolume Garden`
  - `Nebula Archive`
  - `Monsoon Atrium`
  - `Desert Array`
  - `Undersea Vault`
  - `Solar Cathedral`
- 6 modifiers:
  - `Neutral`
  - `Calm`
  - `Storm`
  - `Eclipse`
  - `Bloom`
  - `Low Gravity`
- world-to-world transitions with:
  - scene crossfade
  - fog and light interpolation
  - camera target glide
  - pulse-driven transition lift
- Tone.js ambience system with:
  - drone layer
  - texture layer
  - filtered noise
  - impact/pulse hits
  - space processing
- interface mixer controls for `Drone`, `Texture`, `Noise`, `Impacts`, and `Space`

## Controls

- `Loop`: start or stop the ambient audio loop
- `Drift`: toggle camera auto-orbit
- `Pulse`: trigger a one-shot visual/audio hit
- `Shuffle`: randomize the world, modifier, energy, and density
- `Energy`: animation intensity
- `Density`: fog and particle presence

## Demo Flow

- pick a world from the left stack
- layer a modifier like `Storm`, `Eclipse`, or `Low Gravity`
- adjust `Energy`, `Density`, and the mixer while the camera drifts
- use `Pulse` and `Shuffle` to show transitions during presentation

## Project Structure

- [index.html](./index.html): layout shell and UI markup
- [styles.css](./styles.css): interface and viewport styling
- [worlds.js](./worlds.js): world builders, modifier model, and scene transition logic
- [audio.js](./audio.js): Tone.js engine, ambience loop, mixer routing, and one-shot cues
- [ui.js](./ui.js): DOM bindings, state updates, and interface synchronization

## Running It

If direct file opening causes issues, serve the folder locally:

```bash
cd "<your-project-folder>"
python3 -m http.server 8000
```

Then open `http://localhost:8000/`.

## Deploying To GitHub Pages

This project is already structured as a plain static site, so it can be published directly with GitHub Pages.

1. Create a GitHub repository and push these files to the `main` branch.
2. In the repository on GitHub, open `Settings` > `Pages`.
3. Under `Build and deployment`, set `Source` to `Deploy from a branch`.
4. Select branch `main` and folder `/(root)`, then click `Save`.
5. Wait for the Pages deployment to finish. Your project site will usually be available at `https://<your-github-username>.github.io/<repository-name>/`.

If you instead create a user site repository named `<your-github-username>.github.io`, the site URL will be `https://<your-github-username>.github.io/`.

## Submission Notes

- The UI is intentionally minimal on-screen. Explanatory text is kept here instead of in the scene.
- The project uses CDN-hosted `A-Frame`, `aframe-orbit-controls`, and `Tone.js`.
- Audio starts only after an intentional user interaction to satisfy browser autoplay rules.
- The build is organized as plain browser scripts so it can run without a bundler.

