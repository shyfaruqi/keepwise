import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { useEffect, useState } from 'react';
import { decode, type Portfolio } from '../core/schema';
import { pickTextFile } from '../lib/files';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StoreProvider, useStore } from '../state/store';
import { Btn, Screen, T } from '../ui/kit';
import { C } from '../ui/theme';

function RestoreFile() {
  const { recoverFile } = useStore();
  const [preview, setPreview] = useState<Portfolio>();
  const [invalid, setInvalid] = useState(false);
  return (
    <>
      <Btn
        title="Choose backup file"
        kind="secondary"
        onPress={async () => {
          setPreview(undefined);
          setInvalid(false);
          try {
            const text = await pickTextFile();
            if (text) setPreview(decode(text));
          } catch {
            setInvalid(true);
          }
        }}
      />
      {invalid && <T color={C.red}>Could not read a valid backup. No changes made.</T>}
      {preview && (
        <>
          <T>{'Replace stored data with ' + preview.accounts.length + ' account(s) from this backup?'}</T>
          <Btn kind="danger" title="Confirm recovery from file" onPress={() => recoverFile(preview)} />
          <Btn kind="secondary" title="Cancel" onPress={() => setPreview(undefined)} />
        </>
      )}
    </>
  );
}
function Gate() {
  const { ready, saving, unsaved, failure, reminderError, retry, recover, recoverable, demo, toggleDemo } = useStore();
  useEffect(() => {
    if (Platform.OS !== 'web' || !unsaved) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved]);
  if (!ready && failure)
    return (
      <Screen title="Storage unavailable">
        <T>{failure}</T>
        <Btn title="Retry" onPress={retry} />
        {recoverable && <Btn kind="secondary" title="Recover previous snapshot" onPress={recover} />}
        <RestoreFile />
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
      <View style={{ flex: 1 }} pointerEvents={unsaved ? 'none' : 'auto'}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'fade' }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="mark-paid" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="quick-add" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="update-balance" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="card-payment" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        </Stack>
      </View>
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
