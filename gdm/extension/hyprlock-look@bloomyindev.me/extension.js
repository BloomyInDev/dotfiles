// Restyles the GDM login screen after hyprlock. Colours and sizes live in
// gdm.css, this file only handles what CSS cannot do.
//
// It touches private GNOME Shell fields. If an update renames one, the error is
// logged and the login screen falls back to (mostly) stock GDM: nothing here is
// needed to log in.

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import St from 'gi://St';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import {MonitorConstraint} from 'resource:///org/gnome/shell/ui/layout.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {getFingerprintManager} from 'resource:///org/gnome/shell/gdm/fingerprintManager.js';

const NOT_VERIFYING = 0; // AuthPromptStatus.NOT_VERIFYING
const FIELD_OFFSET = 20; // hyprlock: position = 0, 20 (up from the center)
const FADE_TIMEOUT = 1000; // hyprlock: fade_timeout
const FADE_TIME = 200;
const PLACEHOLDER = 'Input Password...';
const FINGERPRINT_TEXT = 'Scan fingerprint to log in';

export default class HyprlockLook extends Extension {
    enable() {
        this._timeouts = new Set();
        this._backgrounds = [];

        if (Main.screenShield?._dialog)
            this._setup();
        else // GDM's own handler, connected first, creates the dialog
            this._startupId = Main.layoutManager.connect('startup-prepared', () => this._setup());
    }

    disable() {
        for (const id of this._timeouts)
            GLib.source_remove(id);
        this._timeouts.clear();
        if (this._startupId)
            Main.layoutManager.disconnect(this._startupId);
        this._startupId = 0;
        Main.layoutManager.disconnectObject(this);
        getFingerprintManager().disconnectObject(this);
        this._dialog?._authPrompt?.disconnectObject(this);
        this._dialog?._userList?.disconnectObject(this);
        this._backgrounds.forEach(b => b.destroy());
        this._backgrounds = [];
        this._clockBox?.destroy();
        this._clockBox = null;
        this._dialog = null;
        Main.panel.show();
    }

    _setup() {
        this._dialog = Main.screenShield?._dialog;
        if (!this._dialog)
            return;

        // Independent steps: one failing must not take the others down.
        for (const step of ['_addBackgrounds', '_addClock', '_stylePrompt', '_enableFingerprint', '_autoSelectUser']) {
            try {
                this[step]();
            } catch (e) {
                logError(e, `hyprlock-look: ${step} failed`);
            }
        }
    }

