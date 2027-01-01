--!strict
local settings: OmniWMSettings = {
    general = {
        defaultLayoutType = "dwindle",
        ipcEnabled = true,
    },
    focus = {
        moveMouseToFocusedWindow = true,
    },
    gaps = {
        size = 14.0,
        fullscreenUsesOuterGaps = true,
        outer = {
            left = 14.0,
            bottom = 14.0,
            top = 14.0,
            right = 14.0,
        },
    },
    borders = {
        enabled = true,
        aboveWindows = true,
        width = 2.0,
        color = {
            red = 0.0,
            green = 0.8117647058823529,
            blue = 0.9019607843137255,
            alpha = 1.0,
        },
        darkColor = {
            red = 0.0,
            green = 0.8117647058823529,
            blue = 0.9019607843137255,
            alpha = 1.0,
        },
    },
    workspaces = {
        { id = "A375528C-5F6F-487A-8168-B1335BE839AF", name = "1", layoutType = "default", monitorAssignment = { type = "main" } },
        { id = "ADCCDA20-25A2-4AF7-828E-2EA072969C24", name = "2", layoutType = "default", monitorAssignment = { type = "main" } },
        { id = "B38A0576-8F95-4D8C-841F-1EFAC23682A0", name = "3", layoutType = "default", monitorAssignment = { type = "main" } },
        { id = "C5D21C81-A901-4CA6-B726-C6C122A33FAC", name = "4", layoutType = "default", monitorAssignment = { type = "main" } },
        { id = "A4908BA1-03CA-416F-91C0-34A76962F52D", name = "5", layoutType = "default", monitorAssignment = { type = "main" } },
        { id = "57B070FD-CE68-4408-967A-1916015AF153", name = "6", displayName = "a", layoutType = "default", monitorAssignment = { type = "main" } },
        { id = "1360889D-BA27-4353-8C9C-2EE4C1F2435F", name = "7", displayName = "e", layoutType = "default", monitorAssignment = { type = "secondary" } },
        { id = "73487D22-AA5C-4009-B76C-B447C2A2F9B0", name = "8", displayName = "w", layoutType = "default", monitorAssignment = { type = "main" } },
        { id = "E0871389-78FE-4F91-8497-6789D3AD6581", name = "9", displayName = "c", layoutType = "default", monitorAssignment = { type = "main" } },
        { id = "66DD4E2B-978D-4151-AE88-B2F71D387EE9", name = "10", displayName = "n", layoutType = "default", monitorAssignment = { type = "main" } },
        { id = "D69B227B-486D-4639-BB86-B83AF797F4A6", name = "11", displayName = "d", layoutType = "default", monitorAssignment = { type = "main" } },
        { id = "AEC935F8-AABA-4616-90A3-EBDC2F4692DF", name = "12", displayName = "m", layoutType = "default", monitorAssignment = { type = "main" } },
    },
    workspaceBar = {
        hideEmptyWorkspaces = true,
        windowLevel = "floating",
    },
    statusBar = {
        pillStyle = false,
    },
}
return settings
