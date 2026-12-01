import type { LucideIcon } from 'lucide-react';
import {
  ArrowRightLeft,
  Ban,
  BookMarked,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  Car,
  Clock,
  CloudSun,
  Coffee,
  Compass,
  FileText,
  Film,
  Globe,
  GraduationCap,
  Handshake,
  Hash,
  Heart,
  HeartPulse,
  HelpCircle,
  Home,
  KeyRound,
  Layers,
  Luggage,
  Mail,
  MapPin,
  MessageCircle,
  Music,
  Palette,
  PawPrint,
  Phone,
  Pill,
  Plane,
  Shapes,
  Shirt,
  ShoppingBag,
  Sparkles,
  Stethoscope,
  Trees,
  Trophy,
  Users,
  Utensils,
} from 'lucide-react';

interface IconRule {
  pattern: RegExp;
  icon: LucideIcon;
}

const SLUG_ICON_RULES: IconRule[] = [
  { pattern: /food-and-drinks|order-food|drink|cafe/, icon: Coffee },
  { pattern: /food|eat|kitchen|restaurant|meal|cook|taste/, icon: Utensils },
  { pattern: /animal|pet/, icon: PawPrint },
  { pattern: /plural/, icon: Layers },
  { pattern: /possession|possess|belong/, icon: KeyRound },
  { pattern: /accusative|dative|ablative|locative|case|suffix/, icon: BookMarked },
  { pattern: /negation|prohibition|nothing-nobody/, icon: Ban },
  { pattern: /describing|adjective|compare|size|quality/, icon: Shapes },
  { pattern: /question|ask/, icon: HelpCircle },
  { pattern: /profession|work|job|colleague|office/, icon: Briefcase },
  { pattern: /cloth|wear|fashion/, icon: Shirt },
  { pattern: /color|colour/, icon: Palette },
  { pattern: /number|count|price|money/, icon: Hash },
  { pattern: /telling-time|clock|hour/, icon: Clock },
  { pattern: /time|day|week|schedule|calendar|month|season|year/, icon: Calendar },
  { pattern: /pharmacy|medicine/, icon: Pill },
  { pattern: /doctor|hospital|health/, icon: Stethoscope },
  { pattern: /body|symptom|sick|ill/, icon: HeartPulse },
  { pattern: /family|parent|child|friend|neighbor|people/, icon: Users },
  { pattern: /date|love|personal-life|emotion|feel/, icon: Heart },
  { pattern: /city|town|building|hotel|book-a-hotel/, icon: Building2 },
  { pattern: /home|house|room|live|apartment/, icon: Home },
  { pattern: /place|direction|street|location/, icon: MapPin },
  { pattern: /flight|airport|plane/, icon: Plane },
  { pattern: /trip|vacation|travel|holiday|journey/, icon: Luggage },
  { pattern: /transport|bus|car|drive|traffic/, icon: Car },
  { pattern: /shop|store|buy|market/, icon: ShoppingBag },
  { pattern: /weather|nature|park|mountain|sea|forest/, icon: CloudSun },
  { pattern: /tree|garden|outdoor/, icon: Trees },
  { pattern: /movie|cinema|tv|show/, icon: Film },
  { pattern: /music|song|art/, icon: Music },
  { pattern: /hobby|hobbies|interest|sport|free-time|fun/, icon: Sparkles },
  { pattern: /study|school|university|learn|education/, icon: GraduationCap },
  { pattern: /language|country|from|world|nationality/, icon: Globe },
  { pattern: /document|passport|ticket|letter/, icon: FileText },
  { pattern: /invitation|invite|mail/, icon: Mail },
  { pattern: /accept|declin|agree|polite|help|lets-optative/, icon: Handshake },
  { pattern: /phone|call/, icon: Phone },
  { pattern: /present|past|future|tense|verb|action|continuous/, icon: ArrowRightLeft },
  { pattern: /phrase|greet|introduce|chat|talk|speak|hello/, icon: MessageCircle },
  { pattern: /direction|map|explore/, icon: Compass },
];

export function getUnitIcon(slug: string, titleRu: string, isBoss: boolean): LucideIcon {
  if (isBoss) return Trophy;

  const haystack = `${slug} ${titleRu}`.toLowerCase();
  for (const rule of SLUG_ICON_RULES) {
    if (rule.pattern.test(haystack)) {
      return rule.icon;
    }
  }
  return BookOpen;
}
