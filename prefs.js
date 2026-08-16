import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk';

import {
    ExtensionPreferences,
    gettext as _,
} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class OsdControlsPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();

        window.default_width = 620;
        window.default_height = 560;

        window.add(this._addToDesktopPage());
        window.add(this._notificationPage(settings));
        window.add(this._osdPage(settings));
        window.add(this._macroPage(settings));
        window.add(this._lockKeysPage(settings));
    }

    _page(title, iconName) {
        return new Adw.PreferencesPage({title: _(title), iconName});
    }

    _addToDesktopPage() {
        const page = this._page('Add to Desktop', 'desktop-symbolic');

        const group = new Adw.PreferencesGroup({
            title: _('Add to Desktop'),
            description: _('Adds an “Add to Desktop” action to application icon menus in the GNOME overview.'),
        });

        group.add(new Adw.ActionRow({
            title: _('Feature'),
            subtitle: _('Right-click an application icon in the overview and choose “Add to Desktop”.'),
        }));

        group.add(new Adw.ActionRow({
            title: _('Desktop shortcut'),
            subtitle: _('The selected application .desktop file is copied to your Desktop and marked trusted.'),
        }));

        page.add(group);
        return page;
    }

    _notificationPage(settings) {
        const page = this._page('Notifications', 'preferences-system-notifications-symbolic');

        const group = new Adw.PreferencesGroup({
            title: _('Notification Banner Position'),
            description: _('Choose where GNOME notification banners appear.'),
        });

        const positions = [
            _('Right Bottom'),
            _('Right Center'),
            _('Right Upper'),
            _('Middle Bottom'),
            _('Middle Center'),
            _('Middle Upper'),
            _('Left Bottom'),
            _('Left Center'),
            _('Left Upper'),
        ];

        const row = new Adw.ComboRow({
            title: _('Position'),
            subtitle: _('Notification banners are moved immediately when this is changed.'),
            model: Gtk.StringList.new(positions),
            selected: settings.get_int('notification-position'),
        });

        row.connect('notify::selected', () => {
            settings.set_int('notification-position', row.selected);
        });

        group.add(row);
        page.add(group);
        return page;
    }

    _osdPage(settings) {
        const page = this._page('Volume OSD', 'audio-volume-high-symbolic');

        const group = new Adw.PreferencesGroup({
            title: _('Volume OSD'),
            description: _('Show the volume percentage as a number and optionally adapt the Quick Settings volume sliders.'),
        });

        const numberOptions = [
            ['left', _('Left')],
            ['right', _('Right')],
            ['hidden', _('Hidden')],
        ];
        const numberRow = this._comboFromPairs(
            _('Number position'),
            _('Position of the volume percentage in the OSD.'),
            numberOptions,
            settings.get_string('osd-number-position')
        );

        const iconOptions = [
            ['hidden', _('Hidden')],
            ['left', _('Left')],
            ['right', _('Right')],
        ];
        const iconRow = this._comboFromPairs(
            _('Icon position'),
            _('Position of the volume icon in the OSD.'),
            iconOptions,
            settings.get_string('osd-icon-position')
        );

        numberRow.connect('notify::selected', () => {
            settings.set_string('osd-number-position', numberOptions[numberRow.selected][0]);
        });
        iconRow.connect('notify::selected', () => {
            settings.set_string('osd-icon-position', iconOptions[iconRow.selected][0]);
        });

        group.add(numberRow);
        group.add(iconRow);

        const switchRow = new Adw.SwitchRow({
            title: _('Adapt panel menu slider'),
            subtitle: _('Also replace the Quick Settings audio slider icon/number layout.'),
            active: settings.get_boolean('osd-adapt-panel-menu'),
        });
        settings.bind(
            'osd-adapt-panel-menu',
            switchRow,
            'active',
            Gio.SettingsBindFlags.DEFAULT
        );
        group.add(switchRow);

        page.add(group);
        return page;
    }

    _comboFromPairs(title, subtitle, options, value) {
        const row = new Adw.ComboRow({
            title,
            subtitle,
            model: Gtk.StringList.new(options.map(option => option[1])),
            selected: Math.max(0, options.findIndex(option => option[0] === value)),
        });
        return row;
    }

    _macroPage(settings) {
        const page = this._page('Macro Key', 'input-keyboard-symbolic');

        const general = new Adw.PreferencesGroup({
            title: _('Macro Key Launcher'),
            description: _('Launch an installed application or a command with the dedicated Xiaomi Macro Key.'),
        });

        const enabledRow = new Adw.SwitchRow({
            title: _('Enable Macro Key'),
            subtitle: _('Allow the configured Macro Key action to run.'),
        });
        settings.bind(
            'macro-enabled',
            enabledRow,
            'active',
            Gio.SettingsBindFlags.DEFAULT
        );
        general.add(enabledRow);

        const applications = this._getApplications();
        const names = applications.map(application => application.name);

        const applicationRow = new Adw.ComboRow({
            title: _('Application'),
            subtitle: _('Choose an installed application to launch.'),
            model: Gtk.StringList.new(names),
        });

        const savedApplication = settings.get_string('macro-application-id').trim();
        const savedIndex = applications.findIndex(application => application.id === savedApplication);
        applicationRow.selected = savedIndex >= 0 ? savedIndex : Gtk.INVALID_LIST_POSITION;

        applicationRow.connect('notify::selected', () => {
            const index = applicationRow.selected;
            if (index < 0 || index >= applications.length)
                return;

            settings.set_string('macro-application-id', applications[index].id);
            settings.set_string('macro-command', '');
            commandRow.text = '';
        });

        general.add(applicationRow);

        const testApplicationButton = new Gtk.Button({
            label: _('Test Application'),
            valign: Gtk.Align.CENTER,
        });
        testApplicationButton.add_css_class('suggested-action');
        testApplicationButton.connect('clicked', () => {
            const index = applicationRow.selected;
            if (index >= 0 && index < applications.length)
                this._launchApplication(applications[index].id);
        });

        const testApplicationRow = new Adw.ActionRow({
            title: _('Test'),
            subtitle: _('Launch the selected application now.'),
        });
        testApplicationRow.add_suffix(testApplicationButton);
        general.add(testApplicationRow);

        const commandGroup = new Adw.PreferencesGroup({
            title: _('Manual Command'),
            description: _('Alternatively, enter a command or script to execute.'),
        });

        const commandRow = new Adw.EntryRow({
            title: _('Command'),
            text: settings.get_string('macro-command').trim(),
        });
        commandRow.set_show_apply_button(true);
        commandRow.connect('apply', () => {
            settings.set_string('macro-command', commandRow.text.trim());
            settings.set_string('macro-application-id', '');
            applicationRow.selected = Gtk.INVALID_LIST_POSITION;
        });
        commandGroup.add(commandRow);

        const testCommandButton = new Gtk.Button({
            label: _('Test Command'),
            valign: Gtk.Align.CENTER,
        });
        testCommandButton.connect('clicked', () => {
            const command = commandRow.text.trim();
            if (command)
                this._launchCommand(command);
        });

        const testCommandRow = new Adw.ActionRow({
            title: _('Test'),
            subtitle: _('Run the manually entered command now.'),
        });
        testCommandRow.add_suffix(testCommandButton);
        commandGroup.add(testCommandRow);

        const keyGroup = new Adw.PreferencesGroup({
            title: _('Keyboard'),
            description: _('The original Macro Key Launcher uses the XF86Assistant key symbol.'),
        });
        keyGroup.add(new Adw.ActionRow({
            title: _('Assigned key'),
            subtitle: _('XF86Assistant'),
        }));

        page.add(general);
        page.add(commandGroup);
        page.add(keyGroup);
        return page;
    }

    _getApplications() {
        const applications = [];

        for (const app of Gio.AppInfo.get_all()) {
            if (!app.should_show() || !(app instanceof Gio.DesktopAppInfo))
                continue;

            const id = app.get_id();
            const name = app.get_display_name();
            if (id && name)
                applications.push({id, name});
        }

        applications.sort((a, b) => a.name.localeCompare(b.name, undefined, {sensitivity: 'base'}));
        return applications;
    }

    _launchApplication(desktopId) {
        try {
            const application = Gio.DesktopAppInfo.new(desktopId);
            if (application)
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

    _lockKeysPage(settings) {
        const page = this._page('Lock Keys', 'input-keyboard-symbolic');

        const capsGroup = new Adw.PreferencesGroup({
            title: _('Caps Lock'),
            description: _('Configure the Caps Lock indicator and state-change notification.'),
        });

        const capsEnabled = new Adw.SwitchRow({
            title: _('Enable Caps Lock'),
            subtitle: _('Show the Caps Lock indicator and notifications.'),
        });
        settings.bind('capslock-enabled', capsEnabled, 'active', Gio.SettingsBindFlags.DEFAULT);
        capsGroup.add(capsEnabled);

        capsGroup.add(this._lockKeyModeRow(
            settings,
            'capslock-notification',
            _('Notifications'),
            _('How Caps Lock state changes are shown.'),
            [
                ['off', _('Off')],
                ['compact', _('Compact')],
                ['osd', _('OSD')],
            ]
        ));

        capsGroup.add(this._lockKeyModeRow(
            settings,
            'capslock-indicator',
            _('Top Bar Indicator'),
            _('When the Caps Lock icon is shown in the top bar.'),
            [
                ['never', _('Never')],
                ['when-active', _('When Active')],
                ['always', _('Always')],
            ]
        ));

        const numGroup = new Adw.PreferencesGroup({
            title: _('Num Lock'),
            description: _('Configure the Num Lock indicator and state-change notification.'),
        });

        const numEnabled = new Adw.SwitchRow({
            title: _('Enable Num Lock'),
            subtitle: _('Show the Num Lock indicator and notifications.'),
        });
        settings.bind('numlock-enabled', numEnabled, 'active', Gio.SettingsBindFlags.DEFAULT);
        numGroup.add(numEnabled);

        numGroup.add(this._lockKeyModeRow(
            settings,
            'numlock-notification',
            _('Notifications'),
            _('How Num Lock state changes are shown.'),
            [
                ['off', _('Off')],
                ['compact', _('Compact')],
                ['osd', _('OSD')],
            ]
        ));

        numGroup.add(this._lockKeyModeRow(
            settings,
            'numlock-indicator',
            _('Top Bar Indicator'),
            _('When the Num Lock icon is shown in the top bar.'),
            [
                ['never', _('Never')],
                ['when-active', _('When Active')],
                ['always', _('Always')],
            ]
        ));

        page.add(capsGroup);
        page.add(numGroup);
        return page;
    }

    _lockKeyModeRow(settings, key, title, subtitle, options) {
        const row = new Adw.ComboRow({
            title,
            subtitle,
            model: Gtk.StringList.new(options.map(option => option[1])),
            selected: Math.max(0, options.findIndex(option => option[0] === settings.get_string(key))),
        });

        row.connect('notify::selected', () => {
            settings.set_string(key, options[row.selected][0]);
        });

        return row;
    }
}
