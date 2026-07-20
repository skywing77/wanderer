import { Dialog } from 'primereact/dialog';
import { SHORTCUT_GROUPS } from './constants';

export interface KeyboardShortcutsDialogProps {
  visible: boolean;
  onHide: () => void;
}

export const KeyboardShortcutsDialog = ({ visible, onHide }: KeyboardShortcutsDialogProps) => (
  <Dialog
    header="Keyboard Shortcuts"
    visible={visible}
    draggable={false}
    className="w-[520px] max-w-[calc(100vw-2rem)]"
    onHide={onHide}
  >
    <div className="flex flex-col gap-5 text-sm">
      {SHORTCUT_GROUPS.map(group => (
        <section key={group.title} aria-labelledby={`shortcut-group-${group.title.toLowerCase()}`}>
          <h3
            id={`shortcut-group-${group.title.toLowerCase()}`}
            className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-400"
          >
            {group.title}
          </h3>
          <dl className="flex flex-col gap-2">
            {group.shortcuts.map(shortcut => (
              <div
                key={`${shortcut.keys.join('-')}-${shortcut.description}`}
                className="flex items-center justify-between gap-4"
              >
                <dt className="text-stone-200">{shortcut.description}</dt>
                <dd className="flex shrink-0 items-center gap-1">
                  {shortcut.keys.map(key => (
                    <kbd
                      key={key}
                      className="rounded border border-stone-600 bg-stone-800 px-1.5 py-0.5 font-mono text-xs text-stone-100"
                    >
                      {key}
                    </kbd>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  </Dialog>
);
