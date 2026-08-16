import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {AddToDesktopFeature} from './add-to-desktop.js';
import {NotificationPositionFeature} from './notification-position.js';
import {OsdVolumeFeature} from './osd-volume.js';
import {MacroKeyFeature} from './macro-key.js';
import {Configuration, ExtensionIcons, LockKeysIndicator} from './lockkeys.js';

export default class OsdControlsExtension extends Extension {
    enable() {
        const settings = this.getSettings();

        this._features = [
            new AddToDesktopFeature(),
            new NotificationPositionFeature(settings),
            new OsdVolumeFeature(settings),
            new MacroKeyFeature(settings),
        ];

        for (const feature of this._features)
            feature.enable();

        const config = new Configuration(settings);
        const icons = new ExtensionIcons(this.dir);

        this._lockKeysIndicator = new LockKeysIndicator(config, icons);
        Main.panel.addToStatusArea('osd-controls-lockkeys', this._lockKeysIndicator, 2);
        this._lockKeysIndicator.setActive(true);

        this._settings = settings;
    }

    disable() {
        if (this._lockKeysIndicator) {
            this._lockKeysIndicator.setActive(false);
            this._lockKeysIndicator.destroy();
            this._lockKeysIndicator = null;
        }

        if (this._features) {
            for (const feature of [...this._features].reverse())
                feature.disable();
            this._features = null;
        }

        this._settings = null;
    }
}
