// Central game settings. Change numbers here to tune the game.
export const CONFIG = {
  // Collection tray
  TRAY_SLOTS: 7,
  MATCH_COUNT: 3,
  SLOT_GAP: 0.98,
  TRAY_Z: 5.5,
  TRAY_ITEM_SCALE: 0.82,

  // Board (the table where goods are piled)
  BOARD_W: 6.8,
  BOARD_D: 8.0,
  CELL: 1.2,
  GRID_COLS: 5,
  GRID_ROWS: 6,
  ITEM_RADIUS: 0.56,
  ITEM_SIZE: 1.15,

  // Camera
  CAM_FOV: 40,
  CAM_ELEVATION_DEG: 60,
  VIEW_WIDTH: 8.4,
  VIEW_DEPTH: 12.6,
  CAM_TARGET_Z: 0.95,

  // Scoring / rewards
  POINTS_PER_MATCH: 100,
  COINS_PER_LEVEL: 20,

  SAVE_KEY: 'goodsmatch3d_save_v1',
};
