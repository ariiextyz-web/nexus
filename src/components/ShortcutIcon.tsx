import {
  Activity,
  Code2,
  Copy,
  Cpu,
  FolderOpen,
  Globe,
  PlugZap,
  RefreshCw,
  RotateCw,
  ShieldCheck,
  Terminal,
  Trash2,
  Zap,
} from 'lucide-react';
import type { ShortcutIconName } from '../types/nexus.ts';

interface ShortcutIconProps {
  name: ShortcutIconName;
  className?: string;
}

export function ShortcutIcon({ name, className = 'w-4 h-4' }: ShortcutIconProps) {
  switch (name) {
    case 'refresh':
      return <RefreshCw className={className} />;
    case 'rotate':
      return <RotateCw className={className} />;
    case 'trash':
      return <Trash2 className={className} />;
    case 'plug':
      return <PlugZap className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'activity':
      return <Activity className={className} />;
    case 'terminal':
      return <Terminal className={className} />;
    case 'folder':
      return <FolderOpen className={className} />;
    case 'code':
      return <Code2 className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'shield':
      return <ShieldCheck className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    case 'copy':
      return <Copy className={className} />;
    default:
      return <Terminal className={className} />;
  }
}
