#!/bin/sh
# Back to greetd + tuigreet at the next boot, look removed. Run as root.
# Afterwards, `pacman -Rns gdm` removes GDM and its dependencies.
set -eu
systemctl disable gdm.service
systemctl enable greetd.service
rm -rf /usr/share/gnome-shell/extensions/hyprlock-look@bloomyindev.me
rm -f /etc/dconf/profile/gdm /etc/dconf/db/gdm.d/10-hyprlock-look /etc/dconf/db/gdm
rm -f /etc/pam.d/gdm-fingerprint
rmdir --ignore-fail-on-non-empty /etc/dconf/db/gdm.d