    _later(ms, callback) {
        const id = GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => {
            this._timeouts.delete(id);
            callback();
            return GLib.SOURCE_REMOVE;
        });
        this._timeouts.add(id);
        return id;
    }

    _cancelLater(id) {
        if (this._timeouts.delete(id))
            GLib.source_remove(id);
    }

    _addBackgrounds() {
        const parent = this._dialog.get_parent();
        const rebuild = () => {
            this._backgrounds.forEach(b => b.destroy());
            this._backgrounds = Main.layoutManager.monitors.map((_, index) => {
                const background = new St.Widget({style_class: 'hl-background'});
                background.add_constraint(new MonitorConstraint({index}));
                parent.insert_child_at_index(background, 0);
                return background;
            });
        };
        rebuild();
        Main.layoutManager.connectObject('monitors-changed', rebuild, this);
    }

    _addClock() {
        this._clockBox = new St.Widget({layout_manager: new Clutter.BinLayout()});
        this._clockBox.add_constraint(new MonitorConstraint({primary: true}));
        const label = new St.Label({
            style_class: 'hl-clock',
            x_expand: true,
            y_expand: true,
            x_align: Clutter.ActorAlign.CENTER,
            y_align: Clutter.ActorAlign.START,
        });
        this._clockBox.add_child(label);
        this._dialog.get_parent().insert_child_below(this._clockBox, this._dialog);

        const tick = () => {
            const time = GLib.DateTime.new_now_local().format('%H:%M');
            if (label.text !== time)
                label.text = time;
            this._later(1000, tick);
        };
        tick();

        // Only once our own clock is up.
        Main.panel.hide();
    }

    _stylePrompt() {
        const prompt = this._dialog._authPrompt;

        // No avatar or name, no arrows: Enter submits, Escape clears.
        prompt._userWell.hide();
        prompt._nextButton.hide();
        prompt.cancelButton.opacity = 0;
        prompt.cancelButton.reactive = false;
        prompt.cancelButton.can_focus = false;
        this._dialog._a11yMenuButton.hide();
        prompt._entryArea.x_align = Clutter.ActorAlign.CENTER;
        prompt._entryArea.y_align = Clutter.ActorAlign.CENTER;
        prompt._passwordEntry.show_peek_icon = false;

        // How far the center of the screen is from the top of the prompt. GDM
        // uses the height of the avatar here, even when it is hidden.
        prompt.getYAlignmentOffset = () => prompt._mainBox.height / 2 + FIELD_OFFSET;

        // fade_on_empty
        const entry = prompt._passwordEntry;
        let fadeId = 0;
        const fade = opacity => entry.ease({
            opacity,
            duration: FADE_TIME,
            mode: Clutter.AnimationMode.EASE_OUT_QUAD,
        });
        entry.opacity = 0;

        const setPlaceholder = () => {
            const hint = entry.hint_actor;
            if (hint?.text && hint.text !== PLACEHOLDER)
                hint.text = PLACEHOLDER;
        };
        entry.connectObject('notify::hint-text', setPlaceholder, this);
        entry.clutter_text.connectObject('text-changed', () => {
            this._cancelLater(fadeId);
            if (entry.text) {
                prompt.remove_style_class_name('hl-failed');
                fade(255);
            } else {
                fadeId = this._later(FADE_TIMEOUT, () => fade(0));
            }
        }, this);

        // check_color and fail_color
        prompt.connectObject('loading', (_, loading) => {
            if (loading)
                prompt.add_style_class_name('hl-checking');
            else
                prompt.remove_style_class_name('hl-checking');
        }, this);
        prompt._userVerifier.connectObject('verification-failed',
            () => prompt.add_style_class_name('hl-failed'), this);

        // GDM's hint reads "(or place finger on reader)"
        const message = prompt._message;
        message.connectObject('notify::text', () => {
            if (message.has_style_class_name('login-dialog-message-hint') &&
                message.text && message.text !== FINGERPRINT_TEXT)
                message.text = FINGERPRINT_TEXT;
        }, this);
    }

    // GNOME only looks for a reader when unlocking a session, never at login
    // (authServicesLegacy.js, _connectFingerprintManager). Hand it over here.
    _enableFingerprint() {
        const manager = getFingerprintManager();
        const attach = () => {
            const service = this._dialog?._authPrompt._userVerifier._authServices
                .find(s => s.constructor.RoleToService?.fingerprint === 'gdm-fingerprint');
            if (!service || !manager.readerFound || service._fingerprintManager)
                return;

            service._fingerprintManager = manager;
            service._updateEnabledMechanisms();
            // Already waiting for a password: restart so the reader starts too.
            if (this._dialog._userName)
                service.emit('reset', {softReset: true, reuseEntryText: true});
        };

        manager.connectObject('reader-type-changed', attach, this);
        attach();
    }

    // The reader only starts once a user is picked. With a single account, pick
    // it right away so that password and fingerprint are both live.
    _autoSelectUser() {
        const dialog = this._dialog;
        let pending = 0;

        const select = () => {
            pending = 0;
            const items = [...dialog._userList._items.values()];
            if (items.length !== 1 || !dialog._userSelectionBox.visible ||
                dialog._authPrompt.verificationStatus !== NOT_VERIFYING)
                return;

            dialog._userName = items[0].user.get_user_name();
            dialog._updateSessions();
            dialog._setUserListExpanded(false);
            dialog._beginVerificationForItem(items[0]);
        };
        const schedule = () => {
            this._cancelLater(pending);
            dialog._userSelectionBox.opacity = dialog._userList._items.size > 1 ? 255 : 0;
            // The delay also keeps a broken PAM stack from looping hard.
            pending = this._later(250, select);
        };

        dialog._authPrompt.connectObject('reset', schedule, this);
        dialog._userList.connectObject('item-added', schedule, this);
        schedule();
    }
}
