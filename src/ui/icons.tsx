import Svg, { Circle, G, Path } from 'react-native-svg';
import { C } from './theme';

const PATHS: Record<string, string> = {
  today: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  timeline: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  bills: 'M3 6h18v12H3zM3 10h18M7 15h3',
  savings: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  settings:
    'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  plus: 'M12 5v14M5 12h14',
  share: 'M12 3v12M8 7l4-4 4 4M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  back: 'M15 18l-6-6 6-6',
  chevron: 'M9 18l6-6-6-6',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  alert: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  close: 'M6 6l12 12M18 6 6 18',
};

export type IconName = keyof typeof PATHS;

export function Icon({
  name,
  size = 22,
  color = C.text,
  stroke = 1.8,
}: {
  name: IconName;
  size?: number;
  color?: string;
  stroke?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden importantForAccessibility="no">
      <Path d={PATHS[name]} stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** Native rendering of assets/brand/Mirva-dark.svg. */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <Svg width={size * 3.29} height={size} viewBox="0 0 329 100" accessibilityLabel="Mirva" accessibilityRole="image">
      <G id="jewel">
        <Circle cx="50" cy="50" r="48" fill="#1A1B1B" stroke="#FFFEFA" strokeWidth="2.4" />
        <Path fill="#FAF7EF" d="M17 42L30 26L50 53L70 26L83 42L50 79L65 42L50 62L35 42L50 79Z" />
        <Path fill="#D9B783" d="M38 29L50 19L62 29L50 45Z" />
      </G>
      <G transform="translate(122 21)" fillRule="evenodd" strokeLinejoin="round">
        <G fill="#FAF7EF">
          <Path transform="translate(0)" d="M0 57V0H8L30 40L52 0H60V57H53V12L31.5 51H28.5L7 12V57Z" />
          <Path transform="translate(72)" d="M0 16H7V57H0ZM-1 4A4.5 4.5 0 1 1 8 4A4.5 4.5 0 1 1 -1 4Z" />
          <Path transform="translate(90)" d="M0 16H7V24C10 18 15 14.5 23 15V22C13 21 7 27 7 37V57H0Z" />
          <Path transform="translate(117)" d="M0 16H7.7L21 49L34.3 16H42L24.6 57H17.4Z" />
          <Path
            transform="translate(161)"
            d="M41 16V57H34V50C31 55 26 58 19 58C8 58 0 49 0 36.5S8 15 19 15C26 15 31 18 34 23V16ZM34 36.5C34 27.5 28.5 21.5 20.5 21.5S7 27.5 7 36.5S12.5 51.5 20.5 51.5S34 45.5 34 36.5Z"
          />
        </G>
      </G>
    </Svg>
  );
}
