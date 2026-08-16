import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

export class MacroKeyFeature {
    constructor(settings) {
        this._settings = settings;
    }

    enable() {
        Main.wm.addKeybinding(
            'macro-keybinding',
            this._settings,
            Meta.KeyBindingFlags.NONE,
            Shell.ActionMode.ALL,
            () => this._onPressed()
        );
    }

    disable() {
        Main.wm.removeKeybinding('macro-keybinding');
    }

    _onPressed() {
        if (!this._settings.get_boolean('macro-enabled'))
            return;

        const applicationId = this._settings.get_string('macro-application-id').trim();
        if (applicationId) {
            this._launchApplication(applicationId);
            return;
        }

        const command = this._settings.get_string('macro-command').trim();
        if (command)
            this._launchCommand(command);
    }

    _launchApplication(desktopId) {
        try {
            const application = Gio.DesktopAppInfo.new(desktopId);
            if (!application) {
                console.error(`OSD Controls: application not found: ${desktopId}`);
                return;
            }
            application.launch([], null);
        } catch (error) {
            console.error(`OSD Controls: failed to launch ${desktopId}: ${error}`);
        }
    }

    _launchCommand(command) {
        try {
            GLib.spawn_command_line_async(command);
        } catch (error) {
            console.error(`OSD Controls: failed to execute "${command}": ${error}`);
        }
    }
}
