export const SHORTCUT_GROUPS = [
  {
    title: 'Global',
    shortcuts: [
      { keys: ['/'], description: 'Search systems on the map' },
      { keys: ['Alt', 'Enter'], description: 'Toggle fullscreen' },
      { keys: ['Alt', 'Shift', '← / →'], description: 'Switch map tabs' },
      { keys: ['?'], description: 'Open this shortcut guide' },
    ],
  },
  {
    title: 'Map',
    shortcuts: [
      { keys: ['Alt', '2'], description: 'Add a system' },
      { keys: ['Ctrl / Cmd', 'D'], description: 'Delete selected systems' },
      { keys: ['Delete'], description: 'Delete selected systems' },
      { keys: ['Space', 'Drag'], description: 'Pan the Pathfinder map' },
    ],
  },
  {
    title: 'Contextual',
    shortcuts: [
      { keys: ['Ctrl / Cmd', 'A'], description: 'Select all signatures' },
      { keys: ['Ctrl / Cmd', 'Z'], description: 'Undo deleted signatures' },
      { keys: ['Delete / Backspace'], description: 'Delete the selected signature or structure' },
      { keys: ['Ctrl / Cmd', 'Enter'], description: 'Submit a comment' },
    ],
  },
] as const;
