# Player Camera Frames

**Player Camera Frames** (`player-camera-frames`) overlays custom transparent border frames and responsive nameplates onto player video feeds in Foundry VTT, working across both the camera dock and popped-out camera windows.

---

## 1. Installation in Foundry VTT

1. Open **Foundry VTT** and go to the **Add-on Modules** tab on the setup screen.
2. Click **Install Module**.
3. Paste the following manifest URL into the **Manifest URL** field: `https://github.com/pedrobaringo/player-camera-frames/releases/latest/download/module.json`
4. Click **Install** and wait for the download to finish.
5. Launch your world, go to **Game Settings → Manage Modules**, enable **Player Camera Frames**, and save your module settings.

---

## 2. Configuring Frames, Nameplates & Player Preferences

### GM Configuration
As a GM, open **Game Settings → Configure Settings → Player Camera Frames → Configure Player Frames**.

- **Expandable Player Cards**
  - Click any player's name header to expand or collapse their configuration panel.
  - Players that already have a frame assigned show a **Framed** badge and start expanded for quick editing.
- **Frame Image & Drop Shadow**
  - **Frame Image:** Pick a transparent PNG or WebP image. The frame overflows slightly on the left and right, preserves its aspect ratio, and scales downward from the top of the camera feed.
  - **Frame Drop Shadow:** Enable to reveal shadow controls for **Color**, **Opacity (%)**, **Blur (px)**, **Offset X (px)**, and **Offset Y (px)** using an alpha-aware drop shadow that follows the frame's transparency.
- **Nameplate Settings**
  - **Show Custom Nameplate:** Toggle the custom nameplate on or off.
  - **Nameplate Text:** Leave blank to automatically use the player's assigned character name (falling back to the player's username if no character is assigned), or enter custom text to override it.
  - **Nameplate Font, Size & Color:** Choose a font family, base font size, and text color. Font size and offsets scale responsively with camera width so nameplates stay aligned when you resize video windows.
  - **Nameplate Width & Offsets:** Adjust the nameplate width percentage, vertical offset, and horizontal offset (negative moves left, positive moves right). Long names wrap naturally at spaces.

### Player Preferences & Camera Controls
- **Hide Camera Frame Overlays (Client Setting):** Any player can open **Game Settings → Configure Settings → Player Camera Frames** and check **Hide Camera Frame Overlays** to disable frames and custom nameplates everywhere on their own screen without affecting other players.
- **Show Overlays in Camera Dock (Client Setting):** Enabled by default so frames and nameplates display on both docked and popped-out cameras. Any player can uncheck this option in their own module settings to show overlays only on popped-out cameras on their screen.
- **Controls & Resizing:** Action buttons remain unobtrusive and appear on hover without blocking the top-left pop-out/dock button or altering remote users' volume sliders and icon stacks, while the bottom-right resize handle shows a corner grip on hover.

---

## 3. Recommended Frame Image Sizing & Template Layout

Foundry camera feeds typically use a **4:3** aspect ratio (or **16:9** if customized):

- **At a 600px wide camera (4:3 default):**
  - The video container is roughly `600px × 450px`.
  - With horizontal frame overflow, the frame width corresponds to slightly over `600px` (`624px` minimum for a 2% left/right overflow), with extra height below `450px` for your bottom banner or nameplate area.
  - Designing frames at high resolution (such as `2×` size while keeping the same proportions) keeps edges sharp when scaled.

### Frame Template Zones

![Frame Template Guide](assets/Template%20Overlay%20individual%20para%20Foundry.png)

- **Center Area (Transparent):** The space occupied by the player's camera feed. Leave this area transparent so the video remains visible.
- **Side Borders (Black Margins):** The 2% left and right overflow margins that wrap around the outside edges of the video container.
- **Bottom Banner Area (Yellow Zone):** Space reserved below the video for your nameplate or decorative border.
  - Extending this area **downward** grows cleanly below the camera feed without covering the video.
  - Extending this area **upward** overlaps the bottom edge of the video feed.
  - Making it **shorter** does not affect the video area.
- **Export Format:** Save your finished overlay as a transparent **PNG** or **WebP** file.
