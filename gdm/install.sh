#!/bin/sh
# Installs the login screen look. Does not enable GDM. Run as root.
set -eu
cd "$(dirname "$0")"
uuid=hyprlock-look@bloomyindev.me
dest=/usr/share/gnome-shell/extensions/$uuid
install -d "$dest" /etc/dconf/profile /etc/dconf/db/gdm.d
install -m644 "extension/$uuid/"* "$dest/"
install -m644 dconf/profile /etc/dconf/profile/gdm
install -m644 dconf/10-hyprlock-look /etc/dconf/db/gdm.d/10-hyprlock-look
install -m644 pam/gdm-fingerprint /etc/pam.d/gdm-fingerprint
dconf update
