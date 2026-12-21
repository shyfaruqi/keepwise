import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StoreProvider, useStore } from '../state/store';
import { Btn, Screen, T } from '../ui/kit';
import { C } from '../ui/theme';

function Gate() {
  const { ready, saving, failure, reminderError, retry, recover, recoverable, demo, toggleDemo } = useStore();
  if (!ready && failure)
    return (
      <Screen title="Storage unavailable">
        <T>{failure}</T>
        <Btn title="Retry" onPress={retry} />
        {recoverable && <Btn kind="secondary" title="Recover previous snapshot" onPress={recover} />}
      </Screen>
    );
  if (!ready) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  return (
    <>
      {(demo || !!failure || !!reminderError) && <SafeAreaView edges={['top']} />}
      {demo && (
        <Btn
          title="Sample plan · Exit demo"
          onPress={() => {
            router.replace('/');
            toggleDemo();
          }}
        />
      )}
      {!!reminderError && <T color={C.gold}>{reminderError}</T>}
      {saving && (
        <T muted size={12}>
          Saving changes…
        </T>
      )}
      {!!failure && (
        <View>
          <T color={C.red}>{failure}</T>
          <Btn title="Retry" onPress={retry} />
        </View>
      )}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'fade' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="mark-paid" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="quick-add" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="update-balance" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="card-payment" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  return (
    <SafeAreaProvider style={{ backgroundColor: C.bg }}>
      <StatusBar style="light" />
      <StoreProvider>{loaded ? <Gate /> : <View style={{ flex: 1, backgroundColor: C.bg }} />}</StoreProvider>
    </SafeAreaProvider>
  );
}
