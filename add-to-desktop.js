import * as ShortcutMaker from './shortcutMaker.js';
import * as AppDisplay from 'resource:///org/gnome/shell/ui/appDisplay.js';

export class AddToDesktopFeature {
    constructor() {
        this._oldPopupMenu = null;
    }

    enable() {
        this._oldPopupMenu = AppDisplay.AppIcon.prototype.popupMenu;
        ShortcutMaker.editIconClass(this._oldPopupMenu);
    }

    disable() {
        if (this._oldPopupMenu)
            AppDisplay.AppIcon.prototype.popupMenu = this._oldPopupMenu;
        this._oldPopupMenu = null;
    }
}
