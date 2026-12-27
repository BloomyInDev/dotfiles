# Bloomy's dotfiles

My personal Hyprland setup, based around Arch Linux, the Hyprland suite, waybar, wlogout, and many others.

## Contents

| Package   | Installs to        | What it is                                        |
|-----------|--------------------|---------------------------------------------------|
| `hypr`    | `~/.config/hypr`   | Hyprland (Lua config), hyprlock, hypridle, hyprpaper |
| `waybar`  | `~/.config/waybar` | Status bar, the same on every screen, with a status drawer |
| `wlogout` | `~/.config/wlogout`| Power menu, incl. a reboot-to-Windows button      |
| `swaync`  | `~/.config/swaync` | Notifications and side panel, styled like waybar  |
| `git`     | `~/.gitconfig`, `~/.config/gitremote` | Per-forge identities and SSH commit signing |
| `kitty`   | `~/.config/kitty`  | Terminal                                          |
| `rofi`    | `~/.config/rofi`   | Application launcher, called from the hypr binds  |
| `zed`     | `~/.config/zed`    | Editor settings                                   |
| `env`     | `~/.config/environment.d` | `SSH_AUTH_SOCK` for the systemd user session |
| `xdg-desktop-portal` | `~/.config/xdg-desktop-portal` | Portal routing: RemoteDesktop goes to `hypr-kdeconnect-fix-git` (AUR) for KDE Connect remote input |
| `claude`  | `~/.claude`        | Claude Code settings, hooks and statusline        |
| `agents`  | `~/.agents`        | Skills shared by every agent, linked into `~/.claude/skills` by `make claude-skills` |

`gdm/` is not a stow package: it holds the GDM login screen look, matched to
hyprlock, and installs system files with `make gdm`. See [gdm/README.md](gdm/README.md).

## Install

Managed with [GNU Stow](https://www.gnu.org/software/stow/). Each top-level
directory except `docs/` and `gdm/` is a stow package whose inner structure mirrors `$HOME`.

```bash
sudo pacman -S stow make
git clone git@github.com:BloomyInDev/dotfiles.git ~/Dev/dotfiles
cd ~/Dev/dotfiles
make deps       # install everything in packages.txt with yay
make install    # symlink every package into ~
```

Act on a subset with `PKG`, and drop the links again just as easily:

```bash
make install PKG=waybar
make remove PKG="waybar wlogout"
make reinstall            # after adding or removing files in a package
make check PKG=hypr       # dry run
make list                 # available packages
```

## Documentation

- [**Configuration choices**](docs/choices.md): why each config is set up
  the way it is, and the non-obvious bits worth knowing before editing them.
- [**Keybinds**](docs/keybinds.md): every Hyprland bind, plus gestures.
- [**Claude Code**](docs/claude-code.md): what of `~/.claude` is tracked, what
  is deliberately left out, and how to install it on a new machine.
- [**Fresh machine setup**](docs/setup.md): packages to install, the `~/.ssh`
  layout the git identities expect, and the agent / signing setup.

## Credits & licence

Originally based on the [ML4W Hyprland
Starter](https://github.com/mylinuxforwork/hyprland-starter) by Stephan
Raabe (GPL-3.0), and has diverged substantially since. The Hyprland config
was rewritten in Lua, and the waybar/wlogout configs have been reworked.
Files still carrying upstream authorship keep their original headers.

Released under **GPL-3.0**, see [LICENSE](LICENSE).

Colours come from [Catppuccin](https://github.com/catppuccin/catppuccin)
(Frappé flavour, Lavender accent), used under the **MIT licence**.

`wlogout/.config/wlogout/icons/windows.svg` is the Windows icon from
[Font Awesome Free](https://fontawesome.com) 6.7.2, used under
**CC BY 4.0**; the licence notice is retained inside the SVG.
