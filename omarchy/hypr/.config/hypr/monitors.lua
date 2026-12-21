-- Scale, resolution and arrangement are set from the monitor panel in the top
-- bar, as are refresh rate and rotation, and saved for each monitor in
-- ~/.local/state/omarchy/monitors/settings. This file is for what the panel
-- doesn't cover, and it loads after Omarchy's defaults. A choice made in the
-- panel still wins for that monitor, unless the panel's choices are switched
-- off below.
--
-- See https://wiki.hypr.land/Configuring/Basics/Monitors/
-- List current monitors and supported resolutions with: hyprctl monitors all

-- Ignore the monitor panel's saved choices, so this file alone sets every
-- monitor, such as to keep the same setup in your dotfiles across machines.
-- The panel's changes then last only until Hyprland reloads. With the panel
-- off, match a monitor by its description rather than the port it's in:
-- hl.monitor({ output = "desc:Dell Inc. DELL U2723QE", mode = "preferred", position = "auto", scale = 1.5 })
-- omarchy_monitor_panel_settings = false

-- Scale every monitor without a choice of its own (Omarchy picks "auto").
-- hl.monitor({ output = "", mode = "preferred", position = "auto", scale = 1.6 })

-- GTK and XWayland scale, a whole number (Omarchy sets 2 until a scale is
-- chosen in the panel, then follows the lowest monitor scale).
-- hl.env("GDK_SCALE", "1")

-- Keep a monitor off, such as the phantom output an Apple 6K XDR can show.
-- hl.monitor({ output = "DP-3", disabled = true })

-- Run a mode the panel doesn't offer: a resolution below 1080p or of another
-- shape, a fast rate at a resolution other than the current one, or a scale
-- outside its presets.
-- hl.monitor({ output = "DP-2", mode = "2560x1440@144", position = "auto", scale = 1.5 })

-- 10-bit color.
-- hl.monitor({ output = "DP-2", mode = "preferred", position = "auto", scale = 1, bitdepth = 10 })

-- Variable refresh rate (0 = off, 1 = always, 2 = fullscreen only, 3 = fullscreen games/video).
-- hl.config({ misc = { vrr = 2 } })

-- Kept from your earlier monitors.lua, which is saved as monitors.lua.bak.1797197910.
local omarchy_monitor_scale = 2

hl.monitor({ output = "", mode = "preferred", position = "auto", scale = omarchy_monitor_scale })

-- CAUTION: never disable a display by connector *name* unless that name is
-- probe-order-independent. DRM hands out connector names in enumeration order,
-- and the names can swap between boots (see the simpledrm rule below for the
-- name that is safe). Incident precedent: an `eDP-2` disable rule here used to
-- keep the AMD dGPU's phantom transmitter off, until one boot's probe order
-- flipped — the real panel came up as "eDP-2", the rule disabled the only
-- output, and the desktop was black after login. The dGPU is now out of the
-- kernel entirely (blacklist in `omarchy/amdgpu-off`; `task dgpu:on` to bring
-- it back deliberately), and the dGPu rule is deliberately not restored.

-- The firmware boot framebuffer (simpledrm) stays a registered KMS device
-- after i915 takes over graphics, so the catch-all rule above keeps it live as
-- an invisible second screen ("Unknown-1", parked off to the side; numbered
-- workspaces land on it). Disabling by name is safe here: the firmware
-- framebuffer never races the GPU probe order, so its name does not flip
-- between boots the way the GPUs' eDP names do.
hl.monitor({ output = "Unknown-1", disabled = true })
