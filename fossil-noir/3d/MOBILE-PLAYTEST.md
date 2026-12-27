# Fossil Noir 3D on a phone

## Prompts for the next tuning pass

These project prompts adapt examples from the [game development prompt catalogue](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/2edd54a2af7234030770e862b155057df79988be/evals/triggers.json). The IDs below identify the source examples. The constraints and acceptance checks are specific to Fossil Noir.

### Movement and aim

`input-systems.s2`, `input-systems.s3`, `fps-shooter.s1`

> Walk through the office door with one thumb while turning and firing with the other. Remove drift with a radial dead zone and rescale the remaining travel. Keep fine movement available near the centre. Make a short swipe predictable across event rates. Support fine aim while firing. Preserve a brief tap between frames. Cancel held input on interruption. Compare shots with and without assistance using the same weapon stats. Never fire automatically, snap the camera or hit through cover.

### Material and silhouette pass

`game-visuals.s1`, `game-visuals.s4`, `threejs-materials-lighting.s2`

> Inspect a raptor head-on and in profile at the curb. Check the silhouette of the jaw, the eye socket, scale pattern, connected limbs and contact shadows. Compare the surface of the barrel with its grip. Keep the street readable at night. Break reflected sign colours across rough asphalt as the viewpoint changes. Retain the moving 3D weapon and articulated joints on phones. Reuse the current engine and measure the cost of each pass.

### Street and character checks

> Inspect the first street from the agency threshold, then turn around and look back. Check the two facades as their doors open. Read the signs from the pavement. Move alongside the patrol car, inspect the tyres, grille and glazing, then check the drain, transport case and hazard from a low angle. Look for any visible collision geometry, floating details or duplicate road paint. Follow one guard through a turn, a halt and a return from off screen. Inspect both hands on the rifle and both knees and heels at rest. Repeat with the graphics preset switched.

### Performance and input regression

`performance-optimization.s2`, `performance-optimization.s3`, `web-game-playtest.s2`, `web-game-playtest.s3`

> Profile the same view from the office threshold before and after the change. Batch fittings, signs and character surfaces. Check for pop-in when a door moves. Record frame intervals, draw calls, triangle counts and internal resolution. Exercise two concurrent touch IDs, cancellation, pause, map, death and retry on a narrow phone. Check the browser console and requests. Verify keyboard and mouse separately.

## Repeating the checks

1. Run `npm test` and `npm run build` in this directory. Serve the repository over HTTP. Open `/fossil-noir/3d/` in Chromium with WebGL 2 and a fresh profile.
2. Select Enhanced, Adaptive and High. Use an 844 × 390 touch viewport. Begin at the office. Leave the stick near its centre, then push straight ahead. Check for unwanted drift. Try starting next to the stick and dragging.
3. Pick up the revolver, release movement, then tap USE. The objective changes and the door opens. Hold FIRE while strafing with another finger, drag across the screen, then cancel both pointers. Confirm movement, rotation and ammunition consumption stop.
4. Tap FOCUS, swipe towards a raptor, then fire. Verify that crouch, weapon changes, reload, focus cancellation and pause remain available. Disable Touch Aim Assist and confirm the amber ring disappears. Switch back to manual desktop controls to compare.
5. Rotate to portrait, open the field map and resume. Check pause, restart and Continue. Include small screens such as 320 × 640 and 667 × 320. Check that controls stay on screen and that the centre of each button accepts touch.
6. On real hardware, repeat after several minutes of play and after switching apps. Report the browser, phone model, resolution, quality and any frame spikes.

## Controlled comparison

The baseline was commit `e133a31`. Both runs used headless Chromium with SwiftShader, an Android user agent, 844 × 390 CSS pixels and the default Enhanced adaptive profile. The camera started at x = 0, z = 5.7, yaw = 0 and pitch = −0.05, with the office door fully raised and the revolver equipped. NPC positions were held constant while poses and ambient effects animated. After 24 warm-up frames, the next 60 animation callbacks were sampled from the local production build.

| Metric | Baseline | Updated |
| --- | ---: | ---: |
| Median WebGL draw calls | 405 | 120 |
| Median submitted triangles | 186,572 | 72,252 |
| Median internal image size | 464 × 214 | 540 × 249 |
| Median frame interval | 291.7 ms | 133.3 ms |
| 95th percentile frame interval | 1,183.3 ms | 333.3 ms |

These times describe software graphics in the test environment. Mobile GPU speed, battery use and thermal behaviour require a physical device. The workload numbers include the first-person weapon and the wider scene. Differences in the camera field of view, materials and automatic resolution are part of the update.
