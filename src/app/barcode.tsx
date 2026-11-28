import { useRef, useState } from 'react';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActionButton, FormField } from '../ui/FormField';
import type { AppTheme } from '../ui/theme';
import { useThemedStyles } from '../ui/ThemeProvider';
import { lookupProduct, type PackagedProduct } from '../features/barcode/product';
import { cachedProduct, cacheProduct } from '../db/barcodes';
import { addMealEntry } from '../db/diary';
import { localDay } from '../core/localDay';

export default function BarcodeScreen() {
  const { styles } = useThemedStyles(makeStyles);
  const [permission, requestPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(false);
  const [product, setProduct] = useState<PackagedProduct | null>(null);
  const [message, setMessage] = useState('');
  const locked = useRef(false);
  const saving = useRef(false);
  const [grams, setGrams] = useState('100');

  async function onBarcode(result: BarcodeScanningResult) {
    if (locked.current || !/^\d{8,14}$/.test(result.data)) return;
    locked.current = true;
    setScanning(false);
    setMessage('Looking up product');
    try {
      const found = await cachedProduct(result.data) ?? await lookupProduct(result.data);
      if (found) await cacheProduct(found);
      setProduct(found);
      if (found?.servingGrams) setGrams(String(found.servingGrams));
      setMessage(found ? '' : 'Product not found. Add it manually in Food.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not look up product');
    }
  }

  async function saveProduct() {
    if (!product || saving.current) return;
    const amount = Number(grams);
    if (!Number.isFinite(amount) || amount <= 0 || product.caloriesPer100g === null) {
      setMessage('Enter a positive gram amount. Calories must be available to save.');
      return;
    }
    saving.current = true;
    try {
      const scale = (value: number | null) => value === null ? null : Math.round(value * amount) / 100;
      await addMealEntry({
        local_date: localDay(new Date()).date,
        meal: 'snacks',
        food_name: product.name,
        serving_label: '100 g',
        quantity: amount / 100,
        calories: scale(product.caloriesPer100g)!,
        protein: scale(product.proteinPer100g),
        carbs: scale(product.carbsPer100g),
        fat: scale(product.fatPer100g),
        fiber: null,
        source: 'open_food_facts',
        notes: product.brand,
      });
      setMessage('Product saved to today’s Snacks');
    } catch (error) {
      saving.current = false;
      setMessage(error instanceof Error ? error.message : 'Could not save product');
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
        <Text style={styles.name}>{product.name}</Text>
        <Text style={styles.body}>{product.brand ?? 'Brand unknown'}</Text>
        <Text style={styles.body}>{product.caloriesPer100g ?? 'Calories unknown'} kcal per 100 g</Text>
        <Text style={styles.body}>Open Food Facts · {product.barcode}</Text>
        <FormField label="Grams eaten" value={grams} onChangeText={setGrams} keyboardType="decimal-pad" />
        <ActionButton label="Save product" onPress={() => { void saveProduct(); }} />
      </View>}
      {message && <Text style={styles.body}>{message}</Text>}
    </ScrollView>
  );
}

const makeStyles = (theme: AppTheme) => StyleSheet.create({
  content: { padding: theme.spacing.lg, gap: theme.spacing.md },
  title: { color: theme.colors.text, fontSize: 28, fontWeight: '700' },
  camera: { height: 350, borderRadius: theme.radius.md, overflow: 'hidden' },
  card: { backgroundColor: theme.colors.surface, padding: theme.spacing.md, borderRadius: theme.radius.md, gap: theme.spacing.sm },
  name: { color: theme.colors.text, fontSize: 20, fontWeight: '700' },
  body: { color: theme.colors.muted, fontSize: 16 },
});
