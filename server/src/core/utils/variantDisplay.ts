const UPPERCASE_TOKENS = new Set(['gb', 'tb', 'mb', 'kb', 'usb', 'hdmi', 'led', 'fhd', 'uhd', 'rgb', 'nvme', 'ssd', 'hdd', 'sata', 'pcie', 'wifi', 'pro', 'evo']);

const formatSegment = (raw: string): string => {
  const spaced = raw.trim().replace(/[-_]+/g, ' ');
  return spaced
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const lower = word.toLowerCase();
      if (/^\d+(tb|gb|mb|kb|w|cm|mm|in)$/i.test(word)) {
        return word.toUpperCase();
      }
      if (UPPERCASE_TOKENS.has(lower)) {
        return word.toUpperCase();
      }
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
};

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

export const formatSelectedVariantLabel = (
  selectedOptions?: Array<{ name: string; value: string }> | null,
  optionCombinationKey?: string | null
): string | null => {
  if (Array.isArray(selectedOptions) && selectedOptions.length > 0) {
    const label = selectedOptions
      .filter((opt) => opt.name?.trim() && opt.value?.trim())
      .map((opt) => `${opt.name.trim()}: ${opt.value.trim()}`)
      .join(' · ');
    if (label) return label;
  }
  return formatOptionCombinationKey(optionCombinationKey);
};
