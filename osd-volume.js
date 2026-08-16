import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {InjectionTracker} from './modules/sdt/injection.js';
import {SliderNumberPatch, QuickSettingsSliderNumberPatch} from './modules/slider.js';

export class OsdVolumeFeature {
    constructor(settings) {
        this._settings = settings;
        this._settingsId = 0;
        this._monitorId = 0;
        this._patches = [];
        this._tracker = null;
    }

    enable() {
        this._settingsId = this._settings.connect(
            'changed::osd-adapt-panel-menu',
            () => this._repatch()
        );
        this._monitorId = Main.layoutManager.connect(
            'monitors-changed',
            () => this._repatch()
        );
        this._patch();
    }

    disable() {
        if (this._settingsId)
            this._settings.disconnect(this._settingsId);
        if (this._monitorId)
            Main.layoutManager.disconnect(this._monitorId);
        this._settingsId = 0;
        this._monitorId = 0;
        this._unpatch();
    }

    _repatch() {
        this._unpatch();
        this._patch();
    }

    _patch() {
        this._tracker = new InjectionTracker();
        const qs = Main.panel.statusArea.quickSettings;

        this._patches = this.osdWindows.map(
            window => new SliderNumberPatch(window, this._settings)
        );

        if (!this._settings.get_boolean('osd-adapt-panel-menu'))
            return;

        const patchQuickSettings = () => {
            for (const widget of [qs._volumeInput?._input, qs._volumeOutput?._output]) {
                if (widget)
                    this._patches.push(new QuickSettingsSliderNumberPatch(widget, this._settings));
            }
        };

        const indicatorsReady = '_volumeInput' in qs;
        if (indicatorsReady) {
            patchQuickSettings();
        } else {
            const injection = this._tracker.injectProperty(
                qs,
                '_addItems' in qs ? '_addItems' : '_addItemsBefore',
                (...args) => {
                    patchQuickSettings();
                    injection.clear();
                    injection.previous.call(qs, ...args);
                }
            );
        }
    }

    _unpatch() {
        this._tracker?.clearAll();
        this._tracker = null;

        for (const patch of this._patches)
            patch.unpatch();

        this._patches = [];
    }

    get osdWindows() {
        return Main.osdWindowManager._osdWindows;
    }
}
