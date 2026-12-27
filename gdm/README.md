# GDM login screen

Makes GDM look like hyprlock, with password and fingerprint live at
the same time. A GNOME Shell extension that only loads on the login screen; no
GNOME file is modified.

- Colours, sizes, wallpaper: `extension/*/gdm.css` (mirrors
  `hypr/.config/hypr/hyprlock.conf` by hand)
- Behaviour (auto-select the only user, clock, hide when empty): `extension/*/extension.js`
- First install: `make gdm`, then `sudo systemctl enable gdm` (disable the current
  display manager first)
- Apply a change: `make gdm`, visible at the next login screen
- Login broken: Ctrl+Alt+F3, log in, `sudo ./gdm/uninstall.sh`, reboot (back to
  greetd + tuigreet, which must still be installed)
- Fingerprint: GNOME only starts the reader at unlock, `_enableFingerprint` in the extension
  turns it on at login. `pam/gdm-fingerprint` removes the 30 s limit.
