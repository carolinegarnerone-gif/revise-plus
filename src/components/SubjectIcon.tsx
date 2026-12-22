import {
  Atom,
  BookOpen,
  Calculator,
  Compass,
  Cpu,
  Dumbbell,
  FlaskConical,
  Globe,
  GraduationCap,
  Landmark,
  Languages,
  Leaf,
  Music,
  Palette,
  PenTool,
} from 'lucide-react';
import { SubjectIconKey } from '../types';

interface SubjectIconProps {
  icon: SubjectIconKey;
  className?: string;
}

export function SubjectIcon({ icon, className = 'w-5 h-5' }: SubjectIconProps) {
  switch (icon) {
    case 'calculator':
      return <Calculator className={className} />;
    case 'book-open':
      return <BookOpen className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'landmark':
      return <Landmark className={className} />;
    case 'flask':
      return <FlaskConical className={className} />;
    case 'leaf':
      return <Leaf className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    case 'palette':
      return <Palette className={className} />;
    case 'music':
      return <Music className={className} />;
    case 'languages':
      return <Languages className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'pen-tool':
      return <PenTool className={className} />;
    case 'dumbbell':
      return <Dumbbell className={className} />;
    case 'atom':
      return <Atom className={className} />;
    case 'graduation-cap':
    default:
      return <GraduationCap className={className} />;
  }
}
