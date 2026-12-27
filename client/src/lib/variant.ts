import type { ProductOption, ProductVariant } from '../types';

export interface SelectedOptionEntry {
  name: string;
  value: string;
}

const UPPERCASE_TOKENS = new Set([
  'gb', 'tb', 'mb', 'kb', 'usb', 'hdmi', 'led', 'fhd', 'uhd', 'rgb', 'nvme', 'ssd', 'hdd', 'sata', 'pcie', 'wifi', 'pro', 'evo',
]);

const formatSegment = (raw: string): string =>
  raw
    .trim()
    .replace(/[-_]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const lower = word.toLowerCase();
      if (/^\d+(tb|gb|mb|kb|w|cm|mm|in)$/i.test(word)) return word.toUpperCase();
      if (UPPERCASE_TOKENS.has(lower)) return word.toUpperCase();
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');

export const formatOptionCombinationKey = (key?: string | null): string | null => {
  const trimmed = key?.trim();
  if (!trimmed || trimmed.toLowerCase() === 'default') return null;

  const parts = trimmed
    .split(';')
    .map((segment) => {
      const idx = segment.indexOf(':');
      if (idx === -1) return formatSegment(segment);
      const optName = formatSegment(segment.slice(0, idx));
      const optVal = formatSegment(segment.slice(idx + 1));
      return optName && optVal ? `${optName}: ${optVal}` : optVal || optName;
    })
    .filter(Boolean);

  return parts.length > 0 ? parts.join(' · ') : null;
};

export const buildSelectedVariantOptions = (
  options?: ProductOption[] | null,
  variant?: Pick<ProductVariant, 'optionValues' | 'optionCombinationKey'> | null,
): SelectedOptionEntry[] => {
  if (!options?.length || !variant || variant.optionCombinationKey === 'default') return [];
  const chosenIds = variant.optionValues ?? [];
  return options
    .map((opt) => {
      const matched = opt.values?.find((v) => chosenIds.includes(v.id));
      return matched ? { name: opt.name, value: matched.label } : null;
    })
    .filter((entry): entry is SelectedOptionEntry => Boolean(entry));
};

export const formatVariantOptionsLabel = (
  selectedOptions?: SelectedOptionEntry[] | null,
  optionCombinationKey?: string | null,
): string | null => {
  if (Array.isArray(selectedOptions) && selectedOptions.length > 0) {
    const label = selectedOptions
      .filter((entry) => entry.name?.trim() && entry.value?.trim())
      .map((entry) => `${entry.name.trim()}: ${entry.value.trim()}`)
      .join(' · ');
    if (label) return label;
  }
  return formatOptionCombinationKey(optionCombinationKey);
};

export const resolveItemVariantLabel = (item: {
  variantLabel?: string | null;
  variantOptions?: SelectedOptionEntry[] | null;
  optionCombinationKey?: string | null;
  variantSnapshot?: Record<string, unknown> | null;
}): string | null => {
  if (typeof item.variantLabel === 'string' && item.variantLabel.trim()) {
    return item.variantLabel.trim();
  }

  const snap = item.variantSnapshot as Record<string, any> | undefined | null;
  if (snap) {
    if (typeof snap.variantLabel === 'string' && snap.variantLabel.trim()) {
      return snap.variantLabel.trim();
    }
    if (Array.isArray(snap.selectedOptions) && snap.selectedOptions.length > 0) {
      const fromSnap = formatVariantOptionsLabel(
        snap.selectedOptions as SelectedOptionEntry[],
        typeof snap.optionCombinationKey === 'string' ? snap.optionCombinationKey : undefined,
      );
      if (fromSnap) return fromSnap;
    }
  }

  if (Array.isArray(item.variantOptions) && item.variantOptions.length > 0) {
    const fromItemOpts = formatVariantOptionsLabel(item.variantOptions, item.optionCombinationKey);
    if (fromItemOpts) return fromItemOpts;
  }

  const rawKey =
    (typeof item.optionCombinationKey === 'string' && item.optionCombinationKey) ||
    (typeof snap?.optionCombinationKey === 'string' ? snap.optionCombinationKey : null);

  return formatOptionCombinationKey(rawKey);
};
