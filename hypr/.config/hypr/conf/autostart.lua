-- Execute your favorite apps at launch
-- See https://wiki.hypr.land/Configuring/Basics/Autostart/

local v = require("conf.vars")

local autostart = {
	-- Session services
	"systemctl --user start hyprpolkitagent",
	"systemctl --user start xdg-desktop-portal-hyprland",
	"sleep 1 && /usr/lib/xdg-desktop-portal",
	"/usr/lib/pam_kwallet_init", -- So apps that need a wallet (OpenCloud) have one

	-- Desktop shell
	"hypridle",
	"waybar",
	"hyprpaper",
	"systemctl --user start swaync",
	"hyprlauncher -d",

	-- Tray / background helpers
	"udiskie -aNs",
	"clipse -listen",
	"bitwarden-desktop",
	"galaxybudsclient /StartMinimized", -- Undocumented flag: tray only, no window
	"kdeconnectd",
	"kbuildsycoca6",
	"kwalletd6",
	"opencloud",

	-- Reapply after session startup in case another component overrides it.
	("sleep 2 && hyprctl setcursor %s %d"):format(v.cursor.theme, v.cursor.size),
}

hl.on("hyprland.start", function()
	for _, cmd in ipairs(autostart) do
		hl.exec_cmd(cmd)
	end
end)
