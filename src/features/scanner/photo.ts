import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { File } from 'expo-file-system';

export type PreparedPhoto = { uri: string; width: number; height: number };

async function prepare(result: ImagePicker.ImagePickerResult): Promise<PreparedPhoto | null> {
  if (result.canceled || !result.assets[0]) return null;
  const asset = result.assets[0];
  const width = Math.min(asset.width, 1280);
  const image = await ImageManipulator.manipulateAsync(
    asset.uri,
    [{ resize: { width } }],
    { compress: 0.65, format: ImageManipulator.SaveFormat.JPEG },
  );
  if (new File(image.uri).size > 2_000_000) throw new Error('Photo is too large. Choose a smaller image.');
  return { uri: image.uri, width: image.width, height: image.height };
}

export async function selectMealPhoto() {
  return prepare(await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 1,
  }));
}

export async function takeMealPhoto() {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) throw new Error('Camera access was denied. Choose a photo from your library instead.');
  return prepare(await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: 1,
  }));
}
