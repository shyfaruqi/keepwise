import { Tabs } from 'expo-router';
import { Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../state/store';
import { Icon, Logo, type IconName } from '../../ui/icons';
import { T, useWide } from '../../ui/kit';
import { C, F } from '../../ui/theme';

const TABS: { name: string; title: string; wideTitle?: string; icon: IconName }[] = [
  { name: 'index', title: 'Today', icon: 'today' },
  { name: 'timeline', title: 'Timeline', icon: 'timeline' },
  { name: 'bills', title: 'Bills', wideTitle: 'Bills and cards', icon: 'bills' },
  { name: 'savings', title: 'Savings', icon: 'savings' },
  { name: 'settings', title: 'Settings', icon: 'settings' },
];

type BarProps = { state: { index: number; routes: { key: string; name: string }[] }; navigation: { navigate: (name: string) => void } };

/** On a computer the tabs become a sidebar, like the desktop mockup. */
function Sidebar({ state, navigation }: BarProps) {
  const { data } = useStore();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ width: 230, backgroundColor: C.surface, borderRightWidth: 1, borderRightColor: C.line, paddingTop: insets.top + 24, paddingHorizontal: 12, paddingBottom: 20, gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingBottom: 18 }}>
        <Logo size={30} />
        <T size={20} weight="bold">Keepwise</T>
      </View>
      {state.routes.map((r, i) => {
        const tab = TABS.find((t) => t.name === r.name);
        if (!tab) return null;
        const on = state.index === i;
        return (
          <Pressable
            key={r.key}
            onPress={() => navigation.navigate(r.name)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={(st) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingHorizontal: 12, borderRadius: 10, backgroundColor: on ? C.goldSoft : (st as { hovered?: boolean }).hovered ? '#232424' : 'transparent' })}
          >
            <Icon name={tab.icon} size={20} color={on ? C.gold : C.muted} />
            <T weight={on ? 'semibold' : 'medium'} color={on ? C.text : C.muted}>{tab.wideTitle ?? tab.title}</T>
          </Pressable>
        );
      })}
      <View style={{ flex: 1 }} />
      <T muted size={12} style={{ paddingHorizontal: 12 }}>{`Balance updated ${new Date(data.balance.asOf).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`}</T>
    </View>
  );
}

export default function TabLayout() {
  const wide = useWide();
  return (
    <Tabs
      tabBar={wide ? (p) => <Sidebar {...(p as unknown as BarProps)} /> : undefined}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: C.bg },
        tabBarPosition: wide ? 'left' : 'bottom',
        tabBarActiveTintColor: C.gold,
        tabBarInactiveTintColor: C.muted,
        tabBarStyle: { backgroundColor: C.surface, borderTopColor: C.line, ...(Platform.OS === 'web' ? { height: 64, paddingBottom: 8, paddingTop: 6 } : null) },
        tabBarLabelStyle: { fontFamily: F.medium, fontSize: 11 },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title, tabBarIcon: ({ color }) => <Icon name={t.icon} size={22} color={String(color)} /> }} />
      ))}
    </Tabs>
  );
}
