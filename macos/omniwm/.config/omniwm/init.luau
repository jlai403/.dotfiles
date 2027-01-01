local wm = omniwm

local function bind_vim(letter, direction)
    wm.keymap.set("Option+" .. letter, wm.cmd.focus(direction))
    wm.keymap.set("Option+Shift+" .. letter, wm.cmd.move(direction))
end

bind_vim("H", "left")
bind_vim("J", "down")
bind_vim("K", "up")
bind_vim("L", "right")

local letterWorkspaces = {
    { "A", 6 },
    { "E", 7 },
    { "W", 8 },
    { "C", 9 },
    { "N", 10 },
    { "D", 11 },
    { "M", 12 },
}

for _, entry in ipairs(letterWorkspaces) do
    local letter = entry[1]
    local number = entry[2]
    wm.keymap.set("Option+" .. letter, wm.cmd.switchWorkspace(number))
    wm.keymap.set("Control+Option+Command+" .. letter, wm.cmd.moveToWorkspace(number))
end

for number = 1, 5 do
    wm.keymap.set("Control+Option+Command+" .. tostring(number), wm.cmd.moveToWorkspace(number))
end

wm.keymap.set("Option+Slash", wm.cmd.setWorkspaceLayout("dwindle"))
wm.keymap.set("Option+Comma", wm.cmd.setWorkspaceLayout("niri"))

local function bind_floating(chord, wantFloating)
    wm.keymap.set(chord, function(ctx)
        for _, window in ctx.workspaceWindows or {} do
            if window.id == ctx.windowId then
                if window.floating ~= wantFloating then
                    wm.dispatch(wm.cmd.toggleFocusedWindowFloating())
                end
                return
            end
        end
    end, { reads = { "workspaceWindows" } })
end

bind_floating("Control+Option+Command+F", true)
bind_floating("Control+Option+Command+T", false)

local function bind_resize(chord, change, operation)
    wm.keymap.set(chord, function(ctx)
        if ctx.layout == "dwindle" then
            wm.dispatch(wm.cmd.resizeFocused(operation))
        else
            wm.dispatch(wm.cmd.setContainerPrimarySpan(change))
        end
    end)
end

bind_resize("Option+Minus", "-5%", "shrink")
bind_resize("Option+Equal", "+5%", "grow")
bind_resize("Control+Option+Command+Minus", "-5%", "shrink")
bind_resize("Control+Option+Command+Equal", "+5%", "grow")

wm.keymap.set("Option+Tab", wm.cmd.switchWorkspace("back-and-forth"))

wm.keymap.set("Option+Shift+Tab", function(ctx)
    local monitors = ctx.monitors
    local workspaces = ctx.workspaces
    if not monitors or #monitors < 2 or not workspaces or not ctx.workspace then
        return
    end
    local currentMonitor
    for _, workspace in workspaces do
        if workspace.name == ctx.workspace then
            currentMonitor = workspace.monitor
            break
        end
    end
    local direction = "right"
    if currentMonitor and monitors[#monitors].id == currentMonitor then
        direction = "left"
    end
    wm.dispatch(wm.cmd.swapWorkspaceWithMonitor(direction))
end, { reads = { "monitors", "workspaces" } })

local herdr = wm.act.launch({ "/bin/zsh", "-c", 'exec "$HOME/.local/bin/omniwm-launch-or-focus" herdr a' })
local cliamp = wm.act.launch({ "/bin/zsh", "-c", 'exec "$HOME/.local/bin/omniwm-launch-or-focus" cliamp m' })

wm.keymap.set("Control+Command+Return", herdr)
wm.keymap.set("Control+Option+Command+Return", wm.act.launch({ "/usr/bin/open", "-na", "Ghostty.app" }))
wm.keymap.set("Control+Option+Shift+Command+Return", wm.act.launch({ "/usr/bin/open", "-na", "Zen.app" }))

local service = wm.keymap.mode("service", { oneShot = true })
wm.keymap.set("Option+Shift+Semicolon", service)
wm.keymap.set("R", wm.cmd.balanceSizes(), { mode = "service" })
wm.keymap.set("F", wm.cmd.toggleFocusedWindowFloating(), { mode = "service" })
wm.keymap.set("Delete", function(ctx)
    if not ctx.windowId then
        return
    end
    for _, window in ctx.workspaceWindows or {} do
        if window.id ~= ctx.windowId then
            wm.dispatch("window", "close", window.id)
        end
    end
end, { mode = "service", reads = { "workspaceWindows" } })
wm.keymap.set("Up Arrow", wm.cmd.volumeUp(), { mode = "service" })
wm.keymap.set("Down Arrow", wm.cmd.volumeDown(), { mode = "service" })
wm.keymap.set("Shift+Down Arrow", wm.cmd.volumeMute(), { mode = "service" })

local apps = wm.keymap.mode("apps", { oneShot = true })
wm.keymap.set("Control+Option+Command+Semicolon", apps)
wm.keymap.set("W", wm.act.openApp("net.whatsapp.WhatsApp"), { mode = "apps" })
wm.keymap.set("S", wm.act.openApp("com.tinyspeck.slackmacgap"), { mode = "apps" })
wm.keymap.set("G", wm.act.openApp("com.mitchellh.ghostty"), { mode = "apps" })
wm.keymap.set("C", wm.act.openApp("com.google.Chrome"), { mode = "apps" })
wm.keymap.set("V", wm.act.openApp("com.microsoft.VSCode"), { mode = "apps" })
wm.keymap.set("Shift+M", wm.act.openApp("com.spotify.client"), { mode = "apps" })
wm.keymap.set("M", cliamp, { mode = "apps" })
wm.keymap.set("H", herdr, { mode = "apps" })

local floatingApps = {
    "com.1password.1password",
    "com.apple.finder",
    "com.ameba.SwiftBar",
    "com.apple.ActivityMonitor",
    "com.mongodb.compass",
    "com.github.GitHubClient",
    "com.apple.iCal",
}

for _, bundleId in ipairs(floatingApps) do
    wm.rule { bundleId = bundleId, layout = "float" }
end

local terminalPassThrough = {
    "Option+Left Arrow",
    "Option+Right Arrow",
    "Option+Up Arrow",
    "Option+Down Arrow",
    "Option+Return",
    "Option+Shift+Left Arrow",
    "Option+Shift+Right Arrow",
    "Control+Option+Shift+Left Arrow",
    "Control+Option+Shift+Right Arrow",
    "Control+Option+Shift+Up Arrow",
    "Control+Option+Shift+Down Arrow",
}

wm.rule {
    bundleId = "com.mitchellh.ghostty",
    layout = "tile",
    passThrough = terminalPassThrough,
}

wm.rule {
    bundleId = "dev.herdr.app",
    passThrough = terminalPassThrough,
}

local browserPassThrough = {
    "Option+Left Arrow",
    "Option+Right Arrow",
    "Option+Up Arrow",
    "Option+Down Arrow",
    "Option+Shift+Left Arrow",
    "Option+Shift+Right Arrow",
}

wm.rule {
    bundleId = "app.zen-browser.zen",
    passThrough = browserPassThrough,
}
