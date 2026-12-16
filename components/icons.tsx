import { ArrowRightGlyph20 } from './icons/ArrowRightGlyph20';
import { ArrowRotateAnticlockwiseGlyph20 } from './icons/ArrowRotateAnticlockwiseGlyph20';
import { BrightnessIncreaseGlyph20 } from './icons/BrightnessIncreaseGlyph20';
import { EyeOutline18 } from './icons/EyeOutline18';
import { NightShiftGlyph20 } from './icons/NightShiftGlyph20';

export function ResetIcon() {
  return <ArrowRotateAnticlockwiseGlyph20 aria-hidden="true" />;
}

export function Sun() {
  return <BrightnessIncreaseGlyph20 aria-hidden="true" />;
}

export function Moon() {
  return <NightShiftGlyph20 aria-hidden="true" />;
}

export function PilgrimIcon() {
  return <EyeOutline18 size={44} strokeWidth={1} aria-hidden="true" />;
}

export function Arrow() {
  return <ArrowRightGlyph20 className="arrow" aria-hidden="true" />;
}
