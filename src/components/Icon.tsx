import type { CSSProperties } from "react";
import {
  AlertTriangle,
  AlignCenter,
  AlignLeft,
  AlignRight,
  AppWindow,
  ArrowRight,
  Blend,
  BookOpen,
  Captions,
  CircleCheck,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cloud,
  CircleHelp,
  Eye,
  EyeOff,
  ClipboardPaste,
  Copy,
  Eraser,
  Download,
  Key,
  Languages,
  Layers3,
  LockKeyhole,
  LockKeyholeOpen,
  Mic,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
  Waves,
  X,
  type LucideIcon,
} from "lucide-react";

/**
 * Icon set backed by tree-shakeable Lucide SVG components. Icons render at
 * 1em and inherit the current text color.
 */

export type IconName =
  | "align-left"
  | "align-center"
  | "align-right"
  | "arrow-right"
  | "blend"
  | "book-open"
  | "pause"
  | "pencil"
  | "play"
  | "stop"
  | "close"
  | "chevron-up"
  | "chevron-left"
  | "chevron-right"
  | "chevron-down"
  | "eraser"
  | "gear"
  | "sparkles"
  | "checkmark"
  | "checkmark-circle"
  | "captions-bubble"
  | "key"
  | "exclamation-triangle"
  | "app-window"
  | "cloud"
  | "help"
  | "languages"
  | "layers"
  | "lock"
  | "unlock"
  | "plus"
  | "search"
  | "shield-check"
  | "trash"
  | "upload"
  | "waves"
  | "microphone"
  | "speaker"
  | "eye"
  | "eye-off"
  | "clipboard"
  | "copy"
  | "download";

const ICONS: Record<IconName, LucideIcon> = {
  "align-left": AlignLeft,
  "align-center": AlignCenter,
  "align-right": AlignRight,
  "arrow-right": ArrowRight,
  blend: Blend,
  "book-open": BookOpen,
  pause: Pause,
  pencil: Pencil,
  play: Play,
  stop: Square,
  close: X,
  "chevron-up": ChevronUp,
  "chevron-down": ChevronDown,
  "chevron-left": ChevronLeft,
  "chevron-right": ChevronRight,
  eraser: Eraser,
  gear: Settings,
  sparkles: Sparkles,
  checkmark: Check,
  "checkmark-circle": CircleCheck,
  "captions-bubble": Captions,
  key: Key,
  "exclamation-triangle": AlertTriangle,
  "app-window": AppWindow,
  cloud: Cloud,
  help: CircleHelp,
  languages: Languages,
  layers: Layers3,
  lock: LockKeyhole,
  unlock: LockKeyholeOpen,
  plus: Plus,
  search: Search,
  "shield-check": ShieldCheck,
  trash: Trash2,
  upload: Upload,
  waves: Waves,
  microphone: Mic,
  speaker: Volume2,
  eye: Eye,
  "eye-off": EyeOff,
  clipboard: ClipboardPaste,
  copy: Copy,
  download: Download,
};

interface IconProps {
  name: IconName;
  className?: string;
  style?: CSSProperties;
}

export function Icon({ name, className, style }: IconProps) {
  const Component = ICONS[name];
  return (
    <Component
      className={className}
      style={style}
      width="1em"
      height="1em"
      aria-hidden="true"
    />
  );
}
