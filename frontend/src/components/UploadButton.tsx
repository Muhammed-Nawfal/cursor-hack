import { useRef } from 'react';
import type { ScanResult } from '../types';
import { parseUploadedFiles } from '../api';

interface UploadButtonProps {
  onUpload: (scan: ScanResult) => void;
  onError: (message: string) => void;
}

/**
 * One multi-file input. Both files get picked in a single dialog and are
 * disambiguated by shape, so order doesn't matter.
 */
export function UploadButton({ onUpload, onError }: UploadButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = [...(event.target.files ?? [])];
    event.target.value = '';
    if (selected.length === 0) return;

    try {
      const files = await Promise.all(
        selected.map(async (file) => ({
          name: file.name,
          text: await file.text(),
        })),
      );
      onUpload(parseUploadedFiles(files));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Upload failed.');
    }
  }

  return (
    <>
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => inputRef.current?.click()}
      >
        Upload JSON
      </button>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".json,application/json"
        hidden
        onChange={handleChange}
      />
    </>
  );
}
