import { Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import type { CvUpload } from '@workspace/api-client-react';

const MAX_BYTES = 5 * 1024 * 1024;

/** Lets the user pick a PDF/Word CV and returns the upload payload,
 * or null if they cancelled. Throws a readable Error for bad files. */
export async function pickCv(): Promise<CvUpload | null> {
  const res = await DocumentPicker.getDocumentAsync({
    type: [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (res.canceled || !res.assets?.length) return null;
  const asset = res.assets[0];
  if (asset.size && asset.size > MAX_BYTES) throw new Error('That file is over 5 MB. Export a smaller PDF and try again.');

  let fileBase64: string;
  if (Platform.OS === 'web') {
    const raw = asset.base64 ?? asset.uri;
    fileBase64 = raw.includes(',') ? raw.slice(raw.indexOf(',') + 1) : raw;
  } else {
    fileBase64 = await new File(asset.uri).base64();
  }

  const label = asset.name.replace(/\.(pdf|docx?|PDF|DOCX?)$/, '').slice(0, 60) || 'My CV';
  return {
    label,
    fileName: asset.name,
    mimeType: asset.mimeType ?? 'application/pdf',
    fileBase64,
  };
}
