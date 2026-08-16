import Clutter from 'gi://Clutter';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

export class NotificationPositionFeature {
    constructor(settings) {
        this._settings = settings;
        this._bannerActor = Main.messageTray._bannerBin ?? Main.messageTray.actor ?? null;
        this._originalBannerAlignment = Main.messageTray.bannerAlignment;
        this._originalYAlign = (this._bannerActor && this._bannerActor.get_y_align)
            ? this._bannerActor.get_y_align()
            : Clutter.ActorAlign.START;
        this._settingsChangedId = 0;
    }

    enable() {
        this._settingsChangedId = this._settings.connect(
            'changed::notification-position',
            () => this._onChange()
        );
        this._onChange();
    }

    disable() {
        this._restore();
        if (this._settingsChangedId)
            this._settings.disconnect(this._settingsChangedId);
        this._settingsChangedId = 0;
    }

    _onChange() {
        const position = this._settings.get_int('notification-position');
        const horizontal = position % 3;
        const vertical = Math.floor(position / 3);

        const alignX = horizontal === 0
            ? Clutter.ActorAlign.END
            : horizontal === 1
                ? Clutter.ActorAlign.CENTER
                : Clutter.ActorAlign.START;

        // Values are kept in the same order as the original extension:
        // right-bottom, right-center, right-upper, middle-bottom, ...
        const x = [Clutter.ActorAlign.END, Clutter.ActorAlign.END, Clutter.ActorAlign.END,
            Clutter.ActorAlign.CENTER, Clutter.ActorAlign.CENTER, Clutter.ActorAlign.CENTER,
            Clutter.ActorAlign.START, Clutter.ActorAlign.START, Clutter.ActorAlign.START][position];
        const y = [Clutter.ActorAlign.END, Clutter.ActorAlign.CENTER, Clutter.ActorAlign.START,
            Clutter.ActorAlign.END, Clutter.ActorAlign.CENTER, Clutter.ActorAlign.START,
            Clutter.ActorAlign.END, Clutter.ActorAlign.CENTER, Clutter.ActorAlign.START][position];

        Main.messageTray.bannerAlignment = x;
        this._bannerActor?.set_y_align?.(y);
    }

    _restore() {
        Main.messageTray.bannerAlignment = this._originalBannerAlignment;
        this._bannerActor?.set_y_align?.(this._originalYAlign);
    }
}
