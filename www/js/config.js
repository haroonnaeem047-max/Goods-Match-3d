// Central game settings. Change numbers here to tune the game.
export const CONFIG = {
  // Collection tray
  TRAY_SLOTS: 7,
  MATCH_COUNT: 3,
  SLOT_GAP: 1.02,
  TRAY_Z: 6.4,
  TRAY_ITEM_SCALE: 0.86,

  // Board (the table where goods are piled)
  BOARD_W: 7.4,
  BOARD_D: 10,
  CELL: 1.05,
  GRID_COLS: 6,
  GRID_ROWS: 9,
  ITEM_RADIUS: 0.46,
  ITEM_SIZE: 0.95,

  // Camera
  CAM_FOV: 40,
  CAM_ELEVATION_DEG: 66,
  VIEW_WIDTH: 10,
  VIEW_DEPTH: 14,
  CAM_TARGET_Z: 0.9,

  // Scoring / rewards
  POINTS_PER_MATCH: 100,
  COINS_PER_LEVEL: 20,

  SAVE_KEY: 'goodsmatch3d_save_v1',
};
