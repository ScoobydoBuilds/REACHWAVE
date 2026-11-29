/*
 * Adapted from Uiverse.io by aguerquin - https://uiverse.io/aguerquin/pretty-bat-39
 * MIT License, Copyright (c) aguerquin (Alexis Guerquin)
 */

import cubeStyles from "./CubeFlipLabel.module.css";

export const CUBE_TRIGGER_CLASS = cubeStyles.trigger;

interface CubeFlipLabelProps {
  label: string;
  hoverLabel?: string;
}

export function CubeFlipLabel({ label, hoverLabel }: CubeFlipLabelProps) {
  return (
    <span className={cubeStyles.cube}>
      <span className={cubeStyles.sizer} aria-hidden="true">
        {hoverLabel ?? label}
      </span>
      <span className={`${cubeStyles.side} ${cubeStyles.front}`}>{label}</span>
      <span className={`${cubeStyles.side} ${cubeStyles.top}`} aria-hidden="true">
        {hoverLabel ?? label}
      </span>
    </span>
  );
}
