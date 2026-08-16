# OSD Controls

Unified GNOME Shell 50 extension.

UUID: `osd-controls@dibacii.com`

Features:
- Add to Desktop
- Notification banner position
- Volume OSD number
- Macro Key Launcher
- Lock Keys

Each feature has its own tab in the extension preferences.

The merged extension uses one GSettings schema:
`org.gnome.shell.extensions.osd-controls`

Original extension schemas are not used by the merged runtime.

Install with GNOME Extensions:
```bash
gnome-extensions install osd-controls@dibacii.com.zip
gnome-extensions enable osd-controls@dibacii.com
```

For clean testing, disable/remove the five original extensions first so their Shell patches and indicators are not duplicated.
