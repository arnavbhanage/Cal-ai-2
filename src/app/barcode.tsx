import { useCallback, useRef, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActionButton, FormField } from '../ui/FormField';
import type { AppTheme } from '../ui/theme';
import { useThemedStyles } from '../ui/ThemeProvider';
import { lookupProduct, type PackagedProduct } from '../features/barcode/product';
import { cachedProduct, cacheProduct, favoriteProduct, recentProducts } from '../db/barcodes';
import { addMealEntry } from '../db/diary';
import { diaryTarget } from '../features/nutrition/diaryTarget';

export default function BarcodeScreen() {
  const { styles } = useThemedStyles(makeStyles);
  const router = useRouter();
  const params = useLocalSearchParams<{ date?: string; meal?: string }>();
  const { date, meal } = diaryTarget(params.date, params.meal);
  const [permission, requestPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(false);
  const [product, setProduct] = useState<PackagedProduct | null>(null);
  const [message, setMessage] = useState('');
  const locked = useRef(false);
  const saving = useRef(false);
  const [grams, setGrams] = useState('100');
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [recents, setRecents] = useState<Awaited<ReturnType<typeof recentProducts>>>([]);
  const [showRecents, setShowRecents] = useState(false);
  const reload = useCallback(async () => { setRecents(await recentProducts()); }, []);
  useFocusEffect(useCallback(() => { void reload().catch(() => setMessage('Could not load recent products')); }, [reload]));

  function review(found: PackagedProduct) {
    setProduct(found);
    setName(found.name);
    setCalories(found.caloriesPer100g?.toString() ?? '');
    setGrams(String(found.servingGrams ?? 100));
    setScanning(false);
    setShowRecents(false);
    setMessage('');
  }

  async function onBarcode(result: BarcodeScanningResult) {
    if (locked.current || !/^\d{8,14}$/.test(result.data)) return;
    locked.current = true;
    setScanning(false);
    setMessage('Looking up product');
    try {
      const found = await cachedProduct(result.data) ?? await lookupProduct(result.data);
      if (found) {
        await cacheProduct(found);
        review(found);
        await reload();
      } else {
        setMessage('Product not found. You can enter the label values manually.');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not look up product');
    }
  }

  async function saveProduct() {
    if (!product || saving.current) return;
    const amount = Number(grams);
    const caloriesPer100g = Number(calories);
    if (!name.trim() || !calories.trim() || !Number.isFinite(caloriesPer100g) || caloriesPer100g < 0 || !Number.isFinite(amount) || amount <= 0) {
      setMessage('Enter the product name, calories per 100 g, and a positive amount.');
      return;
    }
    saving.current = true;
    try {
      const scale = (value: number | null) => value === null ? null : Math.round(value * amount) / 100;
      await addMealEntry({
        local_date: date,
        meal,
        food_name: name.trim(),
        serving_label: '100 g',
        quantity: amount / 100,
        calories: scale(caloriesPer100g)!,
        protein: scale(product.proteinPer100g),
        carbs: scale(product.carbsPer100g),
        fat: scale(product.fatPer100g),
        fiber: null,
        source: 'open_food_facts',
        notes: product.brand,
      });
      setProduct(null);
      setMessage(`Product saved to ${meal} on ${date}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save product');
    } finally {
      saving.current = false;
    }
  }

  function scanAgain() {
    locked.current = false;
    setProduct(null);
    setMessage('');
    setScanning(true);
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.title}>Scan packaged food</Text>
      {!permission?.granted && <ActionButton label="Allow camera" onPress={() => { void requestPermission(); }} />}
      {permission?.granted && !scanning && <ActionButton label="Scan barcode" onPress={scanAgain} />}
      {permission?.granted && scanning && <CameraView style={styles.camera} barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }} onBarcodeScanned={(result) => { void onBarcode(result); }} />}
      {product && <View style={styles.card}>
        <FormField label="Product name" value={name} onChangeText={setName} />
        <Text style={styles.body}>{product.brand ?? 'Brand unknown'}</Text>
        <FormField label="Calories per 100 g" value={calories} onChangeText={setCalories} keyboardType="decimal-pad" />
        <Text style={styles.body} onPress={() => { void Linking.openURL(`https://world.openfoodfacts.org/product/${product.barcode}`); }}>Open Food Facts · {product.barcode}</Text>
        <FormField label="Grams eaten" value={grams} onChangeText={setGrams} keyboardType="decimal-pad" />
        <ActionButton label="Save product" onPress={() => { void saveProduct(); }} />
        <ActionButton label={recents.some(item => item.product.barcode === product.barcode && item.favorite) ? 'Remove from favorites' : 'Favorite product'} variant="ghost" onPress={() => {
          const favorite = recents.some(item => item.product.barcode === product.barcode && item.favorite);
          void favoriteProduct(product.barcode, !favorite).then(reload).catch(() => setMessage('Could not update favorite'));
        }} />
      </View>}
      {recents.length > 0 && !scanning && <ActionButton label={showRecents ? 'Hide recent products' : 'Recent and favorite products'} variant="secondary" onPress={() => setShowRecents(current => !current)} />}
      {showRecents && !scanning && recents.map(item => <ActionButton key={item.product.barcode} label={`${item.favorite ? '★ ' : ''}${item.product.name}`} variant="ghost" onPress={() => review(item.product)} />)}
      {!scanning && <ActionButton label="Enter product manually" variant="ghost" onPress={() => router.dismissTo({ pathname: '/(tabs)/food', params: { date, meal, entry: 'manual' } })} />}
      {message && <Text style={styles.body}>{message}</Text>}
    </ScrollView>
  );
}

const makeStyles = (theme: AppTheme) => StyleSheet.create({
  content: { padding: theme.spacing.lg, gap: theme.spacing.md },
  title: { color: theme.colors.text, fontSize: 28, fontWeight: '700' },
  camera: { height: 350, borderRadius: theme.radius.md, overflow: 'hidden' },
  card: { backgroundColor: theme.colors.surface, padding: theme.spacing.md, borderRadius: theme.radius.md, gap: theme.spacing.sm },
  body: { color: theme.colors.muted, fontSize: 16 },
});
