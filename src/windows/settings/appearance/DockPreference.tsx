import { Switch } from "../../../components/inputs/Switch";
import { I18N } from "../../../lib/i18n";
import { useStore } from "../../../lib/store";
import { SettingsRow } from "../controls/SettingsPrimitives";
import { useSingleFlightToastAction } from "../feedback/useSettingsToast";

/** The native command also rejects this preference on other platforms. */
export function DockPreference() {
  const show = useStore((state) => state.settings.showInDock);
  const save = useStore((state) => state.saveSettings);
  const { pending, run } = useSingleFlightToastAction();
  if (typeof navigator === "undefined" || !/Macintosh|MacIntel/i.test(navigator.userAgent + " " + navigator.platform)) {
    return null;
  }
  return (
    <>
      <SettingsRow label={I18N.settings.showInDock}>
        <Switch
          aria-label={I18N.settings.showInDock}
          checked={show}
          disabled={pending}
          onChange={(showInDock) => {
            void run(() => save({ showInDock }), I18N.settings.dockSaveFailed);
          }}
        />
      </SettingsRow>
      <div className="settings-divider" />
    </>
  );
}
